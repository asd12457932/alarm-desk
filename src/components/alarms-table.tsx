"use client";

import Link from "next/link";
import { deviceOf, KIND } from "@/domain/catalog";
import { siteName } from "@/domain/rules";
import { useShop } from "@/lib/api";
import { Chevron, PageBar } from "./app-shell";
import { LoadState, timeOf } from "./ui";

export function AlarmsTable() {
  const shop = useShop();
  return (
    <main className="page">
      <PageBar title="原始告警" hint="每一則都保留，可以回頭檢查合併得對不對。" />
      {!shop.data ? (
        <LoadState error={shop.error} onRetry={() => shop.refetch()} label="告警" />
      ) : (
        <ul className="group-list">
          {[...shop.data.alarms].sort((a, b) => b.raisedAt - a.raisedAt).map((a) => {
            const device = deviceOf(a.deviceId);
            const active = a.clearedAt === null;
            return (
              <li key={a.id}>
                <Link href={`?incident=${a.incidentId}`} className="row active:bg-tray">
                  <span aria-hidden className={`h-8 w-1.5 shrink-0 rounded-full border-[1.5px] ${active ? "border-alarm bg-alarm" : "border-calm"}`} />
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
      )}
    </main>
  );
}
