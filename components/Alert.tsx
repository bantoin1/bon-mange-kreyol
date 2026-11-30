"use client";

import { useEffect } from "react";

export default function Alert({ message }: { message: string }) {
  useEffect(() => {
    alert(message);
  }, [message]);

  return null;
}