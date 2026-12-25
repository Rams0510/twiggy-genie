"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Sparkles, UserPlus, ArrowRight } from "lucide-react";

const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];
const DIETS = ["veg", "jain", "eggetarian", "nonveg"] as const;

function SignupForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextQ = searchParams.get("q");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [name, setName] = useState("");
  const [address, setAddress] = useState("");
  const [city, setCity] = useState("Bengaluru");
  const [diet, setDiet] = useState<(typeof DIETS)[number]>("veg");
  const [allergens, setAllergens] = useState("");
  const [budget, setBudget] = useState("500");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email,
          password,
          name: name || "Twiggy User",
          address,
          city,
          diet,
          allergens: allergens
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean),
          budget: Number(budget) || 500,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Signup failed");
        return;
      }
      localStorage.setItem("twiggy_token", data.token);
      if (nextQ) {
        sessionStorage.setItem("twiggy_pending_q", nextQ);
      }
      router.push("/");
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: Midnight Food Bazaar */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#1a0b2e] p-12 text-amber-50 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#f59e0b] text-[#1a0b2e]">
            <Sparkles className="h-6 w-6" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">
            Twiggy Genie
          </span>
        </div>
        <div className="space-y-4">
          <span className="inline-block rounded-full bg-[#2d1649] px-3 py-1 text-xs font-bold text-[#10b981]">
            Your Guardrails, Enforced in Code
          </span>
          <h1 className="text-4xl font-extrabold leading-tight">
            Set your diet &amp; budget once.
            <br />
            <span className="text-[#f59e0b]">Genie never forgets.</span>
          </h1>
          <p className="max-w-md text-sm text-purple-200/80">
            Whether you&apos;re Jain, eggetarian, or peanut-free, our MCP
            server blocks unsafe dishes before they touch your cart.
          </p>
        </div>
        <p className="text-xs text-purple-300/60">
          Speak in English, Hindi, or Hinglish
        </p>
      </div>

      {/* Right: Signup Form */}
      <div className="flex items-center justify-center bg-[#fefce8] p-6">
        <div className="w-full max-w-md rounded-3xl border border-purple-100 bg-white p-8 shadow-xl">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-2xl font-extrabold text-[#1a0b2e]">Sign up</h2>
            <Link
              href={nextQ ? `/login?q=${encodeURIComponent(nextQ)}` : "/login"}
              className="text-xs font-bold text-[#f59e0b] hover:underline"
            >
              Already have an account? →
            </Link>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-3">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1a0b2e]/70">
                Email
              </label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-purple-200 px-3.5 py-2 text-sm outline-none focus:border-[#f59e0b]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1a0b2e]/70">
                Password{" "}
                <span className="font-normal text-[#1a0b2e]/50">
                  (minimum 6 characters)
                </span>
              </label>
              <input
                type="password"
                required
                minLength={6}
                placeholder="••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-purple-200 px-3.5 py-2 text-sm outline-none focus:border-[#f59e0b]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1a0b2e]/70">
                Full Name
              </label>
              <input
                type="text"
                required
                placeholder="Asha Sharma"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-purple-200 px-3.5 py-2 text-sm outline-none focus:border-[#f59e0b]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#1a0b2e]/70">
                Delivery Address
              </label>
              <input
                type="text"
                required
                placeholder="12 MG Road, Indiranagar"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-purple-200 px-3.5 py-2 text-sm outline-none focus:border-[#f59e0b]"
              />
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1a0b2e]/70">
                  City
                </label>
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm outline-none focus:border-[#f59e0b]"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1a0b2e]/70">
                  Diet
                </label>
                <select
                  value={diet}
                  onChange={(e) =>
                    setDiet(e.target.value as (typeof DIETS)[number])
                  }
                  className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm outline-none focus:border-[#f59e0b]"
                >
                  {DIETS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1a0b2e]/70">
                  Allergens
                </label>
                <input
                  type="text"
                  placeholder="peanuts, dairy"
                  value={allergens}
                  onChange={(e) => setAllergens(e.target.value)}
                  className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm outline-none focus:border-[#f59e0b]"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-bold text-[#1a0b2e]/70">
                  Budget (₹)
                </label>
                <input
                  type="number"
                  min={50}
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="w-full rounded-xl border border-purple-200 px-3 py-2 text-sm outline-none focus:border-[#f59e0b]"
                />
              </div>
            </div>
            <button
              type="submit"
              disabled={loading}
              className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-[#f59e0b] py-2.5 text-sm font-extrabold text-[#1a0b2e] transition hover:bg-amber-400 disabled:opacity-50"
            >
              <UserPlus className="h-4 w-4" />
              {loading ? "Creating account..." : "Create Account"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}

export default function SignupPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#1a0b2e]" />}>
      <SignupForm />
    </Suspense>
  );
}
