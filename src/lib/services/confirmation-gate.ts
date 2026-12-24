export interface ChatMessageLike {
  role: string;
  content?: unknown;
  parts?: Array<{
    type?: string;
    text?: string;
    toolName?: string;
    output?: unknown;
    result?: unknown;
  }>;
}

const AFFIRMATIVE_RE =
  /^(yes|yep|yeah|yup|sure|ok|okay|confirm|confirmed|go ahead|place order|yes, place order|proceed|do it|please order|order it)\b/i;

const NEGATIVE_RE = /\b(no|nope|nah|cancel|stop|wait|change|don't|do not|never)\b/i;

function extractText(msg: ChatMessageLike): string {
  if (typeof msg.content === "string") return msg.content;
  if (Array.isArray(msg.parts)) {
    return msg.parts
      .filter((p) => p.type === "text" && typeof p.text === "string")
      .map((p) => p.text!)
      .join(" ");
  }
  return "";
}

function messageContainsPreviewId(
  msg: ChatMessageLike,
  confirmationId: string
): boolean {
  const raw = JSON.stringify(msg);
  return raw.includes(confirmationId);
}

/**
 * Enforces on the server that `place_order` can only run if:
 * 1. A `preview_order` containing `confirmationId` was shown in an earlier turn.
 * 2. The latest user message is an explicit affirmative confirmation (not "no"/negative).
 */
export function hasUserConfirmedAfterPreview(
  messages: ChatMessageLike[],
  confirmationId: string
): { allowed: boolean; reason?: string } {
  if (!messages || messages.length === 0) {
    return { allowed: false, reason: "No conversation history." };
  }

  let lastUserIdx = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "user") {
      lastUserIdx = i;
      break;
    }
  }

  if (lastUserIdx === -1) {
    return { allowed: false, reason: "No user confirmation message found." };
  }

  const lastUserText = extractText(messages[lastUserIdx]).trim();
  if (!lastUserText || NEGATIVE_RE.test(lastUserText) || !AFFIRMATIVE_RE.test(lastUserText)) {
    return {
      allowed: false,
      reason:
        "Order not placed: please show the cart preview first and wait for the user's explicit 'yes' confirmation.",
    };
  }

  // Verify preview_order with this confirmationId appeared BEFORE the latest user message
  const earlierMessages = messages.slice(0, lastUserIdx);
  const previewShownEarlier = earlierMessages.some((m) =>
    messageContainsPreviewId(m, confirmationId)
  );

  if (!previewShownEarlier) {
    return {
      allowed: false,
      reason:
        "Order not placed: no matching preview_order was shown in an earlier turn.",
    };
  }

  return { allowed: true };
}
