"use client";

import Link from "next/link";
import { deviceOf, KIND } from "@/domain/catalog";
import { siteName } from "@/domain/rules";
import type { Alarm } from "@/domain/types";
import { useShop } from "@/lib/api";
import { Chevron, PageBar } from "./app-shell";
import { AlarmDot, LoadState, timeOf } from "./ui";

export function AlarmsTable() {
  const shop = useShop();
  return (
    <main className="page">
      <PageBar title="原始告警" hint="每一則都保留，可以回頭檢查合併得對不對。" />
      {!shop.data ? (
        <LoadState error={shop.error} onRetry={() => shop.refetch()} label="告警" />
      ) : (
        <>
        <ul className="group-list lg:hidden">
          {sorted(shop.data.alarms).map((a) => {
            const device = deviceOf(a.deviceId);
            const active = a.clearedAt === null;
            return (
              <li key={a.id}>
                <Link href={`?incident=${a.incidentId}`} className="row active:bg-tray">
                  <AlarmDot active={active} className="size-2.5" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-medium">{KIND[a.kind].label}</span>
                    <span className="block truncate text-xs text-soft">{siteName(a.siteId)}・{device?.name}・{device?.brand}</span>
                  </span>
                  <span className="shrink-0 text-right text-xs tabular-nums">
                    <span className="block">{timeOf(a.raisedAt)}</span>
                    <span className={`block ${active ? "font-semibold text-alarm" : "text-calm"}`}>
                      {active ? "未恢復" : `${timeOf(a.clearedAt!)} 恢復`}
                    </span>
                  </span>
                  <span className="w-11 shrink-0 text-right text-xs text-soft tabular-nums">{a.incidentId}</span>
                  <Chevron />
                </Link>
              </li>
            );
          })}
        </ul>
        <DesktopTable alarms={sorted(shop.data.alarms)} />
        </>
      )}
    </main>
  );
}

const sorted = (alarms: Alarm[]) => [...alarms].sort((a, b) => b.raisedAt - a.raisedAt);

/** 桌機：完整欄位的表格，整列可點。 */
function DesktopTable({ alarms }: { alarms: Alarm[] }) {
  return (
    <div className="hidden overflow-hidden rounded-2xl bg-white lg:block">
      <table className="w-full text-sm">
        <thead className="border-b border-rule text-left text-xs text-soft">
          <tr>
            <th scope="col" className="py-3 pr-3 pl-5 font-medium">時間</th>
            <th scope="col" className="px-3 font-medium">類型</th>
            <th scope="col" className="px-3 font-medium">案場</th>
            <th scope="col" className="px-3 font-medium">設備</th>
            <th scope="col" className="px-3 font-medium">狀態</th>
            <th scope="col" className="py-3 pr-5 pl-3 text-right font-medium">事件</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {alarms.map((a) => {
            const device = deviceOf(a.deviceId);
            const active = a.clearedAt === null;
            return (
              <tr key={a.id} className="hover:bg-tray">
                <td className="py-2.5 pr-3 pl-5 tabular-nums">{timeOf(a.raisedAt)}</td>
                <td className="px-3">
                  <span className="flex items-center gap-2 font-medium">
                    <AlarmDot active={active} />
                    {KIND[a.kind].label}
                  </span>
                </td>
                <td className="px-3">{siteName(a.siteId)}</td>
                <td className="px-3">{device?.name} <span className="text-soft">{device?.brand}</span></td>
                <td className={`px-3 tabular-nums ${active ? "font-semibold text-alarm" : "text-calm"}`}>{active ? "未恢復" : `${timeOf(a.clearedAt!)} 恢復`}</td>
                <td className="py-1 pr-5 pl-3 text-right">
                  <Link href={`?incident=${a.incidentId}`} className="link min-h-9 tabular-nums">{a.incidentId}</Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
