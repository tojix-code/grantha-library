import type { ReactNode } from "react";

/**
 * A template re-renders on every navigation (unlike the layout), so
 * wrapping pages here gives a light fade-and-rise transition between
 * routes. Opacity-led, so fixed elements like the reader's full
 * screen overlay are not disturbed.
 */
export default function Template({ children }: { children: ReactNode }) {
  return <div className="page-transition">{children}</div>;
}
