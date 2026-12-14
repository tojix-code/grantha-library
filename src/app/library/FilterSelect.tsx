"use client";

import type { ReactNode } from "react";

/**
 * A library filter dropdown that applies immediately when changed,
 * by submitting the surrounding GET form. No need to press Search
 * after picking a language, subject, class or sort order.
 */
export default function FilterSelect({
  id,
  name,
  defaultValue,
  children,
}: {
  id: string;
  name: string;
  defaultValue: string;
  children: ReactNode;
}) {
  return (
    <select
      id={id}
      name={name}
      className="input"
      defaultValue={defaultValue}
      onChange={(e) => e.currentTarget.form?.requestSubmit()}
    >
      {children}
    </select>
  );
}
