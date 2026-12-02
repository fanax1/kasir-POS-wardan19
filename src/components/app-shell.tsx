"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronLeft,
  ChevronRight,
  Coffee,
  History,
  LayoutDashboard,
  LogOut,
  Menu as MenuIcon,
  ReceiptText,
  Users,
  X,
} from "lucide-react";
import { logoutAction } from "@/app/actions/auth";
import { WardanMark } from "@/components/wardan-mark";
import { cn } from "@/lib/utils";
import type { UserProfile } from "@/types/database";

interface NavItem {
  href: string;
  label: string;
  icon: React.ComponentType<{ className?: string; strokeWidth?: number }>;
  group: "operasional" | "kelola";
}

const OWNER_NAV_ITEMS: NavItem[] = [
  {
    href: "/dashboard",
    label: "Dashboard",
    icon: LayoutDashboard,
    group: "kelola",
  },
  {
    href: "/kasir",
    label: "Kasir",
    icon: ReceiptText,
    group: "operasional",
  },
  {
    href: "/riwayat",
    label: "Transaksi",
    icon: History,
    group: "operasional",
  },
  {
    href: "/menu",
    label: "Menu",
    icon: Coffee,
    group: "kelola",
  },
  {
    href: "/pengguna",
    label: "Pengguna",
    icon: Users,
    group: "kelola",
  },
];

const KASIR_NAV_ITEMS: NavItem[] = [
  {
    href: "/kasir",
    label: "Kasir",
    icon: ReceiptText,
    group: "operasional",
  },
  {
    href: "/riwayat",
    label: "Riwayat",
    icon: History,
    group: "operasional",
  },
];

interface AppShellProps {
  user: UserProfile;
  fullBleed?: boolean;
  children: React.ReactNode;
}

export function AppShell({
  user,
  fullBleed = false,
  children,
}: AppShellProps) {
  const pathname = usePathname();
  const isOwner = user.role === "owner";

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setMobileOpen(false);
        triggerRef.current?.focus();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [mobileOpen]);

  const operationalItems = OWNER_NAV_ITEMS.filter((i) => i.group === "operasional");
  const managementItems = OWNER_NAV_ITEMS.filter((i) => i.group === "kelola");

  const renderOwnerLink = (item: NavItem, showLabel: boolean, onNavigate?: () => void) => {
    const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
    const Icon = item.icon;
    return (
      <Link
        key={item.href}
        href={item.href}
        onClick={onNavigate}
        title={showLabel ? undefined : item.label}
        aria-label={item.label}
        aria-current={active ? "page" : undefined}
        className={cn(
          "relative flex h-[44px] items-center gap-3 rounded-[14px] px-3 text-[14px] font-medium transition-colors",
          active
            ? "bg-accent text-paper font-semibold"
            : "text-night-text hover:bg-night-3 hover:text-paper",
          !showLabel && "justify-center px-0"
        )}
      >
        {active && (
          <span
            aria-hidden="true"
            className="absolute left-0 top-2 bottom-2 w-[3px] rounded-r-full bg-accent-soft"
          />
        )}
        <Icon className="h-[19px] w-[19px] shrink-0" strokeWidth={1.75} aria-hidden="true" />
        {showLabel && <span className="truncate">{item.label}</span>}
      </Link>
    );
  };

  return (
    <div className="min-h-dvh flex flex-col bg-night text-paper">
      <header className="sticky top-0 z-40 h-[60px] shrink-0 border-b border-night-rule bg-night/95 backdrop-blur-[4px]">
        <div className="flex h-full items-center justify-between gap-3 px-4 md:px-6">
          <div className="flex items-center gap-3 min-w-0">
            {isOwner && (
              <button
                ref={triggerRef}
                type="button"
                onClick={() => setMobileOpen(true)}
                aria-expanded={mobileOpen}
                aria-label="Buka menu navigasi"
                className="inline-flex h-[44px] items-center gap-2 rounded-full border border-night-rule bg-night-2 px-3 text-[13px] font-medium text-paper hover:bg-night-3 md:hidden"
              >
                <MenuIcon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                <span>Menu</span>
              </button>
            )}

            <Link
              href={isOwner ? "/dashboard" : "/kasir"}
              className="flex items-center gap-2.5 rounded-[12px] py-1 pr-2 focus-visible:outline-2 focus-visible:outline-accent-soft"
            >
              <WardanMark className="h-9 w-9" />
              <div className="flex items-baseline gap-2 min-w-0">
                <span className="font-serif text-[22px] leading-none tracking-[-0.02em] text-paper">
                  Wardan
                </span>
                <span className="hidden sm:inline text-[12px] text-night-muted truncate">
                  Warkop Andalan 19
                </span>
              </div>
            </Link>

            {!isOwner && (
              <nav aria-label="Navigasi kasir" className="ml-2 flex items-center gap-1.5">
                {KASIR_NAV_ITEMS.map((item) => {
                  const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "inline-flex h-[44px] items-center gap-2 rounded-full px-3.5 text-[14px] font-medium transition-colors",
                        active
                          ? "bg-accent text-paper"
                          : "text-night-text hover:bg-night-2 hover:text-paper"
                      )}
                    >
                      <Icon className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                      <span>{item.label}</span>
                    </Link>
                  );
                })}
              </nav>
            )}
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <div className="hidden sm:flex flex-col items-end leading-tight">
              <span className="text-[13px] font-medium text-paper truncate max-w-[160px]">
                {user.nama}
              </span>
              <span className="text-[11px] font-semibold uppercase tracking-[0.06em] text-accent-soft">
                {user.role === "owner" ? "Owner" : "Kasir"}
              </span>
            </div>

            <form action={logoutAction}>
              <button
                type="submit"
                aria-label="Keluar"
                className="inline-flex h-[44px] items-center gap-2 rounded-full border border-night-rule bg-night-2 px-3.5 text-[13px] font-medium text-night-text transition-colors hover:bg-night-3 hover:text-paper"
              >
                <LogOut className="h-[17px] w-[17px]" strokeWidth={1.75} aria-hidden="true" />
                <span className="hidden sm:inline">Keluar</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      <div className="flex flex-1 min-h-0">
        {isOwner && (
          <aside
            aria-label="Navigasi Owner"
            className={cn(
              "hidden md:flex shrink-0 flex-col justify-between border-r border-night-rule bg-night-2/60 transition-[width] duration-150",
              collapsed ? "w-[74px]" : "w-[228px]"
            )}
          >
            <div className="flex flex-col gap-6 p-3">
              <div className="flex flex-col gap-1.5">
                {!collapsed && (
                  <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
                    Operasional
                  </p>
                )}
                {operationalItems.map((item) => renderOwnerLink(item, !collapsed))}
              </div>

              <div className="flex flex-col gap-1.5">
                {!collapsed && (
                  <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
                    Kelola Warkop
                  </p>
                )}
                {managementItems.map((item) => renderOwnerLink(item, !collapsed))}
              </div>
            </div>

            <div className="border-t border-night-rule p-3">
              <button
                type="button"
                onClick={() => setCollapsed((prev) => !prev)}
                aria-expanded={!collapsed}
                aria-label={collapsed ? "Perluas sidebar" : "Ciutkan sidebar"}
                className={cn(
                  "flex h-[44px] w-full items-center gap-2 rounded-[14px] px-3 text-[13px] font-medium text-night-muted transition-colors hover:bg-night-3 hover:text-paper",
                  collapsed && "justify-center px-0"
                )}
              >
                {collapsed ? (
                  <ChevronRight className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                ) : (
                  <>
                    <ChevronLeft className="h-[18px] w-[18px]" strokeWidth={1.75} aria-hidden="true" />
                    <span>Ciutkan menu</span>
                  </>
                )}
              </button>
            </div>
          </aside>
        )}

        {/* Mobile Owner Drawer */}
        {isOwner && mobileOpen && (
          <div className="fixed inset-0 z-50 md:hidden">
            <div
              className="fixed inset-0 bg-black/70"
              onClick={() => {
                setMobileOpen(false);
                triggerRef.current?.focus();
              }}
            />
            <nav
              aria-label="Menu navigasi mobile"
              className="fixed inset-y-0 left-0 flex w-[272px] max-w-[85vw] flex-col justify-between border-r border-night-rule bg-night-2 p-4 shadow-2xl"
            >
              <div className="flex flex-col gap-6">
                <div className="flex items-center justify-between border-b border-night-rule pb-3">
                  <div className="flex items-center gap-2.5">
                    <WardanMark className="h-8 w-8" />
                    <div>
                      <p className="font-serif text-[20px] leading-none text-paper">Wardan</p>
                      <p className="text-[11px] text-night-muted">Warkop Andalan 19</p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Tutup menu navigasi"
                    onClick={() => {
                      setMobileOpen(false);
                      triggerRef.current?.focus();
                    }}
                    className="inline-flex h-[44px] w-[44px] items-center justify-center rounded-full text-night-muted hover:bg-night-3 hover:text-paper"
                  >
                    <X className="h-5 w-5" strokeWidth={1.75} aria-hidden="true" />
                  </button>
                </div>

                <div className="flex flex-col gap-1.5">
                  <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
                    Operasional
                  </p>
                  {operationalItems.map((item) =>
                    renderOwnerLink(item, true, () => setMobileOpen(false))
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <p className="px-3 text-[10px] font-semibold uppercase tracking-[0.06em] text-night-muted">
                    Kelola Warkop
                  </p>
                  {managementItems.map((item) =>
                    renderOwnerLink(item, true, () => setMobileOpen(false))
                  )}
                </div>
              </div>

              <div className="border-t border-night-rule pt-3 text-[12px] text-night-muted">
                Masuk sebagai <span className="text-paper font-medium">{user.nama}</span> (Owner)
              </div>
            </nav>
          </div>
        )}

        <main
          className={cn(
            "flex-1 min-w-0",
            fullBleed
              ? "p-4 md:p-6"
              : "mx-auto w-full max-w-[1280px] p-4 md:p-6 lg:p-8"
          )}
        >
          {children}
        </main>
      </div>
    </div>
  );
}
