"use client";

import Link from "next/link";
import { deviceOf, KIND } from "@/domain/catalog";
import { siteName } from "@/domain/rules";
import { useShop } from "@/lib/api";
import { PageBar } from "./app-shell";
import { LoadState, Pill, timeOf } from "./ui";

export function AlarmsTable() {
  const shop = useShop();
  return (
    <main className="page">
      <PageBar title="原始告警" hint="監控系統送來的每一則都保留，可以回頭檢查合併得對不對。" />
      <div className="mt-4">
        {!shop.data ? (
          <LoadState error={shop.error} onRetry={() => shop.refetch()} label="告警" />
        ) : (
          <div tabIndex={0} role="region" aria-label="告警列表，可左右捲動" className="relative panel overflow-x-auto">
            <table className="w-full min-w-2xl text-sm">
              <thead>
                <tr>{["時間", "案場", "設備", "品牌", "告警", "狀態", "併入事件"].map((h) => <th key={h} className="th">{h}</th>)}</tr>
              </thead>
              <tbody className="[&>tr:nth-child(odd)]:bg-tray">
                {[...shop.data.alarms].sort((a, b) => b.raisedAt - a.raisedAt).map((a) => (
                  <tr key={a.id}>
                    <td className="td tabular-nums">{timeOf(a.raisedAt)}</td>
                    <td className="td whitespace-nowrap">{siteName(a.siteId)}</td>
                    <td className="td whitespace-nowrap">{deviceOf(a.deviceId)?.name}</td>
                    <td className="td text-soft">{deviceOf(a.deviceId)?.brand}</td>
                    <td className="td font-medium whitespace-nowrap">{KIND[a.kind].label}</td>
                    <td className="td">
                      {a.clearedAt === null ? <Pill tone="pink">未恢復</Pill> : <Pill tone="green">{timeOf(a.clearedAt)} 恢復</Pill>}
                    </td>
                    <td className="td"><Link href={`?incident=${a.incidentId}`} className="link text-xs">{a.incidentId}</Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}
