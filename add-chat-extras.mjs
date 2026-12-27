// Run once from the project folder: node add-chat-extras.mjs
import fs from "node:fs";
const read = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
const chat = "src/components/GenieChat.tsx";
const home = "src/components/HomeClient.tsx";
if (fs.existsSync("src/app/connect/page.tsx")) { console.log("Already applied."); process.exit(0); }

let s = read(chat);
function rep(from, to) {
  if (typeof from === "string" ? !s.includes(from) : !from.test(s)) { console.log("Could not apply; nothing changed: " + from); process.exit(1); }
  s = s.replace(from, to);
}

rep("const { messages, sendMessage, status, error }", () => "const { messages, setMessages, sendMessage, status, error }");

// one collapsed line for all tool steps
rep("                {/* Tool-call steps rendered ABOVE the text reply */}\n", () => `                {(() => {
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
`);
rep(/\n +<button\n +type="button"\n +onClick=\{\(\) =>\n +setExpandedTools[\s\S]*?<\/pre>\n +\)\}\n/, () => "\n");
// dish cards only when the reply did not end in an order preview
rep('{toolName === "get_menu" &&\n', () => `{toolName === "get_menu" &&
                          !(m.parts ?? []).some((p) => JSON.stringify(p).includes("confirmation_id")) &&
`);

// new chat button
rep("      {/* Quick actions */}\n", () => `      {messages.length > 0 && (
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
`);

// preview expiry countdown
rep("          <div className=\"mt-2 flex gap-2\">\n            <button\n              type=\"button\"\n              onClick={() => {\n                onPreviewUpdated(null);\n                handleSend(\"Yes, place order\");", (m) =>
`          <PreviewTimer
            key={(pendingPreview as { expires_at?: string }).expires_at ?? "none"}
            expiresAt={(pendingPreview as { expires_at?: string }).expires_at}
            onReview={() => { onPreviewUpdated(null); handleSend("Show me the order preview again"); }}
          />
` + m);

rep("export function GenieChat(", () => `function PreviewTimer({ expiresAt, onReview }: { expiresAt?: string; onReview: () => void }) {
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

export function GenieChat(`);
fs.writeFileSync(chat, s);

// MCP connect page
fs.mkdirSync("src/app/connect", { recursive: true });
fs.writeFileSync("src/app/connect/page.tsx", `"use client";

import { useEffect, useState } from "react";

export default function Connect() {
  const [url, setUrl] = useState("/mcp");
  const [diet, setDiet] = useState("veg");
  const [city, setCity] = useState("Bengaluru");
  const [allergens, setAllergens] = useState("");
  const [budget, setBudget] = useState("500");
  const [token, setToken] = useState("");
  const [note, setNote] = useState("");

  useEffect(() => setUrl(window.location.origin + "/mcp"), []);

  async function generate() {
    setNote("Creating a test user...");
    try {
      const res = await fetch("/api/eval/token", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ diet, city, budget: Number(budget), allergens: allergens.split(",").map((a) => a.trim()).filter(Boolean) }),
      });
      const data = await res.json();
      if (!data.token) throw new Error();
      setToken(data.token);
      setNote("");
    } catch {
      setNote("Could not create a token. Check the values and try again.");
    }
  }

  const field = "rounded-xl border border-stone-200 bg-white px-3 py-2 text-sm";
  const code = "block overflow-x-auto rounded-xl bg-stone-900 p-3 text-xs text-amber-100";

  return (
    <main className="mx-auto min-h-screen max-w-2xl space-y-4 px-4 py-8 text-[#1F1A17]">
      <a href="/" className="text-sm font-bold text-[#E8553E]">← Back to Genie</a>
      <h1 className="text-3xl font-extrabold">Connect your AI assistant</h1>
      <p>Order from an MCP client such as MCP Inspector or Cursor. This creates a separate test user, not your own account.</p>
      <p className="font-bold">MCP endpoint (Streamable HTTP)</p>
      <code className={code}>{url}</code>
      <div className="flex flex-wrap gap-2">
        <select value={diet} onChange={(e) => setDiet(e.target.value)} aria-label="Diet" className={field}>
          {["veg", "jain", "eggetarian", "nonveg"].map((d) => <option key={d}>{d}</option>)}
        </select>
        <select value={city} onChange={(e) => setCity(e.target.value)} aria-label="City" className={field}>
          {["Bengaluru", "Hyderabad", "Mumbai", "Delhi", "Pune", "Chennai"].map((c) => <option key={c}>{c}</option>)}
        </select>
        <input value={allergens} onChange={(e) => setAllergens(e.target.value)} placeholder="Allergens, comma separated" aria-label="Allergens" className={field} />
        <input value={budget} onChange={(e) => setBudget(e.target.value)} type="number" min="1" aria-label="Budget" className={field} />
        <button type="button" onClick={generate} className="rounded-xl bg-[#E8553E] px-4 py-2 text-sm font-bold text-white">Generate test token</button>
      </div>
      {note && <p role="status">{note}</p>}
      {token && (
        <>
          <p className="font-bold">Header (keep it private)</p>
          <code className={code}>Authorization: Bearer {token}</code>
          <button type="button" onClick={() => navigator.clipboard.writeText("Bearer " + token)} className={field}>Copy header value</button>
          <p className="font-bold">Cursor mcp.json</p>
          <pre className={code}>{JSON.stringify({ mcpServers: { twiggy: { url, headers: { Authorization: "Bearer " + token } } } }, null, 2)}</pre>
        </>
      )}
      <p className="text-sm">Tools: search_restaurants, get_menu, add_to_cart, view_cart, preview_order, place_order, track_order, cancel_order.</p>
    </main>
  );
}
`);

const h = read(home);
fs.writeFileSync(home, h.replace(/(\n( +)<a href="\/explore"[^\n]*<\/a>)/, (m, line, pad) =>
  line + `\n${pad}<a href="/connect" className="rounded-full border border-stone-300 px-4 py-1.5 hover:bg-amber-50">Connect AI</a>`));
console.log("Done.");
