"use client";

import { useState, type ReactNode } from "react";

/**
 * Tabs for the book detail page, in the shadcn/ui Tabs style:
 * Chapters and My Notes in one card instead of two stacked cards.
 */
export default function BookTabs({
  chapters,
  notes,
}: {
  chapters: ReactNode;
  notes: ReactNode | null;
}) {
  const [tab, setTab] = useState<"chapters" | "notes">("chapters");

  if (!notes) {
    return (
      <div className="card">
        <h2>Chapters</h2>
        {chapters}
      </div>
    );
  }

  return (
    <div className="card">
      <div className="tabs-list" role="tablist" aria-label="Book sections">
        <button
          type="button"
          role="tab"
          aria-selected={tab === "chapters"}
          className={`tabs-trigger${tab === "chapters" ? " active" : ""}`}
          onClick={() => setTab("chapters")}
        >
          Chapters
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === "notes"}
          className={`tabs-trigger${tab === "notes" ? " active" : ""}`}
          onClick={() => setTab("notes")}
        >
          My Notes
        </button>
      </div>
      {tab === "chapters" ? chapters : notes}
    </div>
  );
}
