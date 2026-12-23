"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { useReset, useShop } from "@/lib/api";
import { Icon, type IconName } from "./icon";
import { IncidentHost } from "./incident-host";

const LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "總覽", icon: "home" },
  { href: "/incidents", label: "事件", icon: "board" },
  { href: "/alarms", label: "告警", icon: "bell" },
  { href: "/parts", label: "庫存", icon: "box" },
  { href: "/tech", label: "師傅", icon: "phone" },
];

/** 目標分頁在目前分頁右邊就往左滑（前進），在左邊就往右滑（返回）。 */
function navTypes(path: string, href: string): string[] {
  const from = LINKS.findIndex((l) => l.href === path);
  const to = LINKS.findIndex((l) => l.href === href);
  if (from === to) return [];
  return [from === -1 || to > from ? "nav-forward" : "nav-back"];
}

/**
 * 手機：頂部標誌＋底部分頁列，單欄。
 * 桌機（lg 以上）：左側固定側欄，內容區放寬成多欄。
 */
export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="min-h-dvh lg:pl-60">
      <SideBar path={path} />
      <div className="mx-auto max-w-app pb-[calc(4.5rem+env(safe-area-inset-bottom))] lg:max-w-7xl lg:px-6 lg:pt-6 lg:pb-10">
        <header className="flex h-12 items-center justify-between px-4 pt-[env(safe-area-inset-top)] lg:hidden">
          <Link href="/" transitionTypes={navTypes(path, "/")} className="flex min-h-11 items-center gap-1.5 text-sm font-semibold text-brand">
            <Icon name="bolt" className="size-4.5" />案場值班台
          </Link>
          <DemoMenu />
        </header>
        {children}
      </div>
      <TabBar path={path} />
      {path !== "/tech" && <Suspense><IncidentHost /></Suspense>}
    </div>
  );
}

function useTriageCount() {
  const shop = useShop();
  return shop.data?.incidents.filter((i) => i.status === "triage").length ?? 0;
}

function SideBar({ path }: { path: string }) {
  const triage = useTriageCount();
  return (
    <aside className="vt-anchor-side fixed inset-y-0 left-0 z-10 hidden w-60 flex-col border-r border-rule bg-white px-3 py-5 lg:flex">
      <Link href="/" transitionTypes={navTypes(path, "/")} className="flex min-h-11 items-center gap-2 px-3 font-semibold text-brand">
        <Icon name="bolt" className="size-5" />案場值班台
      </Link>
      <nav aria-label="主要" className="mt-6">
        <ul className="grid gap-1">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                transitionTypes={navTypes(path, l.href)}
                aria-current={path === l.href ? "page" : undefined}
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 text-sm text-soft transition-colors duration-150 hover:bg-tray hover:text-ink aria-[current]:bg-blush aria-[current]:font-semibold aria-[current]:text-brand"
              >
                <Icon name={l.icon} className="size-5" />
                <span className="flex-1">{l.label}</span>
                {l.href === "/incidents" && triage > 0 && (
                  <span className="grid h-5 min-w-5 place-items-center rounded-full bg-brand px-1.5 text-[0.6875rem] leading-none font-semibold text-white tabular-nums">
                    {triage}<span className="sr-only"> 件待判斷</span>
                  </span>
                )}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      <div className="mt-auto px-1"><DemoMenu up /></div>
    </aside>
  );
}

function TabBar({ path }: { path: string }) {
  const triage = useTriageCount();
  return (
    <nav aria-label="主要" className="vt-anchor-tabs fixed inset-x-0 bottom-0 z-10 border-t border-rule bg-white/90 pb-[env(safe-area-inset-bottom)] backdrop-blur-md lg:hidden">
      <ul className="mx-auto grid max-w-app grid-cols-5">
        {LINKS.map((l) => (
          <li key={l.href}>
            <Link
              href={l.href}
              transitionTypes={navTypes(path, l.href)}
              aria-current={path === l.href ? "page" : undefined}
              className="relative flex min-h-14 flex-col items-center justify-center gap-0.5 text-[0.6875rem] text-soft transition-colors duration-150 active:scale-95 aria-[current]:font-semibold aria-[current]:text-brand"
            >
              <Icon name={l.icon} className="size-6" />
              {l.label}
              {l.href === "/incidents" && triage > 0 && (
                <span className="absolute top-1.5 left-1/2 ml-2 grid h-4.5 min-w-4.5 place-items-center rounded-full bg-brand px-1 text-[0.625rem] leading-none font-semibold text-white tabular-nums">
                  {triage}<span className="sr-only"> 件待判斷</span>
                </span>
              )}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}

/** 展示版說明收在右上角，不佔畫面。 */
function DemoMenu({ up = false }: { up?: boolean }) {
  const reset = useReset();
  return (
    <details className="group relative">
      <summary className="flex min-h-11 cursor-pointer list-none items-center rounded-full px-1 text-xs text-soft [&::-webkit-details-marker]:hidden">
        <span className="rounded-full bg-steel px-2.5 py-1">展示版</span>
      </summary>
      <div className={`popover absolute z-20 ${up ? "bottom-full left-0 mb-1" : "top-full right-0"} w-60 rounded-2xl bg-white p-4 text-xs text-soft shadow-[0_12px_40px_rgb(22_22_24/0.16)]`}>
        <ul className="grid gap-1">
          <li>案場與告警都是虛構</li>
          <li>AI 為固定規則模擬</li>
          <li>角色切換不是登入</li>
        </ul>
        <button type="button" disabled={reset.isPending} onClick={() => reset.mutate(undefined)} className="btn-quiet mt-3 w-full">
          {reset.isError ? "還原失敗，再試一次" : reset.isPending ? "還原中…" : "還原資料"}
        </button>
      </div>
    </details>
  );
}

/** 每頁共用的大標題。 */
export function PageBar({ title, hint, children }: { title: string; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex items-end justify-between gap-3 pb-4">
      <div className="min-w-0">
        <h1 className="text-[1.75rem] leading-tight font-bold tracking-tight">{title}</h1>
        {hint && <p className="mt-0.5 text-sm text-soft">{hint}</p>}
      </div>
      {children}
    </div>
  );
}

/** 區塊標題：左邊名稱，右邊數量或補充。 */
export function Section({ title, aside, id, children }: { title: string; aside?: ReactNode; id: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="mt-7 min-w-0">
      <div className="flex items-baseline justify-between gap-3 px-1 pb-2">
        <h2 id={id} className="text-lg font-semibold">{title}</h2>
        {aside && <span className="text-sm text-soft">{aside}</span>}
      </div>
      {children}
    </section>
  );
}

export function Chevron() {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className="size-4 shrink-0 text-edge" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M9 6l6 6-6 6" />
    </svg>
  );
}
