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
      <div className="mt-4 grid gap-3">
        {restock.error && <Notice tone="alarm">{restock.error.message}</Notice>}
        {!shop.data ? (
          <LoadState error={shop.error} onRetry={() => shop.refetch()} label="庫存" />
        ) : (
          <div className="panel">
            <table className="w-full text-sm">
              <thead>
                <tr>
                  <th className="th max-sm:hidden">料號</th>
                  <th className="th">零件</th>
                  <th className="th text-right">可用</th>
                  <th className="th text-right max-sm:hidden">已保留</th>
                  <th className="th text-right max-sm:hidden">現有</th>
                  <th className="th max-sm:hidden">保留給</th>
                  <th className="th">等料事件</th>
                  <th className="th text-right">展示用</th>
                </tr>
              </thead>
              <tbody className="[&>tr:nth-child(odd)]:bg-tray">
                {shop.data.stock.map((p) => {
                  // 補足後仍要留著，值班人員才找得到要去哪一件放行。
                  const waiting = shop.data.incidents.filter(
                    (i) => i.status === "short" && i.parts.some((x) => x.sku === p.sku && x.kind === "must"),
                  );
                  const enough = waiting.some((i) => i.parts.some((x) => x.sku === p.sku && x.qty <= p.available));
                  return (
                    <tr key={p.sku}>
                      <td className="td text-xs text-soft max-sm:hidden">{p.sku}</td>
                      <td className="td font-medium">{p.name}</td>
                      <td className={`td text-right font-medium tabular-nums ${p.available === 0 ? "text-alarm" : ""}`}>{p.available}</td>
                      <td className="td text-right tabular-nums max-sm:hidden">{p.reserved}</td>
                      <td className="td text-right tabular-nums max-sm:hidden">{p.onHand}</td>
                      <td className="td max-sm:hidden"><IncidentLinks ids={p.heldBy} /></td>
                      <td className="td">
                        <IncidentLinks ids={waiting.map((i) => i.id)} />
                        {enough && <span className="text-xs font-medium text-calm">已補足</span>}
                      </td>
                      <td className="td text-right">
                        <button type="button" className="link whitespace-nowrap" disabled={restock.isPending} onClick={() => restock.mutate(p.sku)} aria-label={`模擬補貨：${p.name} 加 1`}>
                          補貨 ＋1
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </main>
  );
}

function IncidentLinks({ ids }: { ids: string[] }) {
  if (ids.length === 0) return <span className="text-soft">—</span>;
  return (
    <span className="flex flex-wrap gap-x-3">
      {ids.map((id) => <Link key={id} href={`?incident=${id}`} className="link text-xs">{id}</Link>)}
    </span>
  );
}
