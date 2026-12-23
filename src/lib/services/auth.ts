import crypto from "crypto";
import bcrypt from "bcryptjs";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { db } from "@/db";
import { users, tokens } from "@/db/schema";
import { getCityDefaults } from "@/lib/city-coords";

export const DietSchema = z.enum(["veg", "jain", "eggetarian", "nonveg"]);
export type Diet = z.infer<typeof DietSchema>;

export const SignupSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6),
  name: z.string().min(1).default("Twiggy User"),
  address: z.string().min(1),
  city: z.string().min(1),
  lat: z.number().optional(),
  lng: z.number().optional(),
  diet: DietSchema.default("veg"),
  allergens: z.array(z.string()).default([]),
  budget: z.number().int().positive().default(500),
});

export const LoginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
});

export const ProfileUpdateSchema = z.object({
  name: z.string().min(1).optional(),
  address: z.string().min(1).optional(),
  city: z.string().min(1).optional(),
  lat: z.number().optional(),
  lng: z.number().optional(),
  diet: DietSchema.optional(),
  allergens: z.array(z.string()).optional(),
  budget: z.number().int().positive().optional(),
});

export const EvalTokenSchema = z.object({
  diet: DietSchema.default("veg"),
  allergens: z.array(z.string()).default([]),
  city: z.string().min(1).default("Bengaluru"),
  budget: z.number().int().positive().default(500),
});

export function hashToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

export async function issueToken(userId: string): Promise<string> {
  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashToken(rawToken);
  await db.insert(tokens).values({
    userId,
    tokenHash,
  });
  return rawToken;
}

export async function authenticateBearer(authHeader: string | null) {
  if (!authHeader || !authHeader.startsWith("Bearer ")) {
    return null;
  }
  const rawToken = authHeader.slice(7).trim();
  if (!rawToken) return null;

  const tokenHash = hashToken(rawToken);
  const rows = await db
    .select({ user: users, token: tokens })
    .from(tokens)
    .innerJoin(users, eq(tokens.userId, users.id))
    .where(eq(tokens.tokenHash, tokenHash))
    .limit(1);

  if (rows.length === 0) return null;
  const { user, token } = rows[0];
  if (token.expiresAt && token.expiresAt < new Date()) {
    return null;
  }
  return user;
}

export async function signupUser(rawInput: unknown) {
  const input = SignupSchema.parse(rawInput);
  const existing = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (existing.length > 0) {
    throw new Error("EMAIL_EXISTS");
  }

  const passwordHash = await bcrypt.hash(input.password, 10);
  const defaults = getCityDefaults(input.city);
  const [user] = await db
    .insert(users)
    .values({
      email: input.email,
      passwordHash,
      name: input.name,
      address: input.address,
      city: input.city,
      lat: input.lat ?? defaults.lat,
      lng: input.lng ?? defaults.lng,
      diet: input.diet,
      allergens: input.allergens.map((a) => a.trim().toLowerCase()),
      budget: input.budget,
    })
    .returning();

  const token = await issueToken(user.id);
  return { user: sanitizeUser(user), token };
}

export async function loginUser(rawInput: unknown) {
  const input = LoginSchema.parse(rawInput);
  const [user] = await db
    .select()
    .from(users)
    .where(eq(users.email, input.email))
    .limit(1);

  if (!user || !user.passwordHash) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const valid = await bcrypt.compare(input.password, user.passwordHash);
  if (!valid) {
    throw new Error("INVALID_CREDENTIALS");
  }

  const token = await issueToken(user.id);
  return { user: sanitizeUser(user), token };
}

export async function updateProfile(userId: string, rawInput: unknown) {
  const input = ProfileUpdateSchema.parse(rawInput);
  const updates: Record<string, unknown> = {};
  if (input.name !== undefined) updates.name = input.name;
  if (input.address !== undefined) updates.address = input.address;
  if (input.city !== undefined) {
    updates.city = input.city;
    if (input.lat === undefined || input.lng === undefined) {
      const defaults = getCityDefaults(input.city);
      updates.lat = defaults.lat;
      updates.lng = defaults.lng;
    }
  }
  if (input.lat !== undefined) updates.lat = input.lat;
  if (input.lng !== undefined) updates.lng = input.lng;
  if (input.diet !== undefined) updates.diet = input.diet;
  if (input.allergens !== undefined) {
    updates.allergens = input.allergens.map((a) => a.trim().toLowerCase());
  }
  if (input.budget !== undefined) updates.budget = input.budget;

  const [updated] = await db
    .update(users)
    .set(updates)
    .where(eq(users.id, userId))
    .returning();

  return sanitizeUser(updated);
}

export async function createEvalUserAndToken(rawInput: unknown) {
  const input = EvalTokenSchema.parse(rawInput);
  const defaults = getCityDefaults(input.city);
  const [user] = await db
    .insert(users)
    .values({
      name: "Eval User",
      address: defaults.defaultAddress,
      city: input.city,
      lat: defaults.lat,
      lng: defaults.lng,
      diet: input.diet,
      allergens: input.allergens.map((a) => a.trim().toLowerCase()),
      budget: input.budget,
    })
    .returning();

  const token = await issueToken(user.id);
  return { token };
}

export function sanitizeUser(user: typeof users.$inferSelect) {
  const { passwordHash: _, ...rest } = user;
  return rest;
}
