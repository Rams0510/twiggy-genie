"use client";

import { useEffect, useState } from "react";
import { Leaf, ShieldAlert, Wallet, MapPin, Pencil, History } from "lucide-react";
import type { UserProfile } from "@/components/AuthScreen";

type Order = { order_id: string; total_amount: number; placed_at: string; status: string; items: string[] };

export function SidebarPanels({ token, user, refreshKey, onEdit }: { token: string; user: UserProfile; refreshKey: string; onEdit: () => void }) {
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let stale = false;
    fetch("/api/orders", { headers: { Authorization: "Bearer " + token } })
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((d) => { if (!stale) { setOrders(d.orders); setFailed(false); } })
      .catch(() => { if (!stale) setFailed(true); });
    return () => { stale = true; };
  }, [token, refreshKey]);

  const rows = [
    { Icon: Leaf, color: "text-emerald-700", label: "Diet", value: user.diet },
    { Icon: ShieldAlert, color: "text-amber-600", label: "Allergies", value: user.allergens.join(", ") || "None" },
    { Icon: Wallet, color: "text-[#E8553E]", label: "Budget", value: "₹" + user.budget },
    { Icon: MapPin, color: "text-blue-600", label: "City", value: user.city },
  ];
  const card = "mt-4 rounded-3xl border border-stone-200 bg-white p-4 shadow-sm";

  return (
    <>
      <div className={card}>
        <div className="flex items-center justify-between">
          <h2 className="font-extrabold">Your preferences</h2>
          <button type="button" onClick={onEdit} className="flex items-center gap-1 text-sm font-bold text-[#E8553E]">
            <Pencil className="h-4 w-4" /> Edit
          </button>
        </div>
        {rows.map(({ Icon, color, label, value }) => (
          <div key={label} className="flex items-center gap-2 border-b border-stone-100 py-2 text-sm last:border-0">
            <Icon className={"h-4 w-4 " + color} />
            <span className="text-stone-500">{label}</span>
            <span className="ml-auto text-right font-semibold capitalize">{value}</span>
          </div>
        ))}
      </div>
      <div className={card}>
        <h2 className="flex items-center gap-2 font-extrabold"><History className="h-4 w-4" /> Order history</h2>
        {failed && <p className="mt-2 text-sm text-rose-600">Could not load your orders.</p>}
        {!failed && orders === null && <p className="mt-2 text-sm text-stone-500">Loading...</p>}
        {!failed && orders?.length === 0 && <p className="mt-2 text-sm text-stone-500">No orders yet.</p>}
        {orders?.map((o) => (
          <div key={o.order_id} className="border-b border-stone-100 py-2 text-sm last:border-0">
            <p className="font-semibold">{o.items.join(", ")}</p>
            <p className="text-xs text-stone-500">
              ₹{o.total_amount} · {new Date(o.placed_at).toLocaleDateString("en-IN", { day: "numeric", month: "short" })} · {o.status.replace(/_/g, " ")}
            </p>
          </div>
        ))}
      </div>
    </>
  );
}
