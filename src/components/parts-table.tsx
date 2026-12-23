"use client";

import Link from "next/link";
import { useRestock, useShop } from "@/lib/api";
import { PageBar } from "./app-shell";
import { LoadState, Notice } from "./ui";

export function PartsTable() {
  const shop = useShop();
  const restock = useRestock();
  return (
    <main className="page">
      <PageBar title="零件庫存" hint="師傅確認備料後才會保留。" />
      <div className="grid gap-3">
        {restock.error && <Notice tone="alarm">{restock.error.message}</Notice>}
        {!shop.data ? (
          <LoadState error={shop.error} onRetry={() => shop.refetch()} label="庫存" />
        ) : (
          <ul className="group-list">
            {shop.data.stock.map((p) => {
              // 補足後仍要留著，值班人員才找得到要去哪一件放行。
              const waiting = shop.data.incidents.filter(
                (i) => i.status === "short" && i.parts.some((x) => x.sku === p.sku && x.kind === "must"),
              );
              const enough = waiting.some((i) => i.parts.some((x) => x.sku === p.sku && x.qty <= p.available));
              return (
                <li key={p.sku} className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium">{p.name}</p>
                      <p className="text-xs text-soft tabular-nums">{p.sku}・現有 {p.onHand}・已保留 {p.reserved}</p>
                    </div>
                    <p className="shrink-0 text-right">
                      <span className={`block text-2xl leading-tight font-semibold tabular-nums ${p.available === 0 ? "text-alarm" : ""}`}>{p.available}</span>
                      <span className="block text-[0.6875rem] text-soft">可用</span>
                    </p>
                    <button type="button" className="btn-quiet shrink-0 px-3" disabled={restock.isPending} onClick={() => restock.mutate(p.sku)} aria-label={`模擬補貨：${p.name} 加 1`}>
                      ＋1
                    </button>
                  </div>
                  {(p.heldBy.length > 0 || waiting.length > 0) && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-x-4 text-xs text-soft">
                      {p.heldBy.length > 0 && <span className="flex items-center gap-1.5">保留給<IncidentLinks ids={p.heldBy} /></span>}
                      {waiting.length > 0 && (
                        <span className="flex items-center gap-1.5">
                          等料<IncidentLinks ids={waiting.map((i) => i.id)} />
                          {enough && <span className="font-semibold text-calm">已補足</span>}
                        </span>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        )}
        <p className="px-1 text-xs text-soft">＋1 是展示用的模擬補貨。</p>
      </div>
    </main>
  );
}

function IncidentLinks({ ids }: { ids: string[] }) {
  return (
    <span className="flex flex-wrap gap-x-2">
      {ids.map((id) => <Link key={id} href={`?incident=${id}`} className="link min-h-8 text-xs">{id}</Link>)}
    </span>
  );
}
