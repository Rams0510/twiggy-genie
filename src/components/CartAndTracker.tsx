"use client";

import { ShoppingBag, RefreshCw, XCircle, CheckCircle2, Clock } from "lucide-react";

export interface CartData {
  restaurant: { id: string; name: string; is_open: boolean } | null;
  items: Array<{
    dish_id: string;
    name: string;
    quantity: number;
    unit_price: number;
    line_total: number;
    veg_type: string;
  }>;
  total_amount: number;
  effective_budget?: number;
  user_budget: number;
  exceeds_budget: boolean;
  requires_extra_confirmation: boolean;
}

export interface OrderData {
  order_id: string;
  status: string;
  total_amount: number;
  delivery_address: string;
  eta_minutes: number;
  placed_at: string;
}

interface CartAndTrackerProps {
  cart: CartData | null;
  activeOrder: OrderData | null;
  onRefreshOrder: () => void;
  onCancelOrder: () => void;
}

const TIMELINE = [
  "PLACED",
  "ACCEPTED",
  "PREPARING",
  "OUT_FOR_DELIVERY",
  "DELIVERED",
];

export function CartAndTracker({
  cart,
  activeOrder,
  onRefreshOrder,
  onCancelOrder,
}: CartAndTrackerProps) {
  const budget = cart?.effective_budget ?? cart?.user_budget ?? 500;
  const total = cart?.total_amount ?? 0;
  const pct = Math.min(100, Math.round((total / Math.max(1, budget)) * 100));
  const barColor =
    total > budget
      ? "bg-[#f43f5e]"
      : pct >= 80
      ? "bg-[#F4511E]"
      : "bg-[#10b981]";

  const currentIdx = activeOrder ? TIMELINE.indexOf(activeOrder.status) : -1;

  return (
    <div className="flex flex-col gap-4">
      {/* Live Cart */}
      <div className="rounded-3xl border border-indigo-100 bg-white p-4 shadow-sm">
        <div className="mb-3 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <ShoppingBag className="h-5 w-5 text-[#F4511E]" />
            <h3 className="font-extrabold text-[#231F1D]">Live Cart</h3>
          </div>
          {cart?.restaurant && (
            <span className="rounded-full bg-indigo-50 px-2.5 py-0.5 text-xs font-bold text-[#231F1D]">
              {cart.restaurant.name}
            </span>
          )}
        </div>

        {/* Budget Bar */}
        <div className="mb-3 rounded-2xl bg-amber-50/70 p-2.5">
          <div className="mb-1 flex justify-between text-xs font-bold">
            <span className="text-indigo-900/70">Budget</span>
            <span
              className={
                total > budget ? "text-[#f43f5e]" : "text-[#231F1D]"
              }
            >
              ₹{total} / ₹{budget}
            </span>
          </div>
          <div className="h-2 w-full overflow-hidden rounded-full bg-indigo-100">
            <div
              className={`h-full transition-all duration-300 ${barColor}`}
              style={{ width: `${pct}%` }}
            />
          </div>
          {total > budget && (
            <p className="mt-1 text-[11px] font-bold text-[#f43f5e]">
              Over budget by ₹{total - budget}
            </p>
          )}
        </div>

        {!cart || cart.items.length === 0 ? (
          <p className="py-4 text-center text-xs text-indigo-900/50">
            Your cart is empty. Ask Genie to find something delicious!
          </p>
        ) : (
          <div className="space-y-2">
            {cart.items.map((item) => (
              <div
                key={item.dish_id}
                className="flex items-center justify-between rounded-xl bg-amber-50/40 px-3 py-2 text-sm"
              >
                <div className="min-w-0 flex-1 pr-2">
                  <p className="truncate font-bold text-[#231F1D]">
                    {item.name}
                  </p>
                  <p className="text-xs text-indigo-900/60">
                    ₹{item.unit_price} × {item.quantity}
                  </p>
                </div>
                <span className="font-extrabold text-[#231F1D]">
                  ₹{item.line_total}
                </span>
              </div>
            ))}
            <div className="flex items-center justify-between border-t border-indigo-100 pt-2 text-sm font-extrabold text-[#231F1D]">
              <span>Total</span>
              <span>₹{total}</span>
            </div>
          </div>
        )}
      </div>

      {/* Order Status Tracker */}
      {activeOrder && (
        <div className="rounded-3xl border border-emerald-200 bg-white p-4 shadow-sm">
          <div className="mb-3 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Clock className="h-5 w-5 text-[#10b981]" />
              <h3 className="font-extrabold text-[#231F1D]">Order Status</h3>
            </div>
            <button
              onClick={onRefreshOrder}
              title="Refresh status"
              className="rounded-full p-1.5 text-indigo-900/60 hover:bg-indigo-50"
            >
              <RefreshCw className="h-4 w-4" />
            </button>
          </div>

          <p className="mb-3 text-xs text-indigo-900/70">
            ETA: <span className="font-bold">{activeOrder.eta_minutes} mins</span> • ₹
            {activeOrder.total_amount}
          </p>

          {activeOrder.status === "CANCELLED" ? (
            <div className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-[#f43f5e]">
              Order Cancelled
            </div>
          ) : (
            <div className="space-y-2">
              {TIMELINE.map((step, idx) => {
                const done = idx <= currentIdx;
                return (
                  <div key={step} className="flex items-center gap-2.5">
                    <CheckCircle2
                      className={`h-4 w-4 shrink-0 ${
                        done ? "text-[#10b981]" : "text-indigo-200"
                      }`}
                    />
                    <span
                      className={`text-xs font-bold ${
                        done ? "text-[#231F1D]" : "text-indigo-900/40"
                      }`}
                    >
                      {step.replace(/_/g, " ")}
                    </span>
                  </div>
                );
              })}
              {activeOrder.status !== "DELIVERED" &&
                activeOrder.status !== "OUT_FOR_DELIVERY" && (
                  <button
                    onClick={onCancelOrder}
                    className="mt-2 flex w-full items-center justify-center gap-1.5 rounded-xl border border-rose-200 py-1.5 text-xs font-bold text-[#f43f5e] hover:bg-rose-50"
                  >
                    <XCircle className="h-3.5 w-3.5" /> Cancel Order
                  </button>
                )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
