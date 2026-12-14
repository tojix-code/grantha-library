"use client";

import { useState } from "react";
import Link from "next/link";

/**
 * Chapter list as an accordion, in the shadcn/ui Accordion style.
 * The chapter title always opens the reader in one tap; the chevron
 * expands details, which keeps long books like Science tidy.
 */

export type ChapterItem = {
  id: string;
  index: number;
  title: string;
  isPdf: boolean;
  read: boolean;
};

export default function ChapterAccordion({
  slug,
  chapters,
}: {
  slug: string;
  chapters: ChapterItem[];
}) {
  const [openId, setOpenId] = useState<string | null>(
    chapters[0]?.id ?? null
  );

  if (chapters.length === 0) {
    return <p className="muted">No chapters yet.</p>;
  }

  return (
    <div className="accordion">
      {chapters.map((c) => {
        const open = openId === c.id;
        return (
          <div key={c.id} className={`accordion-item${open ? " open" : ""}`}>
            <div className="accordion-header">
              <Link
                href={`/library/${slug}/read?chapter=${c.index}`}
                className="accordion-title"
              >
                Chapter {c.index + 1}: {c.title}
              </Link>
              {c.isPdf && <span className="chip">PDF</span>}
              {c.read && <span className="chip amber">✓ Read</span>}
              <button
                type="button"
                className="accordion-toggle"
                aria-expanded={open}
                aria-label={`${open ? "Hide" : "Show"} details for chapter ${c.index + 1}`}
                onClick={() => setOpenId(open ? null : c.id)}
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <polyline points="6 9 12 15 18 9" />
                </svg>
              </button>
            </div>
            {open && (
              <div className="accordion-panel">
                <p className="small muted" style={{ margin: "4px 0 10px" }}>
                  {c.isPdf
                    ? "This chapter opens as a PDF in the book reader."
                    : "This chapter opens in the page-flip reader."}
                  {c.read ? " You have already read it." : ""}
                </p>
                <Link
                  href={`/library/${slug}/read?chapter=${c.index}`}
                  className="btn small"
                >
                  Open chapter {c.index + 1}
                </Link>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
