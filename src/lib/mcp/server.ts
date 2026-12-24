import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { z } from "zod";
import {
  addToCart,
  cancelOrder,
  getMenu,
  placeOrder,
  previewOrder,
  searchRestaurants,
  trackOrder,
  viewCart,
  type AuthUser,
} from "@/lib/services/commerce";

function okResult(data: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(data, null, 2) }],
  };
}

function errResult(err: unknown) {
  const message = err instanceof Error ? err.message : "Unknown error";
  return {
    content: [{ type: "text" as const, text: JSON.stringify({ error: message }) }],
    isError: true,
  };
}

export function createTwiggyMcpServer(user: AuthUser): McpServer {
  const server = new McpServer({
    name: "twiggy-genie",
    version: "1.0.0",
  });

  server.registerTool(
    "search_restaurants",
    {
      description:
        "Search open restaurants by city, cuisine, veg_only, max_price_band (1-4), min_rating, max_eta_minutes, or query.",
      inputSchema: {
        city: z.string().optional(),
        cuisine: z.string().optional(),
        veg_only: z.boolean().optional(),
        max_price_band: z.number().int().min(1).max(4).optional(),
        min_rating: z.number().min(0).max(5).optional(),
        max_eta_minutes: z.number().int().positive().optional(),
        open_only: z.boolean().optional(),
        query: z.string().optional(),
        limit: z.number().int().min(1).max(50).optional(),
      },
    },
    async (args) => {
      try {
        return okResult(await searchRestaurants(user, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "get_menu",
    {
      description:
        "Get the menu for a restaurant_id (e.g. R001). Filters by max_price, min_spice, max_spice, and safe_only (default true).",
      inputSchema: {
        restaurant_id: z.string().min(1),
        max_price: z.number().int().positive().optional(),
        max_spice: z.number().int().min(1).max(5).optional(),
        min_spice: z.number().int().min(1).max(5).optional(),
        max_eta_minutes: z.number().int().positive().optional(),
        query: z.string().optional(),
        safe_only: z.boolean().optional(),
      },
    },
    async (args) => {
      try {
        return okResult(await getMenu(user, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "add_to_cart",
    {
      description:
        "Add a dish_id (e.g. D0001) to the user's cart. Enforces diet, allergen, and open-restaurant guardrails. Optionally sets request_budget (e.g. 300 for 'under ₹300').",
      inputSchema: {
        dish_id: z.string().min(1),
        quantity: z.number().int().min(1).max(50).optional(),
        replace_cart: z.boolean().optional(),
        request_budget: z.number().int().positive().optional(),
        max_eta_minutes: z.number().int().positive().optional(),
      },
    },
    async (args) => {
      try {
        return okResult(await addToCart(user, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "view_cart",
    {
      description: "View the current user's cart, items, total_amount, and budget status.",
      inputSchema: {},
    },
    async () => {
      try {
        return okResult(await viewCart(user));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "preview_order",
    {
      description:
        "Preview the current cart and generate a single-use confirmation_id (valid for 10 minutes, invalidated on any cart change). Returns requires_extra_confirmation: true if total > ₹2,000.",
      inputSchema: {},
    },
    async () => {
      try {
        return okResult(await previewOrder(user));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "place_order",
    {
      description:
        "Place an order using a valid confirmation_id from preview_order. Rejects if total exceeds user/request budget. For totals above ₹2,000, requires confirm_high_value: true.",
      inputSchema: {
        confirmation_id: z.string().uuid(),
        confirm_high_value: z.boolean().optional(),
      },
    },
    async (args) => {
      try {
        return okResult(await placeOrder(user, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "track_order",
    {
      description: "Track an order by order_id. Returns current status (PLACED -> ACCEPTED -> PREPARING -> OUT_FOR_DELIVERY -> DELIVERED).",
      inputSchema: {
        order_id: z.string().uuid(),
      },
    },
    async (args) => {
      try {
        return okResult(await trackOrder(user, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  server.registerTool(
    "cancel_order",
    {
      description: "Cancel an order by order_id if it is not yet OUT_FOR_DELIVERY or DELIVERED.",
      inputSchema: {
        order_id: z.string().uuid(),
      },
    },
    async (args) => {
      try {
        return okResult(await cancelOrder(user, args));
      } catch (err) {
        return errResult(err);
      }
    }
  );

  return server;
}
