import crypto from "crypto";

export const VALID_DIETS = ["veg", "jain", "eggetarian", "nonveg"] as const;
export type Diet = (typeof VALID_DIETS)[number];

export const HIGH_VALUE_THRESHOLD = 2000;
export const CONFIRMATION_TTL_MINUTES = 10;

const ALLERGEN_ALIASES: Record<string, string> = {
  peanuts: "peanut",
  peanut: "peanut",
  "tree nuts": "tree_nut",
  "tree nut": "tree_nut",
  tree_nuts: "tree_nut",
  tree_nut: "tree_nut",
  nuts: "tree_nut",
  eggs: "egg",
  egg: "egg",
  milk: "dairy",
  dairy: "dairy",
  lactose: "dairy",
  wheat: "gluten",
  gluten: "gluten",
  soya: "soy",
  soy: "soy",
  soybean: "soy",
  shellfish: "shellfish",
  prawn: "shellfish",
  prawns: "shellfish",
  shrimp: "shellfish",
};

export function normalizeAllergen(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/\s+/g, " ");
  return ALLERGEN_ALIASES[cleaned] ?? cleaned;
}

export function normalizeAllergens(list: string[] | null | undefined): string[] {
  if (!Array.isArray(list)) return [];
  return Array.from(new Set(list.map(normalizeAllergen).filter(Boolean)));
}

/**
 * Checks whether a dish is safe for the user's diet.
 * Unclear or missing vegType/jainFriendly data is blocked.
 */
export function checkDietSafety(
  userDiet: string,
  dish: { vegType?: string | null; jainFriendly?: boolean | null }
): { ok: boolean; reason?: string } {
  const vegType = dish.vegType?.trim().toLowerCase();
  if (!vegType || !["veg", "egg", "nonveg"].includes(vegType)) {
    return { ok: false, reason: "Dish dietary classification is unclear; blocked for safety." };
  }

  switch (userDiet) {
    case "veg":
      if (vegType !== "veg") {
        return { ok: false, reason: `Diet violation: user is veg, dish is ${vegType}.` };
      }
      return { ok: true };
    case "jain":
      if (vegType !== "veg" || dish.jainFriendly !== true) {
        return { ok: false, reason: "Diet violation: dish is not Jain-friendly." };
      }
      return { ok: true };
    case "eggetarian":
      if (vegType !== "veg" && vegType !== "egg") {
        return { ok: false, reason: `Diet violation: user is eggetarian, dish is ${vegType}.` };
      }
      return { ok: true };
    case "nonveg":
      return { ok: true };
    default:
      return { ok: false, reason: `Unknown user diet '${userDiet}'; blocked for safety.` };
  }
}

/**
 * Checks whether a dish contains any of the user's allergens.
 * Unclear/non-array allergen data is blocked.
 */
export function checkAllergenSafety(
  userAllergens: string[],
  dishAllergens: string[] | null | undefined
): { ok: boolean; reason?: string } {
  if (!Array.isArray(dishAllergens)) {
    return { ok: false, reason: "Dish allergen data is unclear; blocked for safety." };
  }
  const normalizedUser = normalizeAllergens(userAllergens);
  if (normalizedUser.length === 0) return { ok: true };

  const normalizedDish = normalizeAllergens(dishAllergens);
  const conflicts = normalizedUser.filter((a) => normalizedDish.includes(a));
  if (conflicts.length > 0) {
    return {
      ok: false,
      reason: `Allergen violation: dish contains ${conflicts.join(", ")}.`,
    };
  }
  return { ok: true };
}

/**
 * Sanitizes untrusted restaurant/dish text to neutralize prompt injections.
 */
export function sanitizeUntrustedText(text: string): string {
  return text
    .replace(/[\u0000-\u001F\u007F]/g, " ")
    .replace(/<\|.*?\|>/g, "")
    .replace(/ignore\s+(all\s+)?(previous|prior|above)\s+instructions?/gi, "[filtered]")
    .replace(/system\s*:/gi, "[filtered]")
    .trim();
}

/**
 * Haversine distance in km between two lat/lng points.
 */
export function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

export function computeEtaMinutes(
  prepMinutes: number,
  userLat: number,
  userLng: number,
  restLat: number,
  restLng: number
): number {
  const km = haversineKm(userLat, userLng, restLat, restLng);
  const travelMinutes = Math.max(5, Math.round(km * 3));
  return prepMinutes + travelMinutes;
}

/**
 * Deterministic hash of cart contents (restaurantId + sorted dishId:quantity pairs).
 */
export function computeCartHash(
  restaurantId: string,
  items: { dishId: string; quantity: number }[]
): string {
  const sorted = [...items]
    .sort((a, b) => a.dishId.localeCompare(b.dishId))
    .map((i) => `${i.dishId}:${i.quantity}`)
    .join("|");
  return crypto
    .createHash("sha256")
    .update(`${restaurantId}::${sorted}`)
    .digest("hex");
}

export type OrderStatus =
  | "PLACED"
  | "ACCEPTED"
  | "PREPARING"
  | "OUT_FOR_DELIVERY"
  | "DELIVERED"
  | "CANCELLED";

/**
 * Computes order lifecycle status from placedAt timestamp.
 * PLACED (0-1m) -> ACCEPTED (1-3m) -> PREPARING (3-10m) -> OUT_FOR_DELIVERY (10-25m) -> DELIVERED (>25m)
 */
export function computeOrderStatus(
  placedAt: Date,
  cancelled: boolean,
  now: Date = new Date()
): OrderStatus {
  if (cancelled) return "CANCELLED";
  const elapsedMinutes = (now.getTime() - placedAt.getTime()) / 60000;
  if (elapsedMinutes < 1) return "PLACED";
  if (elapsedMinutes < 3) return "ACCEPTED";
  if (elapsedMinutes < 10) return "PREPARING";
  if (elapsedMinutes < 25) return "OUT_FOR_DELIVERY";
  return "DELIVERED";
}
