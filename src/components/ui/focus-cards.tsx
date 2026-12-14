"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";

export const Card = React.memo(
  ({
    card,
    index,
    hovered,
    setHovered,
  }: {
    card: Card;
    index: number;
    hovered: number | null;
    setHovered: React.Dispatch<React.SetStateAction<number | null>>;
  }) => {
    const inner = (
      <>
        <Image
          src={card.src}
          alt={card.title}
          width={600}
          height={900}
          className="object-cover absolute inset-0 h-full w-full"
        />
        {/* Title is always visible: on touch devices there is no hover,
            so a hover-only title left the books nameless. A dark gradient
            keeps the text readable over any photo. */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent px-4 pb-4 pt-10">
          <div className="text-lg md:text-xl font-medium text-white">
            {card.title}
          </div>
        </div>
      </>
    );
    const className = cn(
      "rounded-lg relative bg-gray-100 dark:bg-neutral-900 overflow-hidden h-60 md:h-96 w-full transition-all duration-300 ease-out",
      hovered !== null && hovered !== index && "blur-sm scale-[0.98]"
    );
    const handlers = {
      onMouseEnter: () => setHovered(index),
      onMouseLeave: () => setHovered(null),
    };
    // Cards with an href are links (e.g. a book shelf linking to each book);
    // cards without one stay plain divs, as before.
    return card.href ? (
      <Link href={card.href} className={className} {...handlers}>
        {inner}
      </Link>
    ) : (
      <div className={className} {...handlers}>
        {inner}
      </div>
    );
  }
);

Card.displayName = "Card";

type Card = {
  title: string;
  src: string;
  /** Optional link: the whole card becomes a link when present. */
  href?: string;
};

export function FocusCards({ cards }: { cards: Card[] }) {
  const [hovered, setHovered] = useState<number | null>(null);

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 w-full">
      {cards.map((card, index) => (
        <Card
          key={card.title}
          card={card}
          index={index}
          hovered={hovered}
          setHovered={setHovered}
        />
      ))}
    </div>
  );
}
