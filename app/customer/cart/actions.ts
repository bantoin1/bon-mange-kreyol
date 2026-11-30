"use server";

import { validateCart } from "@/lib/validation";
import { createOrder, OrderError } from "@/lib/repositories/orders";

export type PlaceOrderResult =
  | { ok: true; orderId: number }
  | { ok: false; error: string };

export async function placeOrder(
  items: { id: string; quantity: number }[]
): Promise<PlaceOrderResult> {
  const result = validateCart(items);
  if (!result.ok) return result;

  try {
    const orderId = await createOrder(result.lines);
    return { ok: true, orderId };
  } catch (err) {
    if (err instanceof OrderError) return { ok: false, error: err.message };
    console.error("Checkout failed:", err);
    return { ok: false, error: "Could not place your order. Please try again." };
  }
}