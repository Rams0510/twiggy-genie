"use client";

import { useState, useEffect, useCallback } from "react";
import { Sparkles, User, LogOut, ShoppingBag, X } from "lucide-react";
import type { UserProfile } from "@/components/AuthScreen";
import { ProfileModal } from "@/components/ProfileModal";
import {
  CartAndTracker,
  type CartData,
  type OrderData,
} from "@/components/CartAndTracker";
import { GenieChat, type PreviewData } from "@/components/GenieChat";
import {
  WelcomeDashboard,
  type PublicRestaurant,
} from "@/components/WelcomeDashboard";
import { SidebarPanels } from "@/components/SidebarPanels";

export function HomeClient({
  topRestaurants,
}: {
  topRestaurants: PublicRestaurant[];
}) {
  const [token, setToken] = useState<string | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [cart, setCart] = useState<CartData | null>(null);
  const [pendingPreview, setPendingPreview] = useState<PreviewData | null>(null);
  const [activeOrder, setActiveOrder] = useState<OrderData | null>(null);
  const [showProfile, setShowProfile] = useState(false);
  const [mobileCartOpen, setMobileCartOpen] = useState(false);
  const [initialPrompt, setInitialPrompt] = useState<string | null>(null);

  const fetchCart = useCallback(async (authToken: string): Promise<CartData | null> => {
    try {
      const res = await fetch("/api/cart", {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) {
        const data: CartData = await res.json();
        setCart(data);
        return data;
      }
    } catch {
      // ignore
    }
    return null;
  }, []);

  const fetchOrder = useCallback(async (authToken: string, orderId: string) => {
    try {
      const res = await fetch(`/api/orders/${orderId}`, {
        headers: { Authorization: `Bearer ${authToken}` },
      });
      if (res.ok) setActiveOrder(await res.json());
    } catch {
      // ignore
    }
  }, []);

  const handlePreviewUpdated = useCallback((preview: PreviewData | null) => {
    setPendingPreview(preview);
    if (preview) {
      localStorage.setItem("twiggy_preview", JSON.stringify(preview));
    } else {
      localStorage.removeItem("twiggy_preview");
    }
  }, []);

  useEffect(() => {
    const savedPreview = localStorage.getItem("twiggy_preview");
    if (savedPreview) {
      try {
        setPendingPreview(JSON.parse(savedPreview));
      } catch {
        localStorage.removeItem("twiggy_preview");
      }
    }
    const pendingQ = sessionStorage.getItem("twiggy_pending_q");
    if (pendingQ) {
      setInitialPrompt(pendingQ);
    }
  }, []);

  useEffect(() => {
    const savedToken = localStorage.getItem("twiggy_token");
    if (!savedToken) return;
    fetch("/api/auth/profile", {
      headers: { Authorization: `Bearer ${savedToken}` },
    })
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user) {
          setToken(savedToken);
          setUser(data.user);
          fetchCart(savedToken);
        } else {
          localStorage.removeItem("twiggy_token");
        }
      })
      .catch(() => {});
  }, [fetchCart]);

  function handleLogout() {
    localStorage.removeItem("twiggy_token");
    localStorage.removeItem("twiggy_preview");
    setToken(null);
    setUser(null);
    setCart(null);
    setPendingPreview(null);
    setActiveOrder(null);
  }

  async function handleCancelOrder() {
    if (!token || !activeOrder) return;
    const res = await fetch(`/api/orders/${activeOrder.order_id}`, {
      method: "DELETE",
      headers: { Authorization: `Bearer ${token}` },
    });
    if (res.ok) {
      fetchOrder(token, activeOrder.order_id);
    }
  }

  if (!token || !user) {
    return <WelcomeDashboard topRestaurants={topRestaurants} />;
  }

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-[#FFF9F2]">
      {/* Top Profile Summary Bar */}
      <header className="flex shrink-0 items-center justify-between border-b border-amber-200/70 bg-white px-4 py-2">
        <div className="flex items-center gap-2.5">
          <img src="/logo.svg" alt="Twiggy Genie" className="h-9 w-9 rounded-xl" />
          <div>
            <h1 className="text-base font-extrabold text-[#1F1A17]">
              Twiggy Genie
            </h1>
            <p className="hidden text-xs text-[#231F1D]/60 sm:block">
              {user.city} • <span className="uppercase">{user.diet}</span> •
              Allergens:{" "}
              {user.allergens.length > 0 ? user.allergens.join(", ") : "none"} •
              Profile Budget: ₹{user.budget}
              {cart &&
                cart.effective_budget !== undefined &&
                cart.effective_budget < user.budget && (
                  <span className="ml-1 font-bold text-[#FF7A59]">
                    • Order Cap: ₹{cart.effective_budget}
                  </span>
                )}
            </p>
          </div>
        </div>

        <nav className="ml-3 mr-auto flex shrink-0 gap-1.5 text-sm font-bold">
          <span className="hidden rounded-full bg-[#E8553E] px-4 py-1.5 text-white sm:inline">Genie chat</span>
          <a href="/explore" className="rounded-full border border-stone-300 px-4 py-1.5 hover:bg-amber-50">Explore food</a>
          <a href="/connect" className="rounded-full border border-stone-300 px-4 py-1.5 hover:bg-amber-50">Connect AI</a>
        </nav>

        <div className="flex items-center gap-2">
          <button
            onClick={() => setMobileCartOpen(true)}
            className="flex items-center gap-1.5 rounded-xl bg-amber-50 px-3 py-1.5 text-xs font-bold text-[#231F1D] lg:hidden"
          >
            <ShoppingBag className="h-4 w-4 text-[#FF7A59]" />
            <span>₹{cart?.total_amount ?? 0}</span>
          </button>
          <button
            onClick={() => setShowProfile(true)}
            className="flex items-center gap-1.5 rounded-xl border border-purple-200 px-3 py-1.5 text-xs font-bold text-[#231F1D] hover:bg-purple-50"
          >
            <User className="h-4 w-4" />
            <span className="hidden sm:inline">Profile</span>
          </button>
          <button
            onClick={handleLogout}
            className="flex items-center gap-1.5 rounded-xl border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-600 hover:bg-rose-50"
          >
            <LogOut className="h-4 w-4" />
            <span className="hidden sm:inline">Log out</span>
          </button>
        </div>
      </header>

      {/* Main Layout: Chat center + Cart/Tracker right */}
      <main className="mx-auto flex min-h-0 w-full max-w-7xl flex-1 gap-4 overflow-hidden p-4">
        <div className="min-h-0 flex-1 overflow-hidden">
          <GenieChat
            token={token}
            userName={user.name}
            initialPrompt={initialPrompt}
            onInitialPromptConsumed={() => {
              sessionStorage.removeItem("twiggy_pending_q");
              setInitialPrompt(null);
            }}
            pendingPreview={pendingPreview}
            onPreviewUpdated={handlePreviewUpdated}
            onCartOrOrderUpdated={async (orderId, hadPreviewInTurn) => {
              const prevSig = cart
                ? `${cart.total_amount}:${cart.items.map((i) => `${i.dish_id}x${i.quantity}`).join(",")}`
                : "";
              const updatedCart = await fetchCart(token);
              const nextSig = updatedCart
                ? `${updatedCart.total_amount}:${updatedCart.items.map((i) => `${i.dish_id}x${i.quantity}`).join(",")}`
                : "";
              if (orderId) {
                handlePreviewUpdated(null);
                await fetchOrder(token, orderId);
              } else if (
                !hadPreviewInTurn &&
                updatedCart &&
                updatedCart.items.length > 0 &&
                nextSig !== prevSig
              ) {
                handlePreviewUpdated(null);
                const res = await fetch("/api/orders/preview", {
                  method: "POST",
                  headers: { Authorization: `Bearer ${token}` },
                });
                if (res.ok) {
                  handlePreviewUpdated(await res.json());
                }
              }
            }}
          />
        </div>

        <aside className="hidden w-80 shrink-0 overflow-y-auto lg:block">
          <CartAndTracker
            cart={cart}
            activeOrder={activeOrder}
            onRefreshOrder={() =>
              activeOrder && fetchOrder(token, activeOrder.order_id)
            }
            onCancelOrder={handleCancelOrder}
          />
          <SidebarPanels
            token={token}
            user={user}
            refreshKey={(activeOrder?.order_id ?? "") + (activeOrder?.status ?? "")}
            onEdit={() => { setMobileCartOpen(false); setShowProfile(true); }}
          />
        </aside>
      </main>

      {/* Mobile Cart Bottom Sheet */}
      {mobileCartOpen && (
        <div className="fixed inset-0 z-40 flex items-end bg-black/40 lg:hidden">
          <div className="max-h-[80vh] w-full overflow-y-auto rounded-t-3xl bg-[#FFF9F2] p-4">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-extrabold text-[#231F1D]">
                Cart &amp; Order Status
              </span>
              <button
                onClick={() => setMobileCartOpen(false)}
                className="rounded-full p-1 text-[#231F1D]/60"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <CartAndTracker
              cart={cart}
              activeOrder={activeOrder}
              onRefreshOrder={() =>
                activeOrder && fetchOrder(token, activeOrder.order_id)
              }
              onCancelOrder={handleCancelOrder}
            />
            <SidebarPanels
              token={token}
              user={user}
              refreshKey={(activeOrder?.order_id ?? "") + (activeOrder?.status ?? "")}
              onEdit={() => { setMobileCartOpen(false); setShowProfile(true); }}
            />
          </div>
        </div>
      )}

      {showProfile && (
        <ProfileModal
          token={token}
          user={user}
          onClose={() => setShowProfile(false)}
          onUpdated={(u) => {
            setUser(u);
            fetchCart(token);
          }}
        />
      )}
    </div>
  );
}
