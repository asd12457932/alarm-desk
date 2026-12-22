"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { useReset } from "@/lib/api";
import { Icon, type IconName } from "./icon";
import { IncidentHost } from "./incident-host";

const LINKS: { href: string; label: string; icon: IconName }[] = [
  { href: "/", label: "總覽", icon: "home" },
  { href: "/incidents", label: "事件看板", icon: "board" },
  { href: "/alarms", label: "原始告警", icon: "bell" },
  { href: "/parts", label: "零件庫存", icon: "box" },
  { href: "/tech", label: "師傅任務", icon: "phone" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[15.5rem_minmax(0,1fr)]">
      <header className="lg:sticky lg:top-0 lg:h-dvh lg:p-4">
        <div className="bg-white lg:flex lg:h-full lg:flex-col lg:overflow-y-auto lg:rounded-2xl">
          <Link href="/" className="flex min-h-12 items-center gap-2 px-4 text-lg font-medium text-brand lg:min-h-18 lg:border-b lg:border-rule lg:px-5 lg:text-xl">
            <Icon name="bolt" className="size-5 lg:size-6" />案場值班台
          </Link>
          <nav aria-label="主要" className="flex lg:mt-4 lg:flex-col lg:gap-1 lg:px-2.5">
            {LINKS.map((l) => (
              <Link
                key={l.href}
                href={l.href}
                aria-current={path === l.href ? "page" : undefined}
                className="flex min-h-11 flex-1 items-center justify-center gap-3 border-b-2 border-transparent text-xs whitespace-nowrap hover:bg-tray aria-[current]:border-brand aria-[current]:bg-blush aria-[current]:text-brand lg:flex-none lg:justify-start lg:rounded-lg lg:border-0 lg:px-4 lg:text-sm"
              >
                <Icon name={l.icon} className="hidden size-5 lg:block" />
                {l.label}
              </Link>
            ))}
          </nav>
          <DemoCard />
        </div>
      </header>
      {children}
      {path !== "/tech" && <Suspense><IncidentHost /></Suspense>}
    </div>
  );
}

function DemoCard() {
  const reset = useReset();
  return (
    <div className="flex items-center justify-between gap-3 border-t border-rule px-4 py-1 text-xs text-soft lg:m-2.5 lg:mt-auto lg:block lg:rounded-2xl lg:border lg:p-4">
      <p className="lg:hidden">展示版：資料虛構、AI 為模擬、非登入</p>
      <div className="hidden lg:block">
        <p className="text-base text-ink">展示版</p>
        <ul className="mt-1.5 grid gap-1">
          <li>案場與告警都是虛構</li>
          <li>AI 為固定規則模擬</li>
          <li>角色切換不是登入</li>
        </ul>
      </div>
      <button type="button" disabled={reset.isPending} onClick={() => reset.mutate(undefined)} className="btn-quiet shrink-0 px-3 text-xs lg:mt-3 lg:w-full lg:text-sm">
        {reset.isError ? "失敗，再試一次" : "還原資料"}
      </button>
    </div>
  );
}

/** 每頁共用的標題列。 */
export function PageBar({ title, hint, children }: { title: string; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div>
        <h1 className="text-2xl">{title}</h1>
        {hint && <p className="text-sm text-soft">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
