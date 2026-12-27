"use client";

import { useCallback, useEffect, useState } from "react";

const CUISINES = ["All", "North Indian", "South Indian", "Biryani", "Chinese", "Street Food", "Seafood", "Healthy", "Desserts"];
const photo = (c: string) => "/images/" + c.toLowerCase().replace(/ /g, "-") + ".jpg";
const hide = (e: React.SyntheticEvent<HTMLImageElement>) => { e.currentTarget.style.display = "none"; };
type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

export default function Explore() {
  const [token, setToken] = useState("");
  const [cuisine, setCuisine] = useState("All");
  const [query, setQuery] = useState("");
  const [rating, setRating] = useState("");
  const [eta, setEta] = useState("");
  const [list, setList] = useState<Row[] | null>(null);
  const [open, setOpen] = useState<Row | null>(null);
  const [dishes, setDishes] = useState<Row[] | null>(null);
  const [price, setPrice] = useState("");
  const [spice, setSpice] = useState("");
  const [note, setNote] = useState("");
  const [available, setAvailable] = useState<string[]>([]);

  const api = useCallback(async (url: string, body?: object) => {
    const res = await fetch(url, {
      method: body ? "POST" : "GET",
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401) window.location.href = "/login";
    const data = await res.json();
    if (!res.ok) throw new Error(String(data.error ?? "Something went wrong"));
    return data;
  }, [token]);

  useEffect(() => {
    const t = localStorage.getItem("twiggy_token");
    if (t) setToken(t);
    else window.location.href = "/login";
  }, []);

  useEffect(() => {
    if (!token) return;
    api("/api/restaurants?limit=50")
      .then((d) => setAvailable(d.restaurants.map((r: Row) => r.cuisine)))
      .catch((e) => setNote(e.message));
  }, [token, api]);

  useEffect(() => {
    if (!token) return;
    const p = new URLSearchParams({ limit: "50" });
    if (cuisine !== "All") p.set("cuisine", cuisine);
    if (query) p.set("query", query);
    if (rating) p.set("min_rating", rating);
    if (eta) p.set("max_eta_minutes", eta);
    let stale = false;
    api("/api/restaurants?" + p)
      .then((d) => { if (!stale) setList(d.restaurants); })
      .catch((e) => setNote(e.message));
    return () => { stale = true; };
  }, [token, api, cuisine, query, rating, eta]);

  useEffect(() => {
    if (!open) return;
    const p = new URLSearchParams();
    if (price) p.set("max_price", price);
    if (spice) p.set("min_spice", spice);
    let stale = false;
    setDishes(null);
    api("/api/restaurants/" + open.id + "/menu?" + p)
      .then((d) => { if (!stale) setDishes(d.dishes); })
      .catch((e) => setNote(e.message));
    return () => { stale = true; };
  }, [open, price, spice, api]);

  async function add(dish: Row) {
    try {
      try {
        await api("/api/cart", { dish_id: dish.id });
      } catch (e) {
        if (!String(e).includes("DIFFERENT_RESTAURANT")) throw e;
        if (!window.confirm("Your cart has food from another restaurant. Replace it?")) return;
        await api("/api/cart", { dish_id: dish.id, replace_cart: true });
      }
      setNote(dish.name + " added to your cart.");
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Could not add this dish.");
    }
  }

  function checkout() {
    sessionStorage.setItem("twiggy_pending_q", "Show me the order preview for my cart");
    window.location.href = "/";
  }

  const field = "rounded-full border border-stone-200 bg-white px-4 py-2 text-sm";
  const card = "rounded-2xl border border-stone-200 bg-white p-4 text-left shadow-sm transition hover:shadow-lg";

  return (
    <main className="mx-auto min-h-screen max-w-6xl px-4 py-6 text-[#1F1A17]">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-3xl font-extrabold">Explore</h1>
        <div className="flex gap-2">
          <a href="/" className={field}>Genie chat</a>
          <button type="button" onClick={checkout} className="rounded-full bg-[#E8553E] px-4 py-2 text-sm font-bold text-white">Review cart</button>
        </div>
      </div>
      {note && <p role="status" className="sticky top-2 z-10 mt-3 rounded-xl bg-amber-100 p-3 text-sm font-semibold">{note}</p>}

      {!open ? (
        <>
          <div className="mt-4 flex gap-2 overflow-x-auto pb-2">
            {CUISINES.filter((c) => c === "All" || available.includes(c)).map((c) => (
              <button key={c} type="button" onClick={() => setCuisine(c)} className={"shrink-0 rounded-full px-4 py-2 text-sm font-semibold " + (c === cuisine ? "bg-[#E8553E] text-white" : "border border-stone-200 bg-white")}>{c}</button>
            ))}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search restaurants" aria-label="Search restaurants" className={field} />
            <select value={rating} onChange={(e) => setRating(e.target.value)} aria-label="Rating" className={field}>
              <option value="">Any rating</option><option value="4">4.0+</option><option value="4.5">4.5+</option>
            </select>
            <select value={eta} onChange={(e) => setEta(e.target.value)} aria-label="Delivery time" className={field}>
              <option value="">Any time</option><option value="30">Within 30 min</option><option value="45">Within 45 min</option>
            </select>
          </div>
          {list === null && <p className="mt-6">Loading restaurants...</p>}
          {list?.length === 0 && <p className="mt-6">No restaurants match these filters.</p>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {list?.map((r) => (
              <button key={r.id} type="button" className={card} onClick={() => { setOpen(r); setNote(""); }}>
                <img src={photo(r.cuisine)} alt="" onError={hide} loading="lazy" className="mb-3 h-40 w-full rounded-xl object-cover" />
                <h3 className="font-extrabold">{r.name}</h3>
                <p className="text-sm text-stone-600">{r.cuisine} · ★ {r.rating} · {r.eta_minutes} min</p>
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <button type="button" onClick={() => { setOpen(null); setNote(""); }} className={"mt-4 " + field}>← All restaurants</button>
          <h2 className="mt-4 text-2xl font-extrabold">{open.name}</h2>
          <p className="text-sm text-stone-600">Only dishes that match your diet and allergens are shown.</p>
          <div className="mt-3 flex flex-wrap gap-2">
            <select value={price} onChange={(e) => setPrice(e.target.value)} aria-label="Price" className={field}>
              <option value="">Any price</option><option value="200">Under ₹200</option><option value="300">Under ₹300</option><option value="500">Under ₹500</option>
            </select>
            <select value={spice} onChange={(e) => setSpice(e.target.value)} aria-label="Spice" className={field}>
              <option value="">Any spice</option><option value="3">Spicy (3+)</option><option value="4">Very spicy (4+)</option>
            </select>
          </div>
          {dishes === null && <p className="mt-6">Loading dishes...</p>}
          {dishes?.length === 0 && <p className="mt-6">No dishes match these filters.</p>}
          <div className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {dishes?.map((d) => (
              <div key={d.id} className={card}>
                <h3 className="font-extrabold">{d.name}</h3>
                <p className="text-sm text-stone-600">₹{d.price} · spice {d.spice_level}/5 · {d.eta_minutes} min</p>
                <button type="button" onClick={() => add(d)} className="mt-3 w-full rounded-xl bg-[#E8553E] py-2 text-sm font-bold text-white">Add to cart</button>
              </div>
            ))}
          </div>
        </>
      )}
    </main>
  );
}
