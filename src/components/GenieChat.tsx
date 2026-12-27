"use client";
import { SiteNotice } from "@/components/SiteNotice";

import { useState, useMemo, useEffect, useRef } from "react";
import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport } from "ai";
import {
  Send,
  Sparkles,
  ChevronDown,
  ChevronRight,
  ShieldCheck,
  Flame,
  Plus,
  Check,
  X,
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  Trash2,
  Wallet,
  Timer,
  Dices,
  ShoppingBag,
} from "lucide-react";

export interface PreviewData {
  confirmation_id: string;
  total_amount: number;
  delivery_address: string;
  eta_minutes: number;
  requires_extra_confirmation?: boolean;
  items?: Array<{ dish_id: string; name: string; quantity: number; line_total: number }>;
}

interface GenieChatProps {
  token: string;
  userName: string;
  initialPrompt?: string | null;
  onInitialPromptConsumed?: () => void;
  pendingPreview: PreviewData | null;
  onPreviewUpdated: (preview: PreviewData | null) => void;
  onCartOrOrderUpdated: (orderId?: string, hadPreviewInTurn?: boolean) => void;
}

const EXAMPLE_REQUESTS = [
  "Order something spicy under ₹300 that arrives in 30 minutes",
  "Show me top-rated vegetarian restaurants near me",
  "I want a Jain-friendly dinner without dairy",
  "What's in my cart right now?",
];

const QUICK_ACTIONS = [
  { label: "Something spicy", prompt: "Order something spicy", Icon: Flame, color: "text-[#E8553E]" },
  { label: "Under ₹300", prompt: "Order something tasty under ₹300", Icon: Wallet, color: "text-[#12824C]" },
  { label: "In 30 mins", prompt: "Order something that arrives in 30 minutes", Icon: Timer, color: "text-blue-600" },
  { label: "Surprise me", prompt: "Surprise me with a top-rated dish within my budget", Icon: Dices, color: "text-purple-600" },
  { label: "My cart", prompt: "What's in my cart right now?", Icon: ShoppingBag, color: "text-[#b45309]" },
  { label: "Clear cart", prompt: "clear my cart", Icon: Trash2, color: "text-rose-600" },
];

const TOOL_LABELS: Record<string, string> = {
  search_restaurants: "Searching restaurants",
  get_menu: "Checking menu",
  add_to_cart: "Adding to cart",
  view_cart: "Viewing cart",
  preview_order: "Preparing order preview",
  place_order: "Placing order",
  track_order: "Tracking order",
  cancel_order: "Cancelling order",
};

function maskAddress(addr: string): string {
  const parts = addr
    .split(",")
    .map((s) => s.trim())
    .filter(Boolean);
  const last = parts.length > 1 ? parts[parts.length - 1] : "masked";
  return `***/${last}`;
}

function renderMarkdown(text: string) {
  const lines = text.split("\n");
  return lines.map((line, i) => {
    const parts = line.split(/(\*\*[^*]+\*\*)/g).map((seg, j) => {
      if (seg.startsWith("**") && seg.endsWith("**")) {
        return (
          <strong key={j} className="font-extrabold">
            {seg.slice(2, -2)}
          </strong>
        );
      }
      return seg;
    });
    return (
      <p key={i} className="leading-relaxed">
        {parts}
      </p>
    );
  });
}

function parseToolOutput(part: Record<string, unknown>): Record<string, unknown> | null {
  try {
    const raw = part.output ?? part.result;
    if (!raw) return null;
    if (typeof raw === "string") return JSON.parse(raw);
    const obj = raw as { content?: Array<{ text?: string }> };
    if (Array.isArray(obj.content) && obj.content[0]?.text) {
      return JSON.parse(obj.content[0].text);
    }
    return raw as Record<string, unknown>;
  } catch {
    return null;
  }
}

function PreviewTimer({ expiresAt, onReview }: { expiresAt?: string; onReview: () => void }) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);
  if (!expiresAt) return null;
  const left = Math.max(0, Math.floor((new Date(expiresAt).getTime() - now) / 1000));
  return left > 0 ? (
    <p className="mt-1 text-[11px] font-semibold text-stone-500">
      Review expires in {Math.floor(left / 60)}:{String(left % 60).padStart(2, "0")}
    </p>
  ) : (
    <button type="button" onClick={onReview} className="mt-2 w-full rounded-xl bg-[#E8553E] py-2 text-xs font-bold text-white">
      Review expired. Show a fresh one
    </button>
  );
}

export function GenieChat({
  token,
  userName,
  initialPrompt,
  onInitialPromptConsumed,
  pendingPreview,
  onPreviewUpdated,
  onCartOrOrderUpdated,
}: GenieChatProps) {
  const [input, setInput] = useState("");
  const [expandedTools, setExpandedTools] = useState<Record<string, boolean>>({});
  const [listening, setListening] = useState(false);
  const [voiceLang, setVoiceLang] = useState<"en-IN" | "hi-IN">("en-IN");
  const [muted, setMuted] = useState(true); // speaker is off until the user turns it on
  const speakRef = useRef(false);

  // Stop speaking when muted, on logout (chat closes) and on page reload
  useEffect(() => {
    speakRef.current = !muted;
    const stop = () => {
      if (typeof window !== "undefined" && "speechSynthesis" in window) window.speechSynthesis.cancel();
    };
    if (muted) stop();
    window.addEventListener("pagehide", stop);
    return () => {
      speakRef.current = false;
      window.removeEventListener("pagehide", stop);
      stop();
    };
  }, [muted]);
  const [voiceTranscript, setVoiceTranscript] = useState("");
  const sentInitialRef = useRef(false);

  const transport = useMemo(
    () =>
      new DefaultChatTransport({
        api: "/api/chat",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      }),
    [token]
  );

  const { messages, setMessages, sendMessage, status, error } = useChat({
    transport,
    onFinish: ({ message }) => {
      let placedOrderId: string | undefined;
      let hadPreviewInTurn = false;
      let replyText = "";
      for (const p of message.parts ?? []) {
        const part = p as Record<string, unknown>;
        if (part.type === "text" && typeof part.text === "string") {
          replyText += part.text + " ";
        }
        const toolName = String(part.toolName ?? part.type ?? "");
        if (toolName.includes("place_order")) {
          const parsed = parseToolOutput(part);
          if (parsed && typeof parsed.order_id === "string") {
            placedOrderId = parsed.order_id;
            onPreviewUpdated(null);
          }
        }
        if (toolName.includes("preview_order")) {
          const parsed = parseToolOutput(part);
          if (parsed && typeof parsed.confirmation_id === "string") {
            hadPreviewInTurn = true;
            onPreviewUpdated(parsed as unknown as PreviewData);
          }
        }
      }
      if (speakRef.current && replyText.trim() && typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(replyText.trim().slice(0, 300));
        utter.lang = voiceLang;
        // Chrome can drop speech that starts right after cancel()
        setTimeout(() => {
          if (!speakRef.current) return;
          window.speechSynthesis.resume();
          window.speechSynthesis.speak(utter);
        }, 150);
      }
      onCartOrOrderUpdated(placedOrderId, hadPreviewInTurn);
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  useEffect(() => {
    if (initialPrompt && !sentInitialRef.current && !isLoading) {
      sentInitialRef.current = true;
      sendMessage({ text: initialPrompt });
      onInitialPromptConsumed?.();
    }
  }, [initialPrompt, isLoading, sendMessage, onInitialPromptConsumed]);

  function toggleVoice() {
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    if (typeof window === "undefined") return;
    const SpeechRec =
      (window as unknown as Record<string, unknown>).SpeechRecognition ||
      (window as unknown as Record<string, unknown>).webkitSpeechRecognition;
    if (!SpeechRec) {
      setVoiceTranscript("Voice input not supported in this browser; please type.");
      return;
    }
    if (listening) {
      setListening(false);
      return;
    }
    const rec = new (SpeechRec as new () => {
      lang: string;
      interimResults: boolean;
      onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void;
      onerror: () => void;
      onend: () => void;
      start: () => void;
    })();
    rec.lang = voiceLang;
    rec.interimResults = true;
    setListening(true);
    setVoiceTranscript("Listening...");
    rec.onresult = (e) => {
      const text = e.results[0]?.[0]?.transcript ?? "";
      setVoiceTranscript(text);
      setInput(text);
    };
    rec.onerror = () => {
      setListening(false);
      setVoiceTranscript("Could not hear clearly; try typing.");
    };
    rec.onend = () => {
      setListening(false);
    };
    rec.start();
  }

  function handleSend(text: string) {
    const trimmed = text.trim();
    if (!trimmed || isLoading) return;
    if (typeof window !== "undefined") window.speechSynthesis?.cancel();
    setInput("");
    sendMessage({ text: trimmed });
  }

  return (
    <div className="flex h-full min-h-0 flex-col rounded-3xl border border-indigo-100 bg-white shadow-sm">
      {/* Messages */}
      <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4">
        {messages.length === 0 ? (
          <div className="flex h-full flex-col items-center justify-center py-8 text-center">
            <div className="mb-3 flex h-14 w-14 items-center justify-center rounded-2xl bg-[#231F1D] text-[#F4511E] shadow-md">
              <Sparkles className="h-7 w-7" />
            </div>
            <h2 className="text-xl font-extrabold text-[#231F1D]">
              Hi {userName.split(" ")[0]}! I&apos;m Twiggy Genie
            </h2>
            <p className="mt-1 max-w-sm text-sm text-indigo-900/60">
              Tell me what you&apos;re craving. I&apos;ll check your diet,
              allergens, and budget automatically.
            </p>
            <div className="mt-6 grid w-full max-w-lg grid-cols-1 gap-2 sm:grid-cols-2">
              {EXAMPLE_REQUESTS.map((req) => (
                <button
                  key={req}
                  onClick={() => handleSend(req)}
                  className="rounded-2xl border border-indigo-100 bg-amber-50/60 p-3 text-left text-xs font-bold text-[#231F1D] transition hover:border-[#F4511E] hover:bg-amber-50"
                >
                  {req}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((m) => (
            <div
              key={m.id}
              className={`flex flex-col ${m.role === "user" ? "items-end" : "items-start"
                }`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-2.5 text-sm ${m.role === "user"
                  ? "bg-[#231F1D] text-white"
                  : "bg-amber-50/70 text-[#231F1D]"
                  }`}
              >
                {(() => {
                  const steps = (m.parts ?? [])
                    .map((p) => p as Record<string, unknown>)
                    .filter((p) => String(p.type).startsWith("tool-") || p.type === "dynamic-tool")
                    .map((p) => (p.toolName as string) || String(p.type).replace(/^tool-/, ""));
                  return steps.length ? (
                    <details className="my-1 text-xs text-stone-500">
                      <summary className="cursor-pointer font-bold">
                        {steps.length} {steps.length === 1 ? "step" : "steps"} · {TOOL_LABELS[steps[steps.length - 1]] ?? steps[steps.length - 1]}
                      </summary>
                      <ol className="ml-4 mt-1 list-decimal">
                        {steps.map((n, i) => (
                          <li key={i}>{TOOL_LABELS[n] ?? n} <code className="text-[10px]">{n}</code></li>
                        ))}
                      </ol>
                    </details>
                  ) : null;
                })()}
                {(m.parts ?? [])
                  .filter((rawPart) => {
                    const t = (rawPart as Record<string, unknown>).type;
                    return (
                      typeof t === "string" &&
                      (t.startsWith("tool-") || t === "dynamic-tool")
                    );
                  })
                  .map((rawPart, idx) => {
                    const part = rawPart as Record<string, unknown>;
                    const toolName =
                      (part.toolName as string) ||
                      String(part.type).replace(/^tool-/, "");
                    const label = TOOL_LABELS[toolName] || toolName;
                    const key = `${m.id}-tool-${idx}`;
                    const isOpen = !!expandedTools[key];
                    const parsed = parseToolOutput(part);

                    return (
                      <div key={key} className="my-1.5">

                        {/* Dish Cards for get_menu */}
                        {toolName === "get_menu" &&
                          !(m.parts ?? []).some((p) => JSON.stringify(p).includes("confirmation_id")) &&
                          parsed &&
                          Array.isArray(parsed.dishes) && (
                            <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                              {(parsed.dishes as Array<Record<string, unknown>>)
                                .slice(0, 3)
                                .map((d) => (
                                  <div
                                    key={String(d.id)}
                                    className="flex flex-col justify-between rounded-2xl border border-indigo-100 bg-white p-3 shadow-xs"
                                  >
                                    <div>
                                      <div className="flex items-start justify-between gap-2">
                                        <span className="text-xs font-extrabold text-[#231F1D]">
                                          {String(d.name)}
                                        </span>
                                        <span
                                          className={`mt-0.5 h-2.5 w-2.5 shrink-0 rounded-full ${d.veg_type === "veg"
                                            ? "bg-[#10b981]"
                                            : "bg-[#f43f5e]"
                                            }`}
                                          title={String(d.veg_type)}
                                        />
                                      </div>
                                      {typeof d.restaurant_name === "string" && (
                                        <p className="text-[10px] font-semibold text-indigo-900/50">
                                          {d.restaurant_name}
                                        </p>
                                      )}
                                      <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-indigo-900/60">
                                        <span className="font-bold text-[#231F1D]">
                                          ₹{String(d.price)}
                                        </span>
                                        <span className="flex items-center gap-0.5">
                                          <Flame className="h-3 w-3 text-[#F4511E]" />
                                          {String(d.spice_level)}/5
                                        </span>
                                        <span>{String(d.eta_minutes ?? d.prep_minutes)}m</span>
                                      </div>
                                      {d.safe_for_user === true && (
                                        <span className="mt-1.5 inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-[#10b981]">
                                          <ShieldCheck className="h-3 w-3" /> Safe for you
                                        </span>
                                      )}
                                    </div>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleSend(
                                          `Add ${String(d.name)} (${String(d.id)}) to my cart`
                                        )
                                      }
                                      className="mt-2 flex items-center justify-center gap-1 rounded-xl bg-[#F4511E] py-1.5 text-xs font-bold text-white hover:bg-orange-600"
                                    >
                                      <Plus className="h-3.5 w-3.5" /> Add
                                    </button>
                                  </div>
                                ))}
                            </div>
                          )}

                        {/* Inline preview_order cards omitted; single active preview card renders above input */}
                      </div>
                    );
                  })}

                {/* Text reply rendered BELOW tool-call steps */}
                {(m.parts ?? [])
                  .filter(
                    (rawPart) =>
                      (rawPart as Record<string, unknown>).type === "text" &&
                      typeof (rawPart as Record<string, unknown>).text ===
                      "string"
                  )
                  .map((rawPart, idx) => (
                    <div key={`${m.id}-text-${idx}`} className="space-y-1">
                      {renderMarkdown(
                        String((rawPart as Record<string, unknown>).text)
                      )}
                    </div>
                  ))}
              </div>
            </div>
          ))
        )}

        {isLoading && (
          <div className="flex items-center gap-2 text-xs font-bold text-indigo-900/50">
            <Sparkles className="h-4 w-4 animate-pulse text-[#F4511E]" />
            Genie is thinking...
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-rose-50 px-3 py-2 text-xs font-bold text-[#f43f5e]">
            {error.message || "Something went wrong. Please try again."}
          </div>
        )}
      </div>

      {/* Persistent Order Preview Card */}
      {pendingPreview && (
        <div className="mx-3 mb-2 rounded-2xl border-2 border-[#F4511E]/50 bg-amber-50/70 p-3">
          <div className="flex items-center justify-between text-xs font-extrabold text-[#231F1D]">
            <span>
              Order Preview • Subtotal: ₹{pendingPreview.total_amount} • Delivery
              ETA: {pendingPreview.eta_minutes} mins (prep + travel)
            </span>
          </div>
          <p className="mt-0.5 text-[11px] text-indigo-900/70">
            Deliver to: {maskAddress(pendingPreview.delivery_address)} • Taxes &amp;
            delivery fees not returned by tool
          </p>
          {pendingPreview.requires_extra_confirmation && (
            <p className="mt-1 text-xs font-bold text-[#f43f5e]">
              High-value order (&gt; ₹2,000): please confirm explicitly.
            </p>
          )}
          <PreviewTimer
            key={(pendingPreview as { expires_at?: string }).expires_at ?? "none"}
            expiresAt={(pendingPreview as { expires_at?: string }).expires_at}
            onReview={() => { onPreviewUpdated(null); handleSend("Show me the order preview again"); }}
          />
          <div className="mt-2 flex gap-2">
            <button
              type="button"
              onClick={() => {
                onPreviewUpdated(null);
                handleSend("Yes, place order");
              }}
              className="flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#10b981] py-1.5 text-xs font-extrabold text-white hover:bg-emerald-600"
            >
              <Check className="h-3.5 w-3.5" /> Yes, place order
            </button>
            <button
              type="button"
              onClick={() => {
                onPreviewUpdated(null);
                handleSend("No, change it");
              }}
              className="flex flex-1 items-center justify-center gap-1 rounded-xl border border-indigo-200 bg-white py-1.5 text-xs font-bold text-[#231F1D] hover:bg-indigo-50"
            >
              <X className="h-3.5 w-3.5" /> No, change it
            </button>
          </div>
        </div>
      )}

      {voiceTranscript && (
        <div className="mx-3 mb-1 flex items-center justify-between rounded-xl bg-purple-50 px-3 py-1 text-[11px] font-semibold text-[#231F1D]">
          <span>Mic: {voiceTranscript}</span>
          <button type="button" onClick={() => setVoiceTranscript("")} className="text-purple-500">
            <X className="h-3 w-3" />
          </button>
        </div>
      )}

      {messages.length > 0 && (
        <button
          type="button"
          disabled={isLoading}
          onClick={() => { setMessages([]); onPreviewUpdated(null); }}
          className="mx-3 mb-1 self-end rounded-full border border-stone-200 bg-white px-3 py-1 text-xs font-bold shadow-sm hover:bg-amber-50 disabled:opacity-50"
        >
          + New chat
        </button>
      )}

      {/* Quick actions */}
      <div className="flex gap-2 overflow-x-auto border-t border-indigo-100 px-3 pt-2.5 pb-1">
        {QUICK_ACTIONS.map(({ label, prompt, Icon, color }) => (
          <button
            key={label}
            type="button"
            disabled={isLoading}
            onClick={() => {
              if (label === "Clear cart") onPreviewUpdated(null);
              handleSend(prompt);
            }}
            className="flex shrink-0 items-center gap-1.5 rounded-full border border-stone-200 bg-white px-3 py-1.5 text-xs font-semibold text-[#1F1A17] shadow-sm transition hover:-translate-y-0.5 hover:border-[#FFB400] hover:bg-amber-50 hover:shadow-md active:scale-95 disabled:pointer-events-none disabled:opacity-50 motion-reduce:transform-none"
          >
            <Icon className={`h-4 w-4 ${color}`} />
            {label}
          </button>
        ))}
      </div>

      {/* Input */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend(input);
        }}
        className="flex items-center gap-2 p-3 pt-2"
      >
        <button
          type="button"
          onClick={() => setVoiceLang((l) => (l === "en-IN" ? "hi-IN" : "en-IN"))}
          title="Switch voice language (English / Hindi)"
          className="rounded-xl border border-purple-200 px-2 py-2 text-[11px] font-extrabold text-[#231F1D] hover:bg-purple-50"
        >
          {voiceLang === "en-IN" ? "EN" : "HI"}
        </button>
        <button
          type="button"
          onClick={toggleVoice}
          title="Voice input"
          className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border transition ${listening
              ? "border-rose-300 bg-rose-50 text-rose-600"
              : "border-purple-200 text-[#231F1D] hover:bg-purple-50"
            }`}
        >
          {listening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
        </button>
        <button
          type="button"
          onClick={() => {
            setMuted((m) => !m);
            if (!muted && typeof window !== "undefined" && "speechSynthesis" in window) {
              window.speechSynthesis.cancel();
            }
          }}
          title={muted ? "Unmute spoken replies" : "Mute spoken replies"}
          className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl border border-purple-200 text-[#231F1D] hover:bg-purple-50"
        >
          {muted ? <VolumeX className="h-4 w-4 text-rose-500" /> : <Volume2 className="h-4 w-4" />}
        </button>
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Ask Genie or tap the mic (English / Hindi / Hinglish)..."
          className="flex-1 rounded-2xl border border-indigo-200 bg-amber-50/40 px-4 py-2.5 text-sm outline-none focus:border-[#FF7A59]"
        />
        <button
          type="submit"
          disabled={isLoading || !input.trim()}
          className="flex h-10 w-10 items-center justify-center rounded-2xl bg-[#F4511E] text-white transition hover:bg-orange-600 disabled:opacity-50"
        >
          <Send className="h-4 w-4" />
        </button>
      </form>
      <SiteNotice compact />
    </div>
  );
}