"use client";

import { useEffect, useState } from "react";

/**
 * Small toast notifications in the Sonner style: a card slides in at
 * the bottom right, confirms the action, and leaves on its own.
 * Call toast("Bookmarked") from any client component; <Toaster />
 * is mounted once in the root layout.
 */

type ToastItem = { id: number; message: string };

const EVENT = "grantha-toast";
let nextId = 1;

export function toast(message: string) {
  if (typeof window === "undefined") return;
  window.dispatchEvent(
    new CustomEvent(EVENT, { detail: { id: nextId++, message } })
  );
}

export default function Toaster() {
  const [items, setItems] = useState<ToastItem[]>([]);

  useEffect(() => {
    function onToast(e: Event) {
      const item = (e as CustomEvent<ToastItem>).detail;
      setItems((prev) => [...prev.slice(-2), item]);
      window.setTimeout(() => {
        setItems((prev) => prev.filter((t) => t.id !== item.id));
      }, 3500);
    }
    window.addEventListener(EVENT, onToast);
    return () => window.removeEventListener(EVENT, onToast);
  }, []);

  if (items.length === 0) return null;

  return (
    <div className="toaster" role="status" aria-live="polite">
      {items.map((t) => (
        <div key={t.id} className="toast">
          <span className="toast-check" aria-hidden="true">
            ✓
          </span>
          {t.message}
        </div>
      ))}
    </div>
  );
}
