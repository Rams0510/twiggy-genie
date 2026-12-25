import { desc, eq } from "drizzle-orm";
import { db } from "@/db";
import { restaurants } from "@/db/schema";
import { HomeClient } from "@/components/HomeClient";

export const dynamic = "force-dynamic";

export default async function Home() {
  const topRestaurants = await db
    .select({
      id: restaurants.id,
      name: restaurants.name,
      city: restaurants.city,
      cuisine: restaurants.cuisine,
      rating: restaurants.rating,
      priceBand: restaurants.priceBand,
    })
    .from(restaurants)
    .where(eq(restaurants.isOpen, true))
    .orderBy(desc(restaurants.rating))
    .limit(6);

  return <HomeClient topRestaurants={topRestaurants} />;
}
