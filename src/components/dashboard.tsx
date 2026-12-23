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
import { AlarmDot, LoadState, Notice, StatusTag, timeOf } from "./ui";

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
        <button type="button" aria-label="模擬一則新告警" title="模擬一則新告警（示範用）" className="btn size-11 shrink-0 rounded-full bg-white px-0 active:bg-steel" disabled={simulate.isPending} onClick={() => simulate.mutate({ type: "grid" })}>
          <Icon name="flask" className="size-5" />
        </button>
      </PageBar>

      <div className="grid gap-3 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-stretch lg:gap-4">
        {/* 背景更新失敗時資料可能過期，不能讓人以為現場沒事。 */}
        {shop.isRefetchError && <div className="lg:col-span-2"><Notice tone="alarm">無法更新告警，畫面可能不是最新狀態。{shop.error.message}</Notice></div>}
        {simulate.error && <div className="lg:col-span-2"><Notice tone="alarm">{simulate.error.message}</Notice></div>}
        <Intake incidents={sorted} data={shop.data} />

        {/* 桌機放在告警條右邊，排成 2×2。 */}
        <dl className="grid grid-cols-4 divide-x divide-rule rounded-2xl bg-white py-3 text-center lg:grid-cols-2 lg:content-center lg:gap-y-6 lg:py-6 lg:[&>:nth-child(2)]:border-e-0">
          <Stat label="待判斷" value={triage.length} strong={triage.length > 0} />
          <Stat label="停發 kW" value={stoppedKw(alarms)} strong={stoppedKw(alarms) > 0} />
          <Stat label="處理中" value={count("prep", "short", "go")} />
          <Stat label="等恢復" value={count("holding", "verifying")} />
        </dl>
      </div>

      <div className="lg:grid lg:grid-cols-2 lg:items-start lg:gap-6">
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
      </div>

      <Section id="devices" title="案場設備">
        <SiteDevices alarms={alarms} />
      </Section>
    </main>
  );
}

/**
 * 整個產品在做的事：一個圓點是一則告警，一張小卡是被合併成的同一件事。
 * 卡片上方先講讀法，不靠使用者自己猜；點一張卡就開啟那件事。
 */
function Intake({ incidents, data }: { incidents: Incident[]; data: ShopView }) {
  return (
    <section aria-labelledby="intake" className="panel">
      <h2 id="intake" className="flex items-baseline gap-2 text-sm text-soft">
        <span><strong className="text-3xl font-bold tracking-tight text-ink tabular-nums">{data.alarms.length}</strong> 則告警</span>
        <svg aria-hidden viewBox="0 0 24 12" className="h-3 w-6 self-center text-edge" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d="M2 6h19M16 1.5L21 6l-5 4.5" /></svg>
        <span><strong className="text-3xl font-bold tracking-tight text-ink tabular-nums">{incidents.length}</strong> 件事</span>
      </h2>
      <Legend />
      {/* 卡片撐滿整列：手機固定 4 欄，桌機每張至少 9rem，依寬度自動排。 */}
      <ul className="mt-3 grid grid-cols-4 gap-1.5 lg:grid-cols-[repeat(auto-fit,minmax(9rem,1fr))] lg:gap-2.5">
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
                className={`flex h-full min-h-22 w-full cursor-pointer flex-col items-start gap-2 rounded-xl px-2.5 py-2.5 lg:min-h-28 lg:gap-2.5 lg:px-4 lg:py-3.5 text-left active:bg-steel lg:hover:ring-1 lg:hover:ring-rule ${i.status === "triage" ? "bg-blush" : "bg-tray"}`}
              >
                <span aria-hidden className={`text-xs leading-none tabular-nums lg:text-sm ${i.status === "triage" ? "font-semibold text-brand" : "text-soft"}`}>{i.id}</span>
                <span aria-hidden className="grid grid-cols-[repeat(5,0.5rem)] gap-1 lg:grid-cols-[repeat(5,0.75rem)] lg:gap-1.5">
                  {alarms.slice(0, 15).map((a) => <AlarmDot key={a.id} active={a.clearedAt === null} className="size-2 lg:size-3" />)}
                </span>
                <span aria-hidden className="mt-auto text-[0.6875rem] leading-none text-soft tabular-nums lg:text-xs">{alarms.length} 則</span>
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

/** 讀法：一張示意小卡標出「編號＝一件事、圓點＝一則告警」，右邊是顏色說明。 */
function Legend() {
  return (
    <div className="mt-3 flex flex-wrap items-center gap-x-5 gap-y-2 rounded-xl border border-dashed border-rule px-3 py-2.5 text-xs text-soft">
      <span className="flex items-center gap-2.5">
        <span aria-hidden className="flex flex-col gap-1 rounded-lg bg-tray px-2 py-1.5">
          <span className="text-[0.625rem] leading-none">E-000</span>
          <span className="flex gap-1"><AlarmDot active /><AlarmDot active /><AlarmDot active={false} /></span>
        </span>
        <span className="leading-snug">
          <span className="block"><strong className="font-semibold text-ink">一張卡＝一件事</strong>，同源告警已合併</span>
          <span className="block"><strong className="font-semibold text-ink">一個圓點＝一則告警</strong></span>
        </span>
      </span>
      <span className="flex flex-wrap items-center gap-x-4 gap-y-1">
        <span className="flex items-center gap-1.5"><AlarmDot active />未恢復</span>
        <span className="flex items-center gap-1.5"><AlarmDot active={false} />已恢復</span>
        <span className="flex items-center gap-1.5"><span className="size-3 rounded bg-blush" />粉底＝待判斷</span>
      </span>
    </div>
  );
}

function Stat({ label, value, strong = false }: { label: string; value: number; strong?: boolean }) {
  return (
    <div className="flex flex-col-reverse">
      <dt className="text-xs text-soft">{label}</dt>
      <dd className={`text-2xl leading-tight lg:text-3xl font-semibold tabular-nums ${strong ? "text-brand" : ""}`}>{value}</dd>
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
            <button type="button" aria-haspopup="dialog" className="row cursor-pointer active:bg-tray lg:hover:bg-tray" onClick={() => openIncident(i.id)}>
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
