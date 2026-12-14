"use client";

// Left sidebar for logged-in pages, built on the shadcn Sidebar:
// logo at the top, nav items in the middle, user + log out + theme toggle
// at the bottom. collapsible="icon" shrinks it to icons on desktop
// (SidebarTrigger in the layout header toggles it); on mobile it becomes
// a Sheet opened by the same trigger.
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  BookOpen,
  ClipboardList,
  FileText,
  LayoutDashboard,
  LogOut,
  Play,
  ShieldCheck,
  Trophy,
  Users,
} from "lucide-react";
import { authClient } from "@/lib/auth-client";
import { BookMark } from "./HeaderClient";
import type { HeaderMe } from "./HeaderClient";
import ThemeToggle from "./ThemeToggle";
import { coverPhotoFor, COVER_CLASS } from "./BookCard";
import {
  Sidebar as ShadcnSidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarHeader,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from "@/components/ui/sidebar";

type NavItem = { href: string; label: string; icon: React.ReactNode };

export type SidebarExtras = {
  continueReading: {
    slug: string;
    title: string;
    cover: string;
    glyph: string;
    classLabel: string;
    readChapters: number;
    totalChapters: number;
    pct: number;
  } | null;
  newestBook: {
    slug: string;
    title: string;
    classLabel: string;
    cover: string;
    glyph: string;
  } | null;
  pending: {
    count: number;
    latestTitle: string | null;
    latestBy: string | null;
  } | null;
};

export default function Sidebar({
  me,
  extras,
}: {
  me: Exclude<HeaderMe, null>;
  extras?: SidebarExtras | null;
}) {
  const pathname = usePathname();

  async function logout() {
    await authClient.signOut();
    window.location.href = "/login";
  }

  const navItems: NavItem[] = [
    { href: "/dashboard", label: "Dashboard", icon: <LayoutDashboard /> },
    { href: "/library", label: "Library", icon: <BookOpen /> },
    { href: "/videos", label: "Videos", icon: <Play /> },
    { href: "/notes", label: "Study Notes", icon: <FileText /> },
    { href: "/exam-prep", label: "Exam Prep", icon: <ClipboardList /> },
    { href: "/results", label: "My Results", icon: <Trophy /> },
  ];
  if (me.role === "TEACHER") {
    navItems.push({ href: "/teacher", label: "Teacher", icon: <Users /> });
  }
  if (me.role === "ADMIN") {
    navItems.push({ href: "/admin", label: "Admin", icon: <ShieldCheck /> });
  }

  const isActive = (href: string) =>
    pathname === href || pathname.startsWith(href + "/");

  return (
    <ShadcnSidebar collapsible="icon">
      <SidebarHeader>
        <Link
          href="/"
          className="flex items-center gap-2 px-2 py-1 text-base font-semibold"
        >
          <BookMark />
          <span className="group-data-[collapsible=icon]:hidden">
            Grantha<span> Library</span>
          </span>
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupContent>
            <SidebarMenu>
              {navItems.map((item) => (
                <SidebarMenuItem key={item.href}>
                  <SidebarMenuButton
                    asChild
                    isActive={isActive(item.href)}
                    tooltip={item.label}
                  >
                    <Link href={item.href}>
                      {item.icon}
                      <span>{item.label}</span>
                      {extras?.pending &&
                        ((item.href === "/admin" && me.role === "ADMIN") ||
                          (item.href === "/teacher" && me.role === "TEACHER")) && (
                          <span className="sidebar-nav-badge">
                            {extras.pending.count}
                          </span>
                        )}
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {extras && (extras.pending || extras.continueReading || extras.newestBook) && (
          <div className="sidebar-extras group-data-[collapsible=icon]:hidden">
            {extras.pending && (
              <Link
                href={me.role === "ADMIN" ? "/admin" : "/teacher"}
                className="sidebar-pending"
              >
                <span className="sidebar-pending-bell" aria-hidden="true">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
                    <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
                  </svg>
                  <span className="sidebar-pending-count">
                    {extras.pending.count}
                  </span>
                </span>
                <span className="sidebar-feature-text">
                  <span className="sidebar-extra-label">
                    {me.role === "ADMIN"
                      ? "Pending approvals"
                      : "Awaiting approval"}
                  </span>
                  <span className="sidebar-extra-title">
                    {extras.pending.count}{" "}
                    {extras.pending.count === 1 ? "item" : "items"} waiting
                  </span>
                  <span className="sidebar-extra-meta">
                    {extras.pending.latestTitle
                      ? `Latest: ${extras.pending.latestTitle}${
                          extras.pending.latestBy
                            ? ` by ${extras.pending.latestBy}`
                            : ""
                        } · `
                      : ""}
                    {me.role === "ADMIN" ? "Review now →" : "View →"}
                  </span>
                </span>
              </Link>
            )}
            {(() => {
              const book = extras.continueReading ?? extras.newestBook!;
              const continuing = Boolean(extras.continueReading);
              const photo = coverPhotoFor(book.slug, book.cover);
              return (
                <Link
                  href={
                    continuing
                      ? `/library/${book.slug}/read`
                      : `/library/${book.slug}`
                  }
                  className="sidebar-feature"
                >
                  {photo ? (
                    <span className="book-cover book-cover-photo sidebar-feature-cover">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img className="cover-photo" src={photo} alt="" />
                    </span>
                  ) : (
                    <span
                      className={`book-cover sidebar-feature-cover ${COVER_CLASS[book.cover] ?? "cover-teal"}`}
                    >
                      <span className="cover-glyph" aria-hidden="true">
                        {book.glyph}
                      </span>
                    </span>
                  )}
                  <span className="sidebar-feature-text">
                    <span className="sidebar-extra-label">
                      {continuing ? "Continue reading" : "New in the library"}
                    </span>
                    <span className="sidebar-extra-title">{book.title}</span>
                    {extras.continueReading ? (
                      <>
                        <span className="progress-bar sidebar-extra-progress">
                          <span
                            style={{ width: `${extras.continueReading.pct}%` }}
                          />
                        </span>
                        <span className="sidebar-extra-meta">
                          {extras.continueReading.readChapters} of{" "}
                          {extras.continueReading.totalChapters} chapters ·{" "}
                          {extras.continueReading.pct}% · Resume →
                        </span>
                      </>
                    ) : (
                      <span className="sidebar-extra-meta">
                        {book.classLabel} · Open book →
                      </span>
                    )}
                  </span>
                </Link>
              );
            })()}

          </div>
        )}
      </SidebarContent>
      <SidebarFooter>
        <Link href="/profile" className="sidebar-user" title="Edit profile">
          {me.image ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={me.image} alt="" className="avatar-img" aria-hidden="true" />
          ) : (
            <span className="avatar" aria-hidden="true">
              {me.name.trim().charAt(0).toUpperCase()}
            </span>
          )}
          <span className="user-meta group-data-[collapsible=icon]:hidden">
            <span className="user-name">{me.name}</span>
            <br />
            <span className="user-points">{me.points} pts</span>
          </span>
        </Link>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton onClick={logout} tooltip="Log Out">
              <LogOut />
              <span>Log Out</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
        </SidebarMenu>
        <div className="sidebar-theme group-data-[collapsible=icon]:hidden">
          <ThemeToggle />
        </div>
        <div className="sidebar-copy group-data-[collapsible=icon]:hidden">
          © 2026 Grantha Library
        </div>
      </SidebarFooter>
    </ShadcnSidebar>
  );
}
