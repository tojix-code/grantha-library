"use client";

// Client-side tables for the teacher dashboard. Column definitions carry
// render functions, so they must live in a client component; the server
// page passes plain row objects down.
import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import { DataTable, createDataTableColumnHelper } from "@/components/ui/data-table";

export type TeacherRow = {
  id: string;
  title: string;
  status: string;
  detail: string;
  /** Link the title to, when the item has its own page. */
  href?: string;
};

function statusVariant(status: string): "default" | "secondary" | "destructive" {
  if (status === "APPROVED") return "default";
  if (status === "PENDING") return "secondary";
  return "destructive";
}

const helper = createDataTableColumnHelper<TeacherRow>();

const columns = [
  helper.accessor("title", {
    header: "Title",
    cell: (info) => {
      const row = info.row.original;
      return row.href ? (
        <Link href={row.href}>{info.getValue()}</Link>
      ) : (
        info.getValue()
      );
    },
  }),
  helper.accessor("status", {
    header: "Status",
    cell: (info) => (
      <Badge variant={statusVariant(info.getValue())}>{info.getValue()}</Badge>
    ),
  }),
  helper.accessor("detail", { header: "Details" }),
];

export function TeacherContentTable({
  rows,
  filterPlaceholder,
}: {
  rows: TeacherRow[];
  filterPlaceholder?: string;
}) {
  return (
    <DataTable
      columns={columns}
      data={rows}
      filterColumn="title"
      filterPlaceholder={filterPlaceholder ?? "Filter by title…"}
    />
  );
}
