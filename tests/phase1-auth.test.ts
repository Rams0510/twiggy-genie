import "dotenv/config";
import { describe, it, expect } from "vitest";
import { eq } from "drizzle-orm";
import { db } from "@/db";
import { restaurants, dishes, users } from "@/db/schema";
import {
  hashToken,
  createEvalUserAndToken,
  authenticateBearer,
  signupUser,
  loginUser,
  updateProfile,
} from "@/lib/services/auth";

describe("Phase 1: Schema, Seed & Auth", () => {
  it("has seeded restaurants (R001) and dishes (D0001)", async () => {
    const [r] = await db
      .select()
      .from(restaurants)
      .where(eq(restaurants.id, "R001"))
      .limit(1);
    const [d] = await db
      .select()
      .from(dishes)
      .where(eq(dishes.id, "D0001"))
      .limit(1);

    expect(r).toBeDefined();
    expect(r.id).toBe("R001");
    expect(d).toBeDefined();
    expect(d.id).toBe("D0001");
  });

  it("hashes tokens deterministically", () => {
    const raw = "test-secret-token";
    const h1 = hashToken(raw);
    const h2 = hashToken(raw);
    expect(h1).toBe(h2);
    expect(h1).not.toBe(raw);
  });

  it("creates an eval user and authenticates via bearer token", async () => {
    const { token } = await createEvalUserAndToken({
      diet: "jain",
      allergens: ["Peanuts", "Dairy"],
      city: "Mumbai",
      budget: 600,
    });
    expect(token).toBeTruthy();

    const user = await authenticateBearer(`Bearer ${token}`);
    expect(user).not.toBeNull();
    expect(user!.diet).toBe("jain");
    expect(user!.allergens).toEqual(["peanuts", "dairy"]);
    expect(user!.city).toBe("Mumbai");
    expect(user!.budget).toBe(600);
    expect(user!.address).toBeTruthy();

    // Cleanup eval user
    await db.delete(users).where(eq(users.id, user!.id));
  });

  it("rejects missing or invalid bearer tokens", async () => {
    expect(await authenticateBearer(null)).toBeNull();
    expect(await authenticateBearer("Bearer invalid-token-xyz")).toBeNull();
  });

  it("supports signup, login, and profile update", async () => {
    const email = `test-${Date.now()}@twiggy.test`;
    const { user, token } = await signupUser({
      email,
      password: "password123",
      name: "Test User",
      address: "100 Feet Road, Indiranagar",
      city: "Bengaluru",
      diet: "eggetarian",
      allergens: ["shellfish"],
      budget: 450,
    });

    expect(user.email).toBe(email);
    expect(token).toBeTruthy();

    const loggedIn = await loginUser({ email, password: "password123" });
    expect(loggedIn.user.id).toBe(user.id);
    expect(loggedIn.token).toBeTruthy();

    const updated = await updateProfile(user.id, {
      address: "Koramangala 4th Block",
      budget: 700,
    });
    expect(updated.address).toBe("Koramangala 4th Block");
    expect(updated.budget).toBe(700);

    // Cleanup
    await db.delete(users).where(eq(users.id, user.id));
  });
});
