"use client";

import NextLink from "next/link";
import { ShoppingCart } from "lucide-react";
import { useEffect, useState } from "react";
import { useCart } from "@/app/customer/cart/store/cart";

export default function CartLink() {
  const count = useCart((s) => s.items.reduce((sum, i) => sum + i.quantity, 0));
  const [mounted, setMounted] = useState(false);

  useEffect(() => setMounted(true), []);

  return (
    <NextLink
      href="/customer/cart"
      className="ml-auto relative flex items-center gap-2 hover:text-accent transition-colors"
    >
      <ShoppingCart className="w-5 h-5" />
      Cart
      {mounted && count > 0 && (
        <span className="absolute -top-2 -right-3 flex h-5 min-w-5 items-center justify-center rounded-full bg-accent px-1 text-xs font-semibold text-white">
          {count}
        </span>
      )}
    </NextLink>
  );
}