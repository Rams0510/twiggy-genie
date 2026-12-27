// Run once from the project folder: node brand-welcome.mjs
import fs from "node:fs";
const file = "src/components/WelcomeDashboard.tsx";
let s = fs.readFileSync(file, "utf8").replace(/\r\n/g, "\n");
if (s.includes("hero-cinema")) { console.log("Already applied."); process.exit(0); }
function rep(from, to) {
  const next = s.replace(from, to);
  if (next === s) { console.log("Nothing changed. Could not match " + from); process.exit(1); }
  s = next;
}
rep('<img src="/logo.svg" alt="Twiggy Genie" className="h-9 w-9 rounded-xl" />', '<img src="/logo.svg" alt="" className="h-12 w-12" />');
rep(/<span className="text-lg font-extrabold tracking-tight text-\[#[0-9A-Fa-f]+\]">\s*Twiggy Genie\s*<\/span>/,
  '<span className="wordmark">Twiggy <em>Genie</em></span>');
rep(/(\{\/\* Top Nav \*\/\}\n\s*<header className=")/, "$1brand-nav ");
rep(/(\{\/\* Hero \*\/\}\n\s*<section className=")[^"]*"/, '$1hero-cinema px-4 py-16 text-[#FFF7EA]"');
rep('<div className="mx-auto max-w-4xl text-center">', '<div className="hero-copy mx-auto max-w-6xl">\n          <img src="/mascot.svg" alt="" className="mascot" />');
rep(/What are you craving tonight\?/, "What are you <span>craving</span> tonight?");
fs.writeFileSync(file, s);

const art = `<path d="M50 70C38 70 33 62 36 55C27 52 30 38 42 40C44 29 62 29 65 39C77 35 82 50 72 55C75 63 70 70 60 70Z" fill="#FFFFFF" stroke="#2B140C" stroke-width="3"/>
  <path d="M22 80C22 68 36 66 54 66C68 66 80 72 93 62C97 72 88 86 76 89L70 104H38L32 92C25 90 22 86 22 80Z" fill="#FF9F1C" stroke="#2B140C" stroke-width="3" stroke-linejoin="round"/>
  <circle cx="45" cy="81" r="3.5" fill="#2B140C"/><circle cx="62" cy="81" r="3.5" fill="#2B140C"/>
  <path d="M46 90Q54 97 61 90" stroke="#2B140C" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M34 110H74" stroke="#C8261E" stroke-width="6" stroke-linecap="round"/>`;
const svg = (bg) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="10 22 96 96">${bg}${art}</svg>\n`;
const logo = svg('<rect x="10" y="22" width="96" height="96" rx="24" fill="#FFF0D6"/>');
fs.writeFileSync("public/logo.svg", logo);
fs.writeFileSync("src/app/icon.svg", logo);
fs.writeFileSync("public/mascot.svg", svg(""));

fs.appendFileSync("src/app/globals.css", `
/* brand welcome */
.brand-nav { background: #FFF7EA !important; position: sticky; top: 0; z-index: 30; }
.wordmark { font-family: var(--font-jakarta), system-ui, sans-serif; font-size: 1.45rem; font-weight: 800; letter-spacing: -0.03em; color: #2B140C; }
.wordmark em { font-style: normal; color: #C8261E; }
.hero-cinema.hero-cinema { position: relative; overflow: hidden; min-height: 34rem;
  background: linear-gradient(rgba(36,16,9,.82), rgba(36,16,9,.9)), url("/images/biryani.jpg") center / cover !important; }
.hero-cinema p { color: #F6DFC4 !important; }
.hero-copy { text-align: center; }
.hero-copy h1 { font-size: clamp(2.4rem, 6vw, 4.6rem) !important; }
.hero-copy h1 span { color: #FF9F1C; }
.hero-copy form { margin-left: auto; margin-right: auto; }
.hero-copy form button { background: #FF9F1C !important; animation: glow 2.6s ease-in-out infinite; }
.mascot { width: 6.5rem; margin: 0 auto .75rem; animation: bob 3.5s ease-in-out infinite; }
@media (min-width: 1024px) {
  .hero-cinema.hero-cinema { background: linear-gradient(90deg, #24100A 52%, rgba(36,16,9,.15)), url("/images/biryani.jpg") right center / 52% auto no-repeat, #24100A !important; }
  .hero-copy { text-align: left; }
  .hero-copy > * { max-width: 40rem; }
  .hero-copy form, .hero-copy .flex.flex-wrap { margin-left: 0; justify-content: flex-start; }
  .mascot { margin-left: 0; }
}
@keyframes bob { 50% { transform: translateY(-10px) rotate(-3deg); } }
@keyframes glow { 50% { box-shadow: 0 0 0 7px rgba(255,159,28,.28); } }
@media (prefers-reduced-motion: reduce) { .mascot, .hero-copy form button { animation: none !important; } }
`);
console.log("Done.");
