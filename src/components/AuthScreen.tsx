"use client";

import { useState } from "react";
import { Sparkles, LogIn, UserPlus } from "lucide-react";

export interface UserProfile {
  id: string;
  email: string | null;
  name: string;
  address: string;
  city: string;
  diet: "veg" | "jain" | "eggetarian" | "nonveg";
  allergens: string[];
  budget: number;
}

interface AuthScreenProps {
  onAuthSuccess: (token: string, user: UserProfile) => void;
}

const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];
const DIETS = ["veg", "jain", "eggetarian", "nonveg"] as const;

export function AuthScreen({ onAuthSuccess }: AuthScreenProps) {
  const [mode, setMode] = useState<"login" | "signup">("login");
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
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const payload =
        mode === "login"
          ? { email, password }
          : {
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
            };

      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        const fieldErrs = data.details?.fieldErrors
          ? Object.entries(data.details.fieldErrors)
              .map(([k, v]) => `${k}: ${(v as string[]).join(", ")}`)
              .join(" • ")
          : "";
        setError(fieldErrs ? `${data.error}: ${fieldErrs}` : data.error || "Authentication failed");
        return;
      }
      onAuthSuccess(data.token, data.user);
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
      onAuthSuccess(data.token, data.user);
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center p-4">
      <div className="w-full max-w-md rounded-3xl border border-indigo-100 bg-white p-6 shadow-xl">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#1e1b4b] text-[#f97316]">
            <Sparkles className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-2xl font-extrabold text-[#1e1b4b]">
              Twiggy Genie
            </h1>
            <p className="text-sm text-indigo-900/60">
              Your safe AI food-ordering genie
            </p>
          </div>
        </div>

        <div className="mb-4 flex rounded-xl bg-amber-50 p-1">
          <button
            type="button"
            onClick={() => {
              setMode("login");
              setError("");
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition ${
              mode === "login"
                ? "bg-[#1e1b4b] text-white"
                : "text-[#1e1b4b]/70 hover:text-[#1e1b4b]"
            }`}
          >
            <LogIn className="h-4 w-4" /> Log in
          </button>
          <button
            type="button"
            onClick={() => {
              setMode("signup");
              setError("");
            }}
            className={`flex flex-1 items-center justify-center gap-1.5 rounded-lg py-2 text-sm font-bold transition ${
              mode === "signup"
                ? "bg-[#1e1b4b] text-white"
                : "text-[#1e1b4b]/70 hover:text-[#1e1b4b]"
            }`}
          >
            <UserPlus className="h-4 w-4" /> Sign up
          </button>
        </div>

        {error && (
          <div className="mb-4 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-[#f43f5e]">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3">
          <input
            type="email"
            required
            placeholder="Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
          />
          <input
            type="password"
            required
            placeholder="Password (min 6 chars)"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
          />

          {mode === "signup" && (
            <>
              <input
                type="text"
                required
                placeholder="Full Name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
              />
              <input
                type="text"
                required
                placeholder="Delivery Address"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3.5 py-2.5 text-sm outline-none focus:border-[#f97316]"
              />
              <div className="grid grid-cols-2 gap-2">
                <select
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="rounded-xl border border-indigo-200 px-3 py-2.5 text-sm outline-none focus:border-[#f97316]"
                >
                  {CITIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
                <select
                  value={diet}
                  onChange={(e) =>
                    setDiet(e.target.value as (typeof DIETS)[number])
                  }
                  className="rounded-xl border border-indigo-200 px-3 py-2.5 text-sm outline-none focus:border-[#f97316]"
                >
                  {DIETS.map((d) => (
                    <option key={d} value={d}>
                      {d}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  placeholder="Allergens (e.g. peanuts, dairy)"
                  value={allergens}
                  onChange={(e) => setAllergens(e.target.value)}
                  className="rounded-xl border border-indigo-200 px-3 py-2.5 text-sm outline-none focus:border-[#f97316]"
                />
                <input
                  type="number"
                  min={50}
                  placeholder="Budget (₹)"
                  value={budget}
                  onChange={(e) => setBudget(e.target.value)}
                  className="rounded-xl border border-indigo-200 px-3 py-2.5 text-sm outline-none focus:border-[#f97316]"
                />
              </div>
            </>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-[#f97316] py-2.5 text-sm font-extrabold text-white shadow-sm transition hover:bg-orange-600 disabled:opacity-50"
          >
            {loading
              ? "Please wait..."
              : mode === "login"
              ? "Log in to Genie"
              : "Create Account"}
          </button>
        </form>

        <div className="mt-5 border-t border-indigo-100 pt-4">
          <p className="mb-2 text-center text-xs font-bold uppercase tracking-wider text-indigo-900/50">
            Quick Demo Accounts
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemoLogin("veg@twiggy.demo")}
              className="rounded-xl border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs font-bold text-emerald-800 transition hover:bg-emerald-100"
            >
              Asha (Veg, Bengaluru)
            </button>
            <button
              type="button"
              disabled={loading}
              onClick={() => handleDemoLogin("nonveg@twiggy.demo")}
              className="rounded-xl border border-indigo-200 bg-indigo-50 px-3 py-2 text-xs font-bold text-[#1e1b4b] transition hover:bg-indigo-100"
            >
              Rohan (Non-Veg, Mumbai)
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
