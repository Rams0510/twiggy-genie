// Run once from the project folder: node add-final.mjs "Your Full Name"
import fs from "node:fs";
const owner = (process.argv[2] ?? "").replace(/[<>{}"\\]/g, "").trim();
if (!owner) { console.log('Add your name: node add-final.mjs "Your Full Name"'); process.exit(1); }
const read = (f) => fs.readFileSync(f, "utf8").replace(/\r\n/g, "\n");
if (fs.existsSync("src/components/SiteNotice.tsx")) { console.log("Already applied."); process.exit(0); }

const files = {};
function rep(file, from, to) {
  files[file] ??= read(file);
  if (!files[file].includes(from)) { console.log("Nothing changed. Could not find in " + file + ": " + from); process.exit(1); }
  files[file] = files[file].replace(from, () => to);
}
const chat = "src/components/GenieChat.tsx";
const dash = "src/components/WelcomeDashboard.tsx";
const stop = 'if (typeof window !== "undefined") window.speechSynthesis?.cancel();';

// voice: a new message or the mic stops the old speech, then the new reply is read
rep(chat, '    if (!trimmed || isLoading) return;\n', `    if (!trimmed || isLoading) return;\n    ${stop}\n`);
rep(chat, '  function toggleVoice() {\n', `  function toggleVoice() {\n    ${stop}\n`);
rep(chat, "window.speechSynthesis.speak(utter);", `// Chrome can drop speech that starts right after cancel()
        setTimeout(() => {
          if (!speakRef.current) return;
          window.speechSynthesis.resume();
          window.speechSynthesis.speak(utter);
        }, 150);`);

// notices
rep(chat, "      </form>\n", "      </form>\n      <SiteNotice compact />\n");
rep(chat, "export function GenieChat(", "export function GenieChat(");
rep(dash, "      </section>\n    </div>\n  );\n}", "      </section>\n      <SiteNotice />\n    </div>\n  );\n}");
for (const f of [chat, dash]) files[f] = files[f].replace(/^("use client";\n)?/, (m) => m + 'import { SiteNotice } from "@/components/SiteNotice";\n');

// welcome page animations
rep(dash, 'className="min-h-screen bg-', 'className="welcome min-h-screen bg-');

for (const [f, s] of Object.entries(files)) fs.writeFileSync(f, s);

fs.writeFileSync("src/components/SiteNotice.tsx", `"use client";

import { useRef } from "react";

export function SiteNotice({ compact = false }: { compact?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  return (
    <footer className={"text-center text-xs text-stone-500 " + (compact ? "pb-2" : "border-t border-stone-200 bg-white px-4 py-6")}>
      <p>Demo project: orders are simulated. No real payments or deliveries.</p>
      <p>
        © 2026 ${owner}.{" "}
        <button type="button" onClick={() => dialog.current?.showModal()} className="font-bold underline">Licence</button>
      </p>
      <dialog ref={dialog} className="m-auto max-h-[80vh] w-[min(34rem,92vw)] rounded-3xl p-6 text-left text-sm text-[#1F1A17] backdrop:bg-black/50">
        <h2 className="text-xl font-extrabold">Copyright and licence</h2>
        <p className="mt-3">© 2026 ${owner}. All rights reserved in the original work of this project.</p>
        <p className="mt-3">You are welcome to try the live demo and evaluate the code. Please ask for permission before copying or reusing the original work.</p>
        <p className="mt-3">This is a hackathon demo. Restaurants and orders are sample data, nothing is charged and nothing is delivered. It is not connected to any real food delivery company.</p>
        <p className="mt-3">Third-party material stays under its owners&apos; terms: the competition dataset, open-source libraries, Lucide icons, Google Fonts and Unsplash photos (see CREDITS.md in the repository).</p>
        <form method="dialog" className="mt-4 text-right">
          <button className="rounded-full bg-[#E8553E] px-5 py-2 font-bold text-white">Close</button>
        </form>
      </dialog>
    </footer>
  );
}
`);

fs.appendFileSync("src/app/globals.css", `
/* welcome animations */
.welcome section h1, .welcome section p, .welcome section form, .welcome section .flex > button { animation: rise .7s ease both; }
.welcome section p, .welcome section form { animation-delay: .15s; }
.welcome section .flex > button:nth-child(1) { animation-delay: .25s; }
.welcome section .flex > button:nth-child(2) { animation-delay: .35s; }
.welcome section .flex > button:nth-child(3) { animation-delay: .45s; }
.welcome section .flex > button:nth-child(4) { animation-delay: .55s; }
.welcome section .grid > * { animation: rise .7s ease both; animation-timeline: view(); animation-range: entry 0% entry 60%; }
.welcome section:first-of-type { background-size: 200% 200%; animation: rise .6s ease both, drift 18s ease-in-out infinite alternate; }
@keyframes drift { from { background-position: 40% 40%; } to { background-position: 60% 60%; } }
@media (prefers-reduced-motion: reduce) { .welcome * { animation: none !important; } }
`);
console.log("Done.");
