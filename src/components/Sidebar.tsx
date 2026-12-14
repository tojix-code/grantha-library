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
    readChapters: number;
    totalChapters: number;
    pct: number;
  } | null;
  newestBook: { slug: string; title: string; classLabel: string } | null;
  booksStarted: number;
  quizzesDone: number;
  savedCount: number;
  topReaders: { id: string; name: string; points: number }[];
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
                    </Link>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        {extras && (
          <div className="sidebar-extras group-data-[collapsible=icon]:hidden">
            {extras.continueReading ? (
              <Link
                href={`/library/${extras.continueReading.slug}/read`}
                className="sidebar-extra-card"
              >
                <span className="sidebar-extra-label">Continue reading</span>
                <span className="sidebar-extra-title">
                  {extras.continueReading.title}
                </span>
                <span className="progress-bar sidebar-extra-progress">
                  <span style={{ width: `${extras.continueReading.pct}%` }} />
                </span>
                <span className="sidebar-extra-meta">
                  {extras.continueReading.readChapters} of{" "}
                  {extras.continueReading.totalChapters} chapters ·{" "}
                  {extras.continueReading.pct}% · Resume →
                </span>
              </Link>
            ) : extras.newestBook ? (
              <Link
                href={`/library/${extras.newestBook.slug}`}
                className="sidebar-extra-card"
              >
                <span className="sidebar-extra-label">New in the library</span>
                <span className="sidebar-extra-title">
                  {extras.newestBook.title}
                </span>
                <span className="sidebar-extra-meta">
                  {extras.newestBook.classLabel} · Open book →
                </span>
              </Link>
            ) : null}

            <div className="sidebar-stats">
              <div className="sidebar-stat">
                <b>{me.points}</b>
                <span>Points</span>
              </div>
              <div className="sidebar-stat">
                <b>{extras.booksStarted}</b>
                <span>Books</span>
              </div>
              <div className="sidebar-stat">
                <b>{extras.quizzesDone}</b>
                <span>Quizzes</span>
              </div>
              <div className="sidebar-stat">
                <b>{extras.savedCount}</b>
                <span>Saved</span>
              </div>
            </div>

            {extras.topReaders.length > 0 && (
              <div className="sidebar-extra-card static">
                <span className="sidebar-extra-label">Top readers</span>
                {extras.topReaders.map((reader, i) => (
                  <span
                    key={reader.id}
                    className={`sidebar-reader${reader.id === me.id ? " me" : ""}`}
                  >
                    <span className="sidebar-rank">{i + 1}</span>
                    <span className="sidebar-reader-name">{reader.name}</span>
                    <span className="sidebar-reader-pts">{reader.points} pts</span>
                  </span>
                ))}
                <Link href="/results" className="sidebar-extra-meta sidebar-extra-link">
                  Full leaderboard →
                </Link>
              </div>
            )}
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
