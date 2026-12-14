"use client";

import { useRef, type ReactNode } from "react";

/**
 * Swipeable book carousel for the home page, in the shadcn Carousel
 * style: cards snap one at a time on phones, with arrow buttons;
 * on wider screens it settles into a normal grid.
 */
export default function BookCarousel({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);

  function scrollByCard(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    const card = track.querySelector<HTMLElement>(":scope > *");
    const step = card ? card.offsetWidth + 16 : track.clientWidth;
    track.scrollBy({ left: direction * step, behavior: "smooth" });
  }

  return (
    <div className="book-carousel">
      <div className="book-carousel-track" ref={trackRef}>
        {children}
      </div>
      <div className="book-carousel-nav">
        <button
          type="button"
          className="carousel-btn"
          aria-label="Previous books"
          onClick={() => scrollByCard(-1)}
        >
          ←
        </button>
        <button
          type="button"
          className="carousel-btn"
          aria-label="Next books"
          onClick={() => scrollByCard(1)}
        >
          →
        </button>
      </div>
    </div>
  );
}
