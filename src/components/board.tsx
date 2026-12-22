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
  { label: "待判斷", status: ["triage"], empty: "沒有等待判斷的事件" },
  { label: "先不派人", status: ["holding"], empty: "遠端處理或觀察中的事件" },
  { label: "備料中", status: ["prep", "short"], empty: "等師傅確認或缺料的事件" },
  { label: "可出發", status: ["go"], empty: "零件備齊的事件" },
  { label: "待恢復", status: ["verifying"], empty: "已完工、等告警恢復的事件" },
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

  return (
    <main className="page">
      <PageBar title="事件看板" hint="已結案的事件在總覽的表格">
        <select aria-label="依案場篩選" className="field w-auto" value={siteId} onChange={(e) => setSiteId(e.target.value)}>
          <option value="">全部案場</option>
          {SITES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </PageBar>
      {shop.isRefetchError && <div className="mt-3"><Notice tone="alarm">無法更新告警，畫面可能不是最新狀態。{shop.error.message}</Notice></div>}

      <section aria-label="事件" className="mt-4">
        <div className="mb-3 grid grid-cols-5 gap-1 rounded-2xl bg-white p-1 lg:hidden">
          {COLUMNS.map((c, i) => (
            <button
              key={c.label}
              type="button"
              aria-pressed={tab === i}
              onClick={() => setTab(i)}
              className="min-h-13 cursor-pointer rounded-xl text-xs aria-pressed:bg-blush aria-pressed:font-medium aria-pressed:text-brand"
            >
              {c.label}<br />{inColumn(c).length}
            </button>
          ))}
        </div>
        <div className="grid gap-3 lg:grid-cols-5">
          {COLUMNS.map((c, i) => {
            const list = inColumn(c);
            return (
              <div key={c.label} className={`min-w-0 rounded-2xl bg-white p-2.5 lg:min-h-[70dvh] ${tab === i ? "" : "hidden lg:block"}`}>
                <h2 className="flex justify-between px-1.5 pt-1 pb-3">{c.label}<span className="text-soft tabular-nums">{list.length}</span></h2>
                <div className="grid gap-2.5">
                  {list.map((x) => <IncidentCard key={x.id} incident={x} alarms={alarmsOf(shop.data, x.id)} />)}
                  {list.length === 0 && <p className="px-1.5 pb-2 text-xs text-soft">{c.empty}</p>}
                </div>
              </div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
