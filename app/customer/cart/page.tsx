"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useCart } from "@/app/customer/cart/store/cart";
import { placeOrder } from "./actions";

export default function CartPage() {
  const items = useCart((s) => s.items);
  const updateQuantity = useCart((s) => s.updateQuantity);
  const removeItem = useCart((s) => s.removeItem);
  const clear = useCart((s) => s.clear);

  const [mounted, setMounted] = useState(false);
  const [placing, setPlacing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [placedOrderId, setPlacedOrderId] = useState<number | null>(null);

  useEffect(() => setMounted(true), []);

  useEffect(() => {
    if (items.length > 0 && placedOrderId !== null) {
      setPlacedOrderId(null);
    }
  }, [items.length, placedOrderId]);

  async function handleCheckout() {
    setPlacing(true);
    setError(null);
    try {
      const result = await placeOrder(
        items.map((i) => ({ id: i.id, quantity: i.quantity }))
      );
      if (!result.ok) {
        setError(result.error);
        return;
      }
      clear();
      setPlacedOrderId(result.orderId);
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setPlacing(false);
    }
  }

  if (!mounted) return <main className="p-8">Loading...</main>;

  // Success screen after checkout
  if (placedOrderId !== null && items.length === 0) {
    return (
      <main className="p-8">
        <h1 className="text-2xl font-bold">Order placed!</h1>
        <p className="mt-2">Your order number is #{placedOrderId}.</p>
        <Link href="/customer/restaurants" className="mt-4 inline-block text-blue-600 hover:underline">
          Order something else →
        </Link>
      </main>
    );
  }

  const total = items.reduce((sum, i) => sum + i.price * i.quantity, 0);

  if (items.length === 0) {
    return (
      <main className="p-8">
        <h1 className="text-2xl font-bold">Your cart</h1>
        <p className="mt-4 text-gray-600 dark:text-gray-400">Your cart is empty.</p>
        <Link href="/customer/restaurants" className="mt-4 inline-block text-blue-600 hover:underline">
          Browse restaurants
        </Link>
      </main>
    );
  }

  return (
    <main className="p-8 max-w-3xl">
      <h1 className="text-2xl font-bold">Your cart</h1>

      <ul className="mt-6 divide-y divide-gray-200 dark:divide-gray-700 bg-white dark:bg-gray-800 rounded-lg shadow-md">
        {items.map((item) => (
          <li key={item.id} className="flex items-center justify-between p-4">
            <div>
              <p className="font-semibold">{item.name}</p>
              <p className="text-sm text-gray-600 dark:text-gray-400">
                ${item.price.toFixed(2)} each
              </p>
            </div>

            <div className="flex items-center gap-3">
              <button
                onClick={() => updateQuantity(item.id, item.quantity - 1)}
                className="h-8 w-8 rounded border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                aria-label={`Decrease ${item.name}`}
              >
                −
              </button>
              <span className="w-6 text-center">{item.quantity}</span>
              <button
                onClick={() => updateQuantity(item.id, item.quantity + 1)}
                className="h-8 w-8 rounded border border-gray-300 dark:border-gray-600 hover:bg-gray-100 dark:hover:bg-gray-700"
                aria-label={`Increase ${item.name}`}
              >
                +
              </button>

              <p className="w-20 text-right font-medium">
                ${(item.price * item.quantity).toFixed(2)}
              </p>

              <button
                onClick={() => removeItem(item.id)}
                className="ml-2 text-sm text-red-600 hover:underline"
              >
                Remove
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex items-center justify-between">
        <button onClick={clear} className="text-sm text-gray-600 dark:text-gray-400 hover:underline">
          Clear cart
        </button>
        <p className="text-xl font-bold">Total: ${total.toFixed(2)}</p>
      </div>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 dark:bg-red-900/30 p-3 text-sm text-red-700 dark:text-red-300">
          {error}
        </p>
      )}

      <button
        onClick={handleCheckout}
        disabled={placing}
        className="mt-6 w-full bg-blue-600 hover:bg-blue-700 disabled:opacity-60 text-white py-3 rounded-lg font-semibold"
      >
        {placing ? "Placing order..." : "Checkout"}
      </button>
    </main>
  );
}