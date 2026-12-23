"use client";

import { useState } from "react";
import { SITES } from "@/domain/catalog";
import { alarmsOf, byUrgency } from "@/domain/rules";
import type { IncidentStatus } from "@/domain/types";
import { useShop } from "@/lib/api";
import { PageBar } from "./app-shell";
import { IncidentCard } from "./incident-card";
import { LoadState, Notice } from "./ui";

const COLUMNS: { label: string; status: IncidentStatus[]; empty: string }[] = [
  { label: "待判斷", status: ["triage"], empty: "沒有等待判斷的事件。" },
  { label: "先不派", status: ["holding"], empty: "沒有遠端處理或觀察中的事件。" },
  { label: "備料中", status: ["prep", "short"], empty: "沒有等師傅確認或缺料的事件。" },
  { label: "可出發", status: ["go"], empty: "沒有零件已備齊的事件。" },
  { label: "待恢復", status: ["verifying"], empty: "沒有完工後等告警恢復的事件。" },
];

export function Board() {
  const shop = useShop();
  const [siteId, setSiteId] = useState("");
  const [tab, setTab] = useState(0);

  if (!shop.data) {
    return <main className="page"><LoadState error={shop.error} onRetry={() => shop.refetch()} label="事件" /></main>;
  }

  const shown = shop.data.incidents.filter((i) => !siteId || i.siteId === siteId).sort(byUrgency(shop.data));
  const inColumn = (c: (typeof COLUMNS)[number]) => shown.filter((i) => c.status.includes(i.status));
  const column = COLUMNS[tab];
  const list = inColumn(column);

  return (
    <main className="page">
      <PageBar title="事件看板" hint="已結案的事件在總覽的全部事件">
        <select aria-label="依案場篩選" className="field w-auto max-w-32 shrink-0 border-transparent text-sm" value={siteId} onChange={(e) => setSiteId(e.target.value)}>
          <option value="">全部案場</option>
          {SITES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </PageBar>
      {shop.isRefetchError && <div className="mb-3"><Notice tone="alarm">無法更新告警，畫面可能不是最新狀態。{shop.error.message}</Notice></div>}

      {/* 手機：一次看一個階段。 */}
      <div role="group" aria-label="處理階段" className="grid grid-cols-5 lg:hidden gap-0.5 rounded-2xl bg-steel p-1">
        {COLUMNS.map((c, i) => (
          <button
            key={c.label}
            type="button"
            aria-pressed={tab === i}
            onClick={() => setTab(i)}
            className="flex min-h-13 cursor-pointer flex-col items-center justify-center rounded-xl text-xs text-soft aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-[0_1px_3px_rgb(22_22_24/0.12)]"
          >
            {c.label}
            <span className="text-base leading-tight tabular-nums">{inColumn(c).length}</span>
          </button>
        ))}
      </div>

      <section aria-label={column.label} className="mt-4 grid gap-3 lg:hidden">
        {list.map((x) => <IncidentCard key={x.id} incident={x} alarms={alarmsOf(shop.data, x.id)} />)}
        {list.length === 0 && <p className="rounded-2xl bg-white p-4 text-sm text-soft">{column.empty}</p>}
      </section>

      {/* 桌機：五個階段並排，窄螢幕可左右捲動。 */}
      <div className="hidden auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2 lg:grid">
        {COLUMNS.map((c) => {
          const items = inColumn(c);
          return (
            <section key={c.label} aria-label={c.label} className="flex min-h-[60dvh] flex-col gap-2 rounded-2xl bg-steel/60 p-2">
              <h2 className="flex items-baseline justify-between px-2 pt-1 pb-1 text-sm font-semibold">
                {c.label}<span className="text-soft tabular-nums">{items.length}</span>
              </h2>
              {items.map((x) => <IncidentCard key={x.id} incident={x} alarms={alarmsOf(shop.data, x.id)} compact />)}
              {items.length === 0 && <p className="px-2 text-xs text-soft">{c.empty}</p>}
            </section>
          );
        })}
      </div>
    </main>
  );
}
