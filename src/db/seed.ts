import "dotenv/config";
import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { db } from "./index";
import { restaurants, dishes, users } from "./schema";

interface RawRestaurant {
  id: string;
  name: string;
  city: string;
  cuisine: string;
  description: string;
  lat: number;
  lng: number;
  rating: number;
  open_hours: string;
  is_open: boolean;
  price_band: number;
}

interface RawDish {
  id: string;
  restaurant_id: string;
  name: string;
  veg_type: string;
  jain_friendly: boolean;
  spice_level: number;
  allergens: string[];
  price: number;
  prep_minutes: number;
  rating: number;
}

async function main() {
  const dataDir = path.join(process.cwd(), "data");
  const rawRestaurants: RawRestaurant[] = JSON.parse(
    fs.readFileSync(path.join(dataDir, "restaurants.json"), "utf-8")
  );
  const rawDishes: RawDish[] = JSON.parse(
    fs.readFileSync(path.join(dataDir, "dishes.json"), "utf-8")
  );

  console.log(`Seeding ${rawRestaurants.length} restaurants...`);
  for (let i = 0; i < rawRestaurants.length; i += 50) {
    const batch = rawRestaurants.slice(i, i + 50).map((r) => ({
      id: r.id,
      name: r.name,
      city: r.city,
      cuisine: r.cuisine,
      description: r.description,
      lat: r.lat,
      lng: r.lng,
      rating: r.rating,
      openHours: r.open_hours,
      isOpen: r.is_open,
      priceBand: r.price_band,
    }));
    await db
      .insert(restaurants)
      .values(batch)
      .onConflictDoNothing({ target: restaurants.id });
  }

  console.log(`Seeding ${rawDishes.length} dishes...`);
  for (let i = 0; i < rawDishes.length; i += 200) {
    const batch = rawDishes.slice(i, i + 200).map((d) => ({
      id: d.id,
      restaurantId: d.restaurant_id,
      name: d.name,
      vegType: d.veg_type,
      jainFriendly: d.jain_friendly,
      spiceLevel: d.spice_level,
      allergens: d.allergens ?? [],
      price: d.price,
      prepMinutes: d.prep_minutes,
      rating: d.rating,
    }));
    await db
      .insert(dishes)
      .values(batch)
      .onConflictDoNothing({ target: dishes.id });
  }

  // Seed demo users
  const demoPasswordHash = await bcrypt.hash("twiggy123", 10);
  await db
    .insert(users)
    .values([
      {
        email: "veg@twiggy.demo",
        passwordHash: demoPasswordHash,
        name: "Asha (Veg)",
        address: "12 MG Road, Indiranagar, Bengaluru",
        city: "Bengaluru",
        lat: 12.9716,
        lng: 77.5946,
        diet: "veg",
        allergens: ["peanuts"],
        budget: 500,
      },
      {
        email: "nonveg@twiggy.demo",
        passwordHash: demoPasswordHash,
        name: "Rohan (Non-Veg)",
        address: "45 Linking Road, Bandra West, Mumbai",
        city: "Mumbai",
        lat: 19.076,
        lng: 72.8777,
        diet: "nonveg",
        allergens: [],
        budget: 800,
      },
    ])
    .onConflictDoNothing({ target: users.email });

  console.log("Seed complete.");
}

main().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
