"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { SITES } from "@/domain/catalog";
import { alarmsOf, byUrgency, incidentTitle, siteName } from "@/domain/rules";
import type { IncidentStatus } from "@/domain/types";
import { useShop, useSimulate } from "@/lib/api";
import type { ShopView } from "@/server/store";
import { PageBar } from "./app-shell";
import { IncidentCard } from "./incident-card";
import { IncidentDetail } from "./incident-detail";
import { Avatar, ImpactText, LoadState, Notice, StatusTag, Ticks, timeOf } from "./ui";

const COLUMNS: { label: string; status: IncidentStatus[]; empty: string }[] = [
  { label: "待判斷", status: ["triage"], empty: "沒有等待判斷的事件" },
  { label: "先不派人", status: ["holding"], empty: "遠端處理或觀察中的事件" },
  { label: "備料中", status: ["prep", "short"], empty: "等師傅確認或缺料的事件" },
  { label: "可出發", status: ["go"], empty: "零件備齊的事件" },
  { label: "待恢復", status: ["verifying"], empty: "已完工、等告警恢復的事件" },
];

/** 開啟的事件放在網址，重新整理、分享連結與上一頁都能用。 */
function setIncidentParam(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("incident", id);
  else url.searchParams.delete("incident");
  window.history.pushState(null, "", url);
}

export function Board() {
  const openId = useSearchParams().get("incident");
  const shop = useShop();
  const simulate = useSimulate();
  const [view, setView] = useState<"board" | "list">("board");
  const [siteId, setSiteId] = useState("");
  const [tab, setTab] = useState(0);

  if (!shop.data) {
    return <main className="px-4 py-4 lg:px-6"><LoadState error={shop.error} onRetry={() => shop.refetch()} label="事件" /></main>;
  }

  const { incidents, alarms, stock, now } = shop.data;
  const opened = incidents.find((i) => i.id === openId);
  const shown = incidents.filter((i) => !siteId || i.siteId === siteId).sort(byUrgency(shop.data));
  const inColumn = (c: (typeof COLUMNS)[number]) => shown.filter((i) => c.status.includes(i.status));

  return (
    <main className="min-w-0 px-4 py-4 lg:px-6">
      <PageBar title="事件看板" hint={<>收到 {alarms.length} 則告警，整理成 <strong className="text-ink">{incidents.length} 件事</strong></>}>
        <button type="button" className="btn-quiet" disabled={simulate.isPending} onClick={() => simulate.mutate({ type: "grid" })}>
          模擬新告警
        </button>
      </PageBar>

      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <select aria-label="依案場篩選" className="field w-auto" value={siteId} onChange={(e) => setSiteId(e.target.value)}>
          <option value="">全部案場</option>
          {SITES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <div role="group" aria-label="檢視方式" className="flex rounded border border-edge">
          {([["board", "看板"], ["list", "列表"]] as const).map(([v, label]) => (
            <button
              key={v}
              type="button"
              aria-pressed={view === v}
              onClick={() => setView(v)}
              className="min-h-11 cursor-pointer px-3 text-sm aria-pressed:bg-wash aria-pressed:font-semibold aria-pressed:text-cell lg:min-h-8"
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-3 grid gap-3">
        {/* 背景更新失敗時資料可能過期，不能讓人以為現場沒事。 */}
        {shop.isRefetchError && <Notice tone="alarm">無法更新告警，畫面可能不是最新狀態。{shop.error.message}</Notice>}
        {simulate.error && <Notice tone="alarm">{simulate.error.message}</Notice>}
        {openId && !opened && <Notice tone="alarm">找不到事件 {openId}，可能已還原示範資料。</Notice>}

        {view === "list" ? (
          <IncidentList incidents={shown} data={shop.data} />
        ) : (
          <section aria-label="事件">
            <div className="mb-3 grid grid-cols-5 rounded border border-rule lg:hidden">
              {COLUMNS.map((c, i) => (
                <button
                  key={c.label}
                  type="button"
                  aria-pressed={tab === i}
                  onClick={() => setTab(i)}
                  className="min-h-13 cursor-pointer text-xs aria-pressed:bg-wash aria-pressed:font-semibold aria-pressed:text-cell"
                >
                  {c.label}<br />{inColumn(c).length}
                </button>
              ))}
            </div>
            <div className="grid gap-2.5 lg:grid-cols-5">
              {COLUMNS.map((c, i) => {
                const list = inColumn(c);
                return (
                  <div key={c.label} className={`min-w-0 rounded bg-tray p-2 lg:min-h-[60dvh] ${tab === i ? "" : "hidden lg:block"}`}>
                    <h2 className="px-1 pt-1 pb-2.5 text-sm font-semibold">{c.label} <span className="font-normal text-soft tabular-nums">{list.length}</span></h2>
                    <div className="grid gap-2">
                      {list.map((x) => <IncidentCard key={x.id} incident={x} alarms={alarmsOf(shop.data, x.id)} onOpen={() => setIncidentParam(x.id)} />)}
                      {list.length === 0 && <p className="px-1 pb-2 text-xs text-soft">{c.empty}</p>}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}
      </div>

      {opened && (
        <IncidentDetail key={opened.id} incident={opened} alarms={alarmsOf(shop.data, opened.id)} stock={stock} now={now} onClose={() => setIncidentParam(null)} />
      )}
    </main>
  );
}

function IncidentList({ incidents, data }: { incidents: ShopView["incidents"]; data: ShopView }) {
  return (
    <div tabIndex={0} role="region" aria-label="事件列表，可左右捲動" className="relative overflow-x-auto rounded border border-rule">
      <table className="w-full min-w-3xl text-sm">
        <thead className="border-b border-rule bg-tray">
          <tr>{["編號", "案場", "事件", "狀態", "影響", "告警", "第一則", "師傅"].map((h) => <th key={h} className="th">{h}</th>)}</tr>
        </thead>
        <tbody className="divide-y divide-steel">
          {incidents.map((i) => {
            const alarms = alarmsOf(data, i.id);
            return (
              <tr key={i.id} className="hover:bg-tray">
                <td className="td"><button type="button" aria-haspopup="dialog" className="link font-mono text-xs" onClick={() => setIncidentParam(i.id)}>{i.id}</button></td>
                <td className="td whitespace-nowrap">{siteName(i.siteId)}</td>
                <td className="td font-semibold">{incidentTitle(i, alarms)}</td>
                <td className="td"><StatusTag status={i.status} /></td>
                <td className="td whitespace-nowrap"><ImpactText alarms={alarms} /></td>
                <td className="td"><Ticks alarms={alarms} /></td>
                <td className="td tabular-nums">{timeOf(alarms[0].raisedAt)}</td>
                <td className="td"><Avatar technicianId={i.technicianId} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
