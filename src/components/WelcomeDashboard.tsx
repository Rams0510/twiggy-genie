"use client";
import { SiteNotice } from "@/components/SiteNotice";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Sparkles, Search, Star, ShieldCheck, Mic, ArrowRight } from "lucide-react";

export interface PublicRestaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  rating: number;
  priceBand: number;
}

const QUICK_CHIPS = [
  "Order something spicy under ₹300 in 30 mins",
  "Top-rated vegetarian dinner without dairy",
  "Jain-friendly lunch near me",
  "Biryani under ₹350",
];

const CUISINES = [
  "North Indian",
  "South Indian",
  "Biryani",
  "Chinese",
  "Italian",
  "Desserts",
];

const PHOTOS: Record<string, string> = {"biryani":"/images/biryani.jpg","chinese":"/images/chinese.jpg","desserts":"/images/desserts.jpg","healthy":"/images/healthy.jpg","italian":"/images/italian.jpg","north-indian":"/images/north-indian.jpg","seafood":"/images/seafood.jpg","south-indian":"/images/south-indian.jpg","street-food":"/images/street-food.jpg"};
const photoFor = (c: string) => PHOTOS[c.toLowerCase().replace(/ /g, "-")];

export function WelcomeDashboard({
  topRestaurants,
}: {
  topRestaurants: PublicRestaurant[];
}) {
  const router = useRouter();
  const [craving, setCraving] = useState("");

  function goToLoginWithCraving(text: string) {
    const q = text.trim();
    if (q) {
      router.push(`/login?q=${encodeURIComponent(q)}`);
    } else {
      router.push("/login");
    }
  }

  return (
    <div className="welcome min-h-screen bg-[#FFF9F2] text-[#1F1A17]">
      {/* Top Nav */}
      <header className="brand-nav border-b border-amber-200/70 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <img src="/logo.svg" alt="" className="h-12 w-12" />
            <span className="wordmark">Twiggy <em>Genie</em></span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl border border-[#1F1A17]/20 px-4 py-1.5 text-sm font-bold text-[#1F1A17] hover:bg-amber-50"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-xl bg-[#E8553E] px-4 py-1.5 text-sm font-extrabold text-white hover:bg-[#D9432A]"
            >
              Sign up
            </Link>
          </div>
        </div>
      </header>

      {/* Hero */}
      <section className="hero-cinema px-4 py-16 text-[#FFF7EA]">
        <div className="hero-copy mx-auto max-w-6xl">
          <img src="/mascot.svg" alt="" className="mascot" />
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#1F1A17]/40 px-3.5 py-1 text-xs font-bold text-[#FFB400]">
            <Mic className="h-3.5 w-3.5 text-[#12824C]" /> Voice &amp; Chat •
            Powered by MCP
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            What are you <span>craving</span> tonight?
          </h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-purple-200/80">
            Tell Genie your budget, spice level, and delivery time. Diet,
            allergens, and confirmation are enforced in code.
          </p>

          {/* Craving Box */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              goToLoginWithCraving(craving);
            }}
            className="mx-auto mt-7 flex max-w-2xl items-center gap-2 rounded-2xl bg-white p-2 shadow-2xl"
          >
            <Search className="ml-2 h-5 w-5 shrink-0 text-[#231F1D]/40" />
            <input
              type="text"
              value={craving}
              onChange={(e) => setCraving(e.target.value)}
              placeholder="e.g. Order something spicy under ₹300 that arrives in 30 minutes"
              className="flex-1 bg-transparent px-2 py-2 text-sm text-[#231F1D] outline-none"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-[#FFB400] px-4 py-2.5 text-sm font-extrabold text-[#1F1A17] hover:bg-amber-400"
            >
              Ask Genie <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          {/* Quick Chips */}
          <div className="mx-auto mt-4 flex max-w-2xl flex-wrap justify-center gap-2">
            {QUICK_CHIPS.map((chip) => (
              <button
                key={chip}
                type="button"
                onClick={() => goToLoginWithCraving(chip)}
                className="rounded-full border border-purple-400/30 bg-[#3A312D] px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:border-[#FF7A59]"
              >
                {chip}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Cuisines */}
      <section className="mx-auto max-w-6xl px-4 py-10">
        <h2 className="text-lg font-extrabold">Explore Cuisines</h2>
        <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {CUISINES.map((c) => (
            <button
              key={c}
              type="button"
              onClick={() => goToLoginWithCraving(`Show me ${c} food`)}
              className="rounded-2xl border border-purple-100 bg-white p-3 text-center text-xs font-extrabold text-[#231F1D] shadow-xs transition hover:border-[#FF7A59]"
            >
              {photoFor(c) && (
                <img src={photoFor(c)} alt="" loading="lazy" className="food-photo mb-2 aspect-square w-full rounded-xl object-cover" />
              )}
              {c}
            </button>
          ))}
        </div>
      </section>

      {/* Top-Rated Open Restaurants (Real DB Data) */}
      <section className="mx-auto max-w-6xl px-4 pb-10">
        <h2 className="text-lg font-extrabold">Top-Rated Open Restaurants</h2>
        <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {topRestaurants.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() =>
                goToLoginWithCraving(`Show me the menu for ${r.name} (${r.id})`)
              }
              className="flex flex-col justify-between rounded-2xl border border-purple-100 bg-white p-4 text-left shadow-xs transition hover:border-[#FF7A59]"
            >
              {photoFor(r.cuisine) && (
                <img src={photoFor(r.cuisine)} alt="" loading="lazy" className="food-photo mb-3 h-40 w-full rounded-xl object-cover" />
              )}
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-[#231F1D]">{r.name}</h3>
                  <p className="text-xs text-[#231F1D]/60">
                    {r.cuisine} • {r.city}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-[#10b981]">
                  <Star className="h-3 w-3 fill-current" /> {r.rating}
                </span>
              </div>
              <p className="mt-3 text-[11px] font-bold text-[#FF7A59]">
                {"₹".repeat(r.priceBand)} • Tap to order with Genie →
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* How Genie Works */}
      <section className="border-t border-purple-100 bg-white px-4 py-10">
        <div className="mx-auto max-w-6xl">
          <h2 className="text-center text-lg font-extrabold">How Genie Works</h2>
          <div className="mt-6 grid grid-cols-1 gap-4 md:grid-cols-3">
            <div className="rounded-2xl bg-[#FFF9F2] p-5">
              <p className="text-xs font-extrabold uppercase text-[#FF7A59]">
                1. Ask or Speak
              </p>
              <p className="mt-1 text-sm font-bold">
                Type or speak in English, Hindi, or Hinglish.
              </p>
            </div>
            <div className="rounded-2xl bg-[#FFF9F2] p-5">
              <p className="text-xs font-extrabold uppercase text-[#10b981]">
                2. Guardrails Check
              </p>
              <p className="mt-1 text-sm font-bold">
                <ShieldCheck className="mr-1 inline h-4 w-4 text-[#10b981]" />
                Diet, allergens, budget &amp; ETA are enforced in code.
              </p>
            </div>
            <div className="rounded-2xl bg-[#FFF9F2] p-5">
              <p className="text-xs font-extrabold uppercase text-[#231F1D]">
                3. Preview &amp; Confirm
              </p>
              <p className="mt-1 text-sm font-bold">
                Nothing is ordered until you say &ldquo;Yes&rdquo; on the preview.
              </p>
            </div>
          </div>
        </div>
      </section>
      <SiteNotice />
    </div>
  );
}
