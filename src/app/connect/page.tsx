"use client";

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
