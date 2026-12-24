"use client";

import { useState } from "react";
import { X } from "lucide-react";
import type { UserProfile } from "./AuthScreen";

interface ProfileModalProps {
  token: string;
  user: UserProfile;
  onClose: () => void;
  onUpdated: (user: UserProfile) => void;
}

const CITIES = ["Bengaluru", "Mumbai", "Delhi", "Hyderabad", "Chennai", "Pune"];
const DIETS = ["veg", "jain", "eggetarian", "nonveg"] as const;

export function ProfileModal({
  token,
  user,
  onClose,
  onUpdated,
}: ProfileModalProps) {
  const [name, setName] = useState(user.name);
  const [address, setAddress] = useState(user.address);
  const [city, setCity] = useState(user.city);
  const [diet, setDiet] = useState(user.diet);
  const [allergens, setAllergens] = useState(user.allergens.join(", "));
  const [budget, setBudget] = useState(String(user.budget));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const res = await fetch("/api/auth/profile", {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          name,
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
        setError(data.error || "Failed to update profile");
        return;
      }
      onUpdated(data.user);
      onClose();
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-2xl">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-extrabold text-[#1e1b4b]">
            Your Profile & Guardrails
          </h2>
          <button
            onClick={onClose}
            className="rounded-full p-1.5 text-indigo-900/60 hover:bg-indigo-50"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {error && (
          <div className="mb-3 rounded-xl bg-rose-50 px-3 py-2 text-sm font-semibold text-[#f43f5e]">
            {error}
          </div>
        )}

        <form onSubmit={handleSave} className="space-y-3">
          <div>
            <label className="mb-1 block text-xs font-bold text-indigo-900/70">
              Name
            </label>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-sm outline-none focus:border-[#f97316]"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-bold text-indigo-900/70">
              Delivery Address
            </label>
            <input
              type="text"
              required
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-sm outline-none focus:border-[#f97316]"
            />
          </div>
          <div className="grid grid-cols-2 gap-2">
            <div>
              <label className="mb-1 block text-xs font-bold text-indigo-900/70">
                City
              </label>
              <select
                value={city}
                onChange={(e) => setCity(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-sm outline-none focus:border-[#f97316]"
              >
                {CITIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-indigo-900/70">
                Diet
              </label>
              <select
                value={diet}
                onChange={(e) =>
                  setDiet(e.target.value as (typeof DIETS)[number])
                }
                className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-sm outline-none focus:border-[#f97316]"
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
              <label className="mb-1 block text-xs font-bold text-indigo-900/70">
                Allergens
              </label>
              <input
                type="text"
                placeholder="peanuts, dairy"
                value={allergens}
                onChange={(e) => setAllergens(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-sm outline-none focus:border-[#f97316]"
              />
            </div>
            <div>
              <label className="mb-1 block text-xs font-bold text-indigo-900/70">
                Budget (₹)
              </label>
              <input
                type="number"
                min={50}
                value={budget}
                onChange={(e) => setBudget(e.target.value)}
                className="w-full rounded-xl border border-indigo-200 px-3 py-2 text-sm outline-none focus:border-[#f97316]"
              />
            </div>
          </div>
          <button
            type="submit"
            disabled={saving}
            className="mt-2 w-full rounded-xl bg-[#1e1b4b] py-2.5 text-sm font-extrabold text-white transition hover:bg-indigo-900 disabled:opacity-50"
          >
            {saving ? "Saving..." : "Save Profile"}
          </button>
        </form>
      </div>
    </div>
  );
}
