"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";
import { useReset } from "@/lib/api";

const LINKS = [
  { href: "/", label: "事件看板", icon: "M3 4h5v16H3zM10 4h5v10h-5zM17 4h4v13h-4z" },
  { href: "/alarms", label: "原始告警", icon: "M6 17V11a6 6 0 0112 0v6M4 17h16M10 20h4" },
  { href: "/parts", label: "零件庫存", icon: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8" },
  { href: "/tech", label: "師傅任務", icon: "M7 3h10v18H7zM11 18h2" },
];

export function AppShell({ children }: { children: ReactNode }) {
  const path = usePathname();
  const reset = useReset();
  return (
    <div className="lg:grid lg:min-h-dvh lg:grid-cols-[13.5rem_minmax(0,1fr)]">
      <header className="on-dark panel-grid text-white lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col lg:p-3">
        <Link href="/" className="flex min-h-11 items-center px-4 text-base font-bold lg:mb-3 lg:px-2 lg:text-lg">案場值班台</Link>
        <nav aria-label="主要" className="flex px-1 lg:flex-col lg:gap-0.5 lg:px-0">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={path === l.href ? "page" : undefined}
              className="flex min-h-11 flex-1 items-center justify-center gap-2 border-b-2 border-transparent px-1 text-sm whitespace-nowrap hover:bg-cell aria-[current]:border-white aria-[current]:font-semibold lg:min-h-9 lg:flex-none lg:justify-start lg:rounded lg:border-0 lg:px-2 lg:aria-[current]:bg-white lg:aria-[current]:text-panel"
            >
              <svg aria-hidden viewBox="0 0 24 24" className="hidden size-4 shrink-0 sm:block" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" strokeLinecap="round">
                <path d={l.icon} />
              </svg>
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center justify-between gap-3 border-t border-white/20 px-4 text-xs lg:mt-auto lg:block lg:px-2 lg:pt-3">
          <p>展示版：資料虛構、AI 為模擬，角色切換不是登入</p>
          <button type="button" disabled={reset.isPending} onClick={() => reset.mutate(undefined)} className="min-h-11 shrink-0 cursor-pointer font-semibold underline underline-offset-4 disabled:opacity-60 lg:min-h-8">
            {reset.isError ? "還原失敗，再試一次" : "還原資料"}
          </button>
        </div>
      </header>
      {children}
    </div>
  );
}

/** 每頁共用的標題列。 */
export function PageBar({ title, hint, children }: { title: string; hint?: ReactNode; children?: ReactNode }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <div>
        <h1 className="text-xl font-bold">{title}</h1>
        {hint && <p className="text-sm text-soft">{hint}</p>}
      </div>
      {children}
    </div>
  );
}
