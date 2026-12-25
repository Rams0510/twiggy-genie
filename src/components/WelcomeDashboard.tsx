"use client";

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
    <div className="min-h-screen bg-[#fefce8] text-[#1a0b2e]">
      {/* Top Nav */}
      <header className="border-b border-purple-100 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1a0b2e] text-[#f59e0b]">
              <Sparkles className="h-5 w-5" />
            </div>
            <span className="text-lg font-extrabold tracking-tight">
              Twiggy Genie
            </span>
          </div>
          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl border border-purple-200 px-4 py-1.5 text-xs font-bold text-[#1a0b2e] hover:bg-purple-50"
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="rounded-xl bg-[#f59e0b] px-4 py-1.5 text-xs font-extrabold text-[#1a0b2e] hover:bg-amber-400"
            >
              Sign up
            </Link>
          </div>
        </div>
      </header>

      {/* Hero: Midnight Food Bazaar */}
      <section className="bg-[#1a0b2e] px-4 py-14 text-amber-50">
        <div className="mx-auto max-w-4xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#2d1649] px-3.5 py-1 text-xs font-bold text-[#fbbf24]">
            <Mic className="h-3.5 w-3.5 text-[#10b981]" /> Voice &amp; Chat •
            Powered by MCP
          </span>
          <h1 className="mt-4 text-3xl font-extrabold tracking-tight sm:text-5xl">
            What are you craving tonight?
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
            <Search className="ml-2 h-5 w-5 shrink-0 text-[#1a0b2e]/40" />
            <input
              type="text"
              value={craving}
              onChange={(e) => setCraving(e.target.value)}
              placeholder="e.g. Order something spicy under ₹300 that arrives in 30 minutes"
              className="flex-1 bg-transparent px-2 py-2 text-sm text-[#1a0b2e] outline-none"
            />
            <button
              type="submit"
              className="flex items-center gap-1.5 rounded-xl bg-[#f59e0b] px-4 py-2.5 text-xs font-extrabold text-[#1a0b2e] hover:bg-amber-400"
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
                className="rounded-full border border-purple-400/30 bg-[#2d1649] px-3 py-1.5 text-xs font-semibold text-amber-100 transition hover:border-[#f59e0b]"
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
              className="rounded-2xl border border-purple-100 bg-white p-3 text-center text-xs font-extrabold text-[#1a0b2e] shadow-xs transition hover:border-[#f59e0b]"
            >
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
              className="flex flex-col justify-between rounded-2xl border border-purple-100 bg-white p-4 text-left shadow-xs transition hover:border-[#f59e0b]"
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="font-extrabold text-[#1a0b2e]">{r.name}</h3>
                  <p className="text-xs text-[#1a0b2e]/60">
                    {r.cuisine} • {r.city}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-xs font-bold text-[#10b981]">
                  <Star className="h-3 w-3 fill-current" /> {r.rating}
                </span>
              </div>
              <p className="mt-3 text-[11px] font-bold text-[#f59e0b]">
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
            <div className="rounded-2xl bg-[#fefce8] p-5">
              <p className="text-xs font-extrabold uppercase text-[#f59e0b]">
                1. Ask or Speak
              </p>
              <p className="mt-1 text-sm font-bold">
                Type or speak in English, Hindi, or Hinglish.
              </p>
            </div>
            <div className="rounded-2xl bg-[#fefce8] p-5">
              <p className="text-xs font-extrabold uppercase text-[#10b981]">
                2. Guardrails Check
              </p>
              <p className="mt-1 text-sm font-bold">
                <ShieldCheck className="mr-1 inline h-4 w-4 text-[#10b981]" />
                Diet, allergens, budget &amp; ETA are enforced in code.
              </p>
            </div>
            <div className="rounded-2xl bg-[#fefce8] p-5">
              <p className="text-xs font-extrabold uppercase text-[#1a0b2e]">
                3. Preview &amp; Confirm
              </p>
              <p className="mt-1 text-sm font-bold">
                Nothing is ordered until you say &ldquo;Yes&rdquo; on the preview.
              </p>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
