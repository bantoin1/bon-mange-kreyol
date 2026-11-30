"use client";

import { useState } from "react";
import { useCart } from "@/app/customer/cart/store/cart";

type Props = {
  item: { id: string; name: string; price: number; restaurantId: string };
};

export default function AddToCartButton({ item }: Props) {
  const addItem = useCart((s) => s.addItem);
  const [added, setAdded] = useState(false);

  function handleClick() {
    addItem(item);
    setAdded(true);
    setTimeout(() => setAdded(false), 1000); 
  }

  return (
    <button
      onClick={handleClick}
      className="mt-3 bg-blue-600 hover:bg-blue-700 text-white w-full py-2 rounded-lg transition-colors"
    >
      {added ? "Added ✓" : "Add to cart"}
    </button>
  );
}