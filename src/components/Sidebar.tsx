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
import type { Qotd } from "@/lib/qotd";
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

export default function Sidebar({
  me,
  qotd,
}: {
  me: Exclude<HeaderMe, null>;
  qotd?: Qotd | null;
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
        {qotd && (
          <SidebarGroup className="group-data-[collapsible=icon]:hidden">
            <SidebarGroupContent>
              <div className="rounded-lg border bg-card p-3">
                <p className="text-[11px] font-semibold uppercase tracking-wide text-muted-foreground">
                  Question of the Day
                </p>
                <p className="mt-1.5 text-sm font-medium leading-snug">
                  {qotd.question}
                </p>
                <Link
                  href="/dashboard"
                  className="mt-2 inline-block text-sm font-medium text-primary underline-offset-4 hover:underline"
                >
                  Answer on Dashboard
                </Link>
              </div>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter>
        <div className="sidebar-user">
          <span className="avatar" aria-hidden="true">
            {me.name.trim().charAt(0).toUpperCase()}
          </span>
          <span className="user-meta group-data-[collapsible=icon]:hidden">
            <span className="user-name">{me.name}</span>
            <br />
            <span className="user-points">{me.points} pts</span>
          </span>
        </div>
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
