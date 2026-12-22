"use client";

import { useState } from "react";
import { alarmsOf, byUrgency, incidentTitle, siteName, stoppedKw } from "@/domain/rules";
import type { Incident } from "@/domain/types";
import { useShop, useSimulate } from "@/lib/api";
import { openIncident } from "@/lib/incident-param";
import type { ShopView } from "@/server/store";
import { technicianOf } from "@/domain/catalog";
import { PageBar } from "./app-shell";
import { Icon, type IconName } from "./icon";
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
      <PageBar title="總覽" hint={`${timeOf(now)} 更新，每 15 秒自動讀取`}>
        <button type="button" className="btn bg-white hover:bg-steel" disabled={simulate.isPending} onClick={() => simulate.mutate({ type: "grid" })}>
          <Icon name="bell" />模擬新告警
        </button>
      </PageBar>

      <div className="mt-4 grid gap-3">
        {/* 背景更新失敗時資料可能過期，不能讓人以為現場沒事。 */}
        {shop.isRefetchError && <Notice tone="alarm">無法更新告警，畫面可能不是最新狀態。{shop.error.message}</Notice>}
        {simulate.error && <Notice tone="alarm">{simulate.error.message}</Notice>}

        <dl className="grid grid-cols-2 gap-3 xl:grid-cols-4">
          <Stat label="待判斷" value={triage.length} icon="alert" tone="bg-blush text-brand" />
          <Stat label="停止發電" value={stoppedKw(alarms)} unit="kW" icon="bolt" tone="bg-dusk-bg/60 text-dusk" />
          <Stat label="師傅處理中" value={count("prep", "short", "go")} icon="wrench" tone="bg-sky-bg text-sky" />
          <Stat label="等告警恢復" value={count("holding", "verifying")} icon="check" tone="bg-calm-bg/70 text-calm" />
        </dl>

        <div className="grid items-start gap-3 xl:grid-cols-[minmax(0,5fr)_minmax(0,9fr)]">
          <section aria-labelledby="triage" className="panel">
            <h2 id="triage" className="text-xl">待判斷</h2>
            <p className="text-sm text-soft">收到 {alarms.length} 則告警，整理成 {incidents.length} 件事</p>
            <label className="relative mt-3 block">
              <span className="sr-only">搜尋待判斷的事件</span>
              <span className="pointer-events-none absolute inset-y-0 left-3 grid place-items-center"><Icon name="search" /></span>
              <input type="search" placeholder="搜尋案場、設備或編號" className="field pl-9" value={query} onChange={(e) => setQuery(e.target.value)} />
            </label>
            <div className="mt-3 grid gap-3">
              {found.map((i) => <IncidentCard key={i.id} incident={i} alarms={alarmsOf(shop.data, i.id)} detailed />)}
              {found.length === 0 && (
                <p role="status" className="rounded-2xl bg-tray p-4 text-sm text-soft">
                  {triage.length === 0 ? "都判斷完了，新告警會自動出現在這裡。" : "沒有符合的事件，換個關鍵字試試。"}
                </p>
              )}
            </div>
          </section>

          <div className="grid min-w-0 gap-3">
            <section aria-labelledby="all" className="panel">
              <h2 id="all" className="text-xl">全部事件</h2>
              <p className="text-sm text-soft">影響最大的排在前面</p>
              <IncidentTable incidents={sorted} data={shop.data} />
            </section>
            <section aria-labelledby="devices" className="panel">
              <h2 id="devices" className="text-xl">案場設備狀況</h2>
              <p className="text-sm text-soft">點有告警的變流器，直接開啟事件</p>
              <SiteDevices alarms={alarms} />
            </section>
          </div>
        </div>
      </div>
    </main>
  );
}

function Stat({ label, value, unit, icon, tone }: { label: string; value: number; unit?: string; icon: IconName; tone: string }) {
  return (
    <div className="panel flex items-center justify-between gap-2">
      <div>
        <dt className="text-sm text-soft">{label}</dt>
        <dd className="text-4xl leading-tight tabular-nums">{value}{unit && <span className="ml-1 text-base text-soft">{unit}</span>}</dd>
      </div>
      <span className={`grid size-11 shrink-0 place-items-center rounded-full max-sm:hidden ${tone}`}><Icon name={icon} className="size-5" /></span>
    </div>
  );
}

function IncidentTable({ incidents, data }: { incidents: Incident[]; data: ShopView }) {
  return (
    <div tabIndex={0} role="region" aria-label="全部事件，可左右捲動" className="relative mt-3 overflow-x-auto">
      <table className="w-full text-sm">
        <thead>
          <tr>
            <th className="th">編號</th>
            <th className="th max-sm:hidden">案場</th>
            <th className="th">事件</th>
            <th className="th max-sm:hidden">師傅</th>
            <th className="th max-sm:hidden">第一則</th>
            <th className="th">狀態</th>
          </tr>
        </thead>
        <tbody className="[&>tr:nth-child(odd)]:bg-tray">
          {incidents.map((i) => {
            const alarms = alarmsOf(data, i.id);
            return (
              <tr key={i.id}>
                <td className="td"><button type="button" aria-haspopup="dialog" className="link whitespace-nowrap" onClick={() => openIncident(i.id)}>{i.id}</button></td>
                <td className="td whitespace-nowrap max-sm:hidden">{siteName(i.siteId)}</td>
                <td className="td"><span className="block text-xs text-soft sm:hidden">{siteName(i.siteId)}</span>{incidentTitle(i, alarms)}</td>
                <td className="td whitespace-nowrap max-sm:hidden">{technicianOf(i.technicianId)?.name ?? <span className="text-soft">未指派</span>}</td>
                <td className="td tabular-nums max-sm:hidden">{timeOf(alarms[0].raisedAt)}</td>
                <td className="td"><StatusTag status={i.status} /></td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
