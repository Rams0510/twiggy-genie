"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { Sparkles, LogIn, ArrowRight } from "lucide-react";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextQ = searchParams.get("q");

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  function finishAuth(token: string) {
    localStorage.setItem("twiggy_token", token);
    if (nextQ) {
      sessionStorage.setItem("twiggy_pending_q", nextQ);
    }
    router.push("/");
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Invalid email or password");
        return;
      }
      finishAuth(data.token);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  async function handleDemoLogin(demoEmail: string) {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: demoEmail, password: "twiggy123" }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Demo login failed");
        return;
      }
      finishAuth(data.token);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Left: Midnight Food Bazaar */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#231F1D] p-12 text-amber-50 lg:flex">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#FF7A59] text-[#231F1D]">
            <Sparkles className="h-6 w-6" />
          </div>
          <span className="text-2xl font-extrabold tracking-tight">
            Twiggy Genie
          </span>
        </div>
        <div className="space-y-4">
          <span className="inline-block rounded-full bg-[#3A312D] px-3 py-1 text-xs font-bold text-[#fbbf24]">
            Midnight Food Bazaar • Powered by MCP
          </span>
          <h1 className="text-4xl font-extrabold leading-tight">
            Crave it. Say it.
            <br />
            <span className="text-[#FF7A59]">Ordered safely.</span>
          </h1>
          <p className="max-w-md text-sm text-purple-200/80">
            Every dish is checked in code against your diet, allergens, budget,
            and delivery ETA before it ever reaches your cart.
          </p>
        </div>
        <p className="text-xs text-purple-300/60">
          120 restaurants • 3,000 dishes • 6 cities
        </p>
      </div>

      {/* Right: Login Form */}
      <div className="flex items-center justify-center bg-[#FFF9F2] p-6">
        <div className="w-full max-w-md rounded-3xl border border-purple-100 bg-white p-8 shadow-xl">
          <div className="mb-6 flex items-center justify-between">
            <h2 className="text-2xl font-extrabold text-[#231F1D]">Log in</h2>
            <Link
              href={nextQ ? `/signup?q=${encodeURIComponent(nextQ)}` : "/signup"}
              className="text-xs font-bold text-[#FF7A59] hover:underline"
            >
              Create account →
            </Link>
          </div>

          {error && (
            <div className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="mb-1 block text-xs font-bold text-[#231F1D]/70">
                Email
              </label>
              <input
                type="email"
                required
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#FF7A59]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-[#231F1D]/70">
                Password{" "}
                <span className="font-normal text-[#231F1D]/50">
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
                className="w-full rounded-xl border border-purple-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#FF7A59]"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#231F1D] py-2.5 text-sm font-extrabold text-white transition hover:bg-[#3A312D] disabled:opacity-50"
            >
              <LogIn className="h-4 w-4" />
              {loading ? "Logging in..." : "Log in"}
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <div className="mt-6 border-t border-purple-100 pt-4">
            <p className="mb-2 text-center text-xs font-bold uppercase tracking-wider text-[#231F1D]/50">
              Quick Demo Accounts
            </p>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin("veg@twiggy.demo")}
                className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 hover:bg-emerald-100"
              >
                Asha (Veg, Bengaluru)
              </button>
              <button
                type="button"
                disabled={loading}
                onClick={() => handleDemoLogin("nonveg@twiggy.demo")}
                className="rounded-xl border border-purple-200 bg-purple-50 px-3 py-2 text-xs font-bold text-[#231F1D] hover:bg-purple-100"
              >
                Rohan (Non-Veg, Mumbai)
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-[#231F1D]" />}>
      <LoginForm />
    </Suspense>
  );
}
