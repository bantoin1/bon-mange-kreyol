export type CheckoutLine = { menuItemId: number; quantity: number };

type ValidationResult =
  | { ok: true; lines: CheckoutLine[] }
  | { ok: false; error: string };

export function validateCart(items: { id: string; quantity: number }[]): ValidationResult {
  if (!Array.isArray(items) || items.length === 0) {
    return { ok: false, error: "Your cart is empty." };
  }

  const lines: CheckoutLine[] = [];
  for (const item of items) {
    const menuItemId = Number(item?.id);
    const quantity = Number(item?.quantity);

    if (!Number.isInteger(menuItemId) || menuItemId <= 0) {
      return { ok: false, error: "One of the items in your cart is invalid." };
    }
    if (!Number.isInteger(quantity) || quantity < 1 || quantity > 20) {
      return { ok: false, error: "Each quantity must be between 1 and 20." };
    }
    lines.push({ menuItemId, quantity });
  }

  return { ok: true, lines };
}