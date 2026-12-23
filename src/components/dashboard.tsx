"use client";

import { useState } from "react";
import { technicianOf } from "@/domain/catalog";
import { alarmsOf, byUrgency, incidentTitle, siteName, stoppedKw } from "@/domain/rules";
import type { Incident } from "@/domain/types";
import { useShop, useSimulate } from "@/lib/api";
import { openIncident } from "@/lib/incident-param";
import type { ShopView } from "@/server/store";
import { Chevron, PageBar, Section } from "./app-shell";
import { Icon } from "./icon";
import { IncidentCard } from "./incident-card";
import { SiteDevices } from "./site-devices";
import { LoadState, Notice, StatusTag, timeOf } from "./ui";

export function Dashboard() {
  const shop = useShop();
  const simulate = useSimulate();
  const [query, setQuery] = useState("");

  if (!shop.data) {
    return <main className="page"><LoadState error={shop.error} onRetry={() => shop.refetch()} label="告警" /></main>;
  }

  const { incidents, alarms, now } = shop.data;
  const sorted = [...incidents].sort(byUrgency(shop.data));
  const triage = sorted.filter((i) => i.status === "triage");
  const nameOf = (i: Incident) => `${siteName(i.siteId)} ${incidentTitle(i, alarmsOf(shop.data, i.id))} ${i.id}`;
  const found = triage.filter((i) => nameOf(i).toLowerCase().includes(query.trim().toLowerCase()));
  const count = (...status: Incident["status"][]) => incidents.filter((i) => status.includes(i.status)).length;

  return (
    <main className="page">
      <PageBar title="總覽" hint={`${timeOf(now)} 更新・每 15 秒自動讀取`}>
        <button type="button" aria-label="模擬一則新告警" className="btn size-11 shrink-0 rounded-full bg-white px-0 active:bg-steel" disabled={simulate.isPending} onClick={() => simulate.mutate({ type: "grid" })}>
          <Icon name="bell" className="size-5" />
        </button>
      </PageBar>

      <div className="grid gap-3">
        {/* 背景更新失敗時資料可能過期，不能讓人以為現場沒事。 */}
        {shop.isRefetchError && <Notice tone="alarm">無法更新告警，畫面可能不是最新狀態。{shop.error.message}</Notice>}
        {simulate.error && <Notice tone="alarm">{simulate.error.message}</Notice>}
        <Intake incidents={sorted} data={shop.data} />

        <dl className="grid grid-cols-4 divide-x divide-rule rounded-2xl bg-white py-3 text-center">
          <Stat label="待判斷" value={triage.length} strong={triage.length > 0} />
          <Stat label="停發 kW" value={stoppedKw(alarms)} strong={stoppedKw(alarms) > 0} />
          <Stat label="處理中" value={count("prep", "short", "go")} />
          <Stat label="等恢復" value={count("holding", "verifying")} />
        </dl>
      </div>

      <Section id="triage" title="待判斷" aside={`${triage.length} 件`}>
        {triage.length > 3 && (
          <label className="relative mb-3 block">
            <span className="sr-only">搜尋待判斷的事件</span>
            <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center text-soft"><Icon name="search" /></span>
            <input type="search" placeholder="搜尋案場、設備或編號" className="field border-transparent pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
          </label>
        )}
        <div className="grid gap-3">
          {found.map((i) => <IncidentCard key={i.id} incident={i} alarms={alarmsOf(shop.data, i.id)} detailed />)}
          {found.length === 0 && (
            <p role="status" className="rounded-2xl bg-white p-4 text-sm text-soft">
              {triage.length === 0 ? "都判斷完了，新告警會自動出現在這裡。" : "沒有符合的事件，換個關鍵字試試。"}
            </p>
          )}
        </div>
      </Section>

      <Section id="all" title="全部事件" aside="影響大的在前">
        <IncidentList incidents={sorted} data={shop.data} />
      </Section>

      <Section id="devices" title="案場設備">
        <SiteDevices alarms={alarms} />
      </Section>
    </main>
  );
}

/**
 * 整個產品在做的事：一根刻度是一則告警，同一組是被合併成的同一件事。
 * 點一組就開啟那件事。
 */
function Intake({ incidents, data }: { incidents: Incident[]; data: ShopView }) {
  return (
    <section aria-labelledby="intake" className="panel">
      <h2 id="intake" className="flex items-baseline gap-2 text-sm text-soft">
        <span><strong className="text-3xl font-bold tracking-tight text-ink tabular-nums">{data.alarms.length}</strong> 則告警</span>
        <svg aria-hidden viewBox="0 0 24 12" className="h-3 w-6 self-center text-edge" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6h19M16 1.5L21 6l-5 4.5" /></svg>
        <span><strong className="text-3xl font-bold tracking-tight text-ink tabular-nums">{incidents.length}</strong> 件事</span>
      </h2>
      <ul className="mt-4 flex flex-wrap items-end gap-x-2 gap-y-3">
        {incidents.map((i) => {
          const alarms = alarmsOf(data, i.id);
          const open = alarms.filter((a) => a.clearedAt === null).length;
          return (
            <li key={i.id}>
              <button
                type="button"
                aria-haspopup="dialog"
                aria-label={`${i.id} ${siteName(i.siteId)}：${alarms.length} 則告警，${open} 則未恢復`}
                onClick={() => openIncident(i.id)}
                className={`flex cursor-pointer flex-col items-start gap-1.5 rounded-xl px-2 pt-2 pb-1.5 active:bg-steel ${i.status === "triage" ? "bg-blush" : "bg-tray"}`}
              >
                <span aria-hidden className="flex gap-[3px]">
                  {alarms.slice(0, 16).map((a) => (
                    <span key={a.id} className={`h-8 w-1.5 rounded-full border-[1.5px] ${a.clearedAt === null ? "border-alarm bg-alarm" : "border-calm"}`} />
                  ))}
                </span>
                <span aria-hidden className={`text-[0.6875rem] leading-none tabular-nums ${i.status === "triage" ? "font-semibold text-brand" : "text-soft"}`}>{i.id}</span>
              </button>
            </li>
          );
        })}
      </ul>
      <p className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-soft">
        <span className="flex items-center gap-1.5"><span className="h-3 w-1.5 rounded-full bg-alarm" />未恢復</span>
        <span className="flex items-center gap-1.5"><span className="h-3 w-1.5 rounded-full border-[1.5px] border-calm" />已恢復</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-blush" />待判斷</span>
      </p>
    </section>
  );
}

function Stat({ label, value, strong = false }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-soft">{label}</dt>
      <dd className={`text-2xl leading-tight font-semibold tabular-nums ${strong ? "text-brand" : ""}`}>{value}</dd>
    </div>
  );
}

function IncidentList({ incidents, data }: { incidents: Incident[]; data: ShopView }) {
  return (
    <ul className="group-list">
      {incidents.map((i) => {
        const alarms = alarmsOf(data, i.id);
        const who = technicianOf(i.technicianId)?.name;
        return (
          <li key={i.id}>
            <button type="button" aria-haspopup="dialog" className="row cursor-pointer active:bg-tray" onClick={() => openIncident(i.id)}>
              <span className="min-w-0 flex-1">
                <span className="block truncate font-medium">{incidentTitle(i, alarms)}</span>
                <span className="block truncate text-xs text-soft">
                  {i.id}・{siteName(i.siteId)}・{who ?? "未指派"}・{timeOf(alarms[0].raisedAt)}
                </span>
              </span>
              <StatusTag status={i.status} />
              <Chevron />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
