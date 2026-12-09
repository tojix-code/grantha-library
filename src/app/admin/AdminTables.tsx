"use client";

// Client-side tables for the admin dashboard. Column definitions carry
// render functions, so they must live in a client component; the server
// page passes plain row objects down.
import Link from "next/link";
import { DataTable, createDataTableColumnHelper } from "@/components/ui/data-table";
import { ApproveButtons, RoleSelect } from "./AdminActions";

export type PendingRow = {
  id: string;
  title: string;
  meta: string;
  /** Link the title to, when the item has its own page (books). */
  href?: string;
};

const pendingHelper = createDataTableColumnHelper<PendingRow>();

const pendingColumns = (type: string) => [
  pendingHelper.accessor("title", {
    header: "Title",
    cell: (info) => {
      const row = info.row.original;
      return (
        <div>
          <div>
            {row.href ? (
              <Link href={row.href}>{info.getValue()}</Link>
            ) : (
              info.getValue()
            )}
          </div>
          <div className="small text-muted-foreground">{row.meta}</div>
        </div>
      );
    },
  }),
  pendingHelper.display({
    id: "actions",
    header: "Actions",
    cell: (info) => (
      <ApproveButtons type={type} id={info.row.original.id} />
    ),
  }),
];

export function PendingTable({
  type,
  rows,
}: {
  type: string;
  rows: PendingRow[];
}) {
  return (
    <DataTable
      columns={pendingColumns(type)}
      data={rows}
      filterColumn="title"
      filterPlaceholder="Filter by title…"
    />
  );
}

export type AdminUserRow = {
  id: string;
  name: string;
  email: string;
  role: string;
  classLabel: string;
  points: number;
  joined: string;
};

const userHelper = createDataTableColumnHelper<AdminUserRow>();

const userColumns = (currentUserId: string) => [
  userHelper.accessor("name", { header: "Name" }),
  userHelper.accessor("email", { header: "Email" }),
  userHelper.accessor("role", {
    header: "Role",
    cell: (info) => (
      <RoleSelect
        userId={info.row.original.id}
        currentRole={info.getValue()}
        disabled={info.row.original.id === currentUserId}
      />
    ),
  }),
  userHelper.accessor("classLabel", { header: "Class" }),
  userHelper.accessor("points", { header: "Points" }),
  userHelper.accessor("joined", { header: "Joined" }),
];

export function UsersTable({
  users,
  currentUserId,
}: {
  users: AdminUserRow[];
  currentUserId: string;
}) {
  return (
    <DataTable
      columns={userColumns(currentUserId)}
      data={users}
      filterColumn="name"
      filterPlaceholder="Filter by name…"
    />
  );
}
