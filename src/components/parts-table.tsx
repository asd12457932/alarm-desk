"use client";

import Link from "next/link";
import { useRestock, useShop } from "@/lib/api";
import type { ShopView } from "@/server/store";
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
          <>
          <ul className="group-list lg:hidden">
            {shop.data.stock.map((p) => {
              const { waiting, enough } = waitingFor(shop.data, p.sku);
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
          <DesktopTable data={shop.data} restock={restock} />
          </>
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

/** 補足後仍要留著，值班人員才找得到要去哪一件放行。 */
function waitingFor(data: ShopView, sku: string) {
  const waiting = data.incidents.filter((i) => i.status === "short" && i.parts.some((x) => x.sku === sku && x.kind === "must"));
  const available = data.stock.find((p) => p.sku === sku)?.available ?? 0;
  const enough = waiting.some((i) => i.parts.some((x) => x.sku === sku && x.qty <= available));
  return { waiting, enough };
}

function DesktopTable({ data, restock }: { data: ShopView; restock: ReturnType<typeof useRestock> }) {
  return (
    <div className="hidden overflow-hidden rounded-2xl bg-white lg:block">
      <table className="w-full text-sm">
        <thead className="border-b border-rule text-left text-xs text-soft">
          <tr>
            <th scope="col" className="py-3 pr-3 pl-5 font-medium">零件</th>
            <th scope="col" className="px-3 text-right font-medium">現有</th>
            <th scope="col" className="px-3 text-right font-medium">已保留</th>
            <th scope="col" className="px-3 text-right font-medium">可用</th>
            <th scope="col" className="px-3 font-medium">保留給</th>
            <th scope="col" className="px-3 font-medium">等料</th>
            <th scope="col" className="py-3 pr-5 pl-3 text-right font-medium"><span className="sr-only">補貨</span></th>
          </tr>
        </thead>
        <tbody className="divide-y divide-rule">
          {data.stock.map((p) => {
            const { waiting, enough } = waitingFor(data, p.sku);
            return (
              <tr key={p.sku} className="hover:bg-tray">
                <td className="py-2.5 pr-3 pl-5">
                  <p className="font-medium">{p.name}</p>
                  <p className="text-xs text-soft tabular-nums">{p.sku}</p>
                </td>
                <td className="px-3 text-right tabular-nums">{p.onHand}</td>
                <td className="px-3 text-right tabular-nums">{p.reserved}</td>
                <td className={`px-3 text-right text-lg font-semibold tabular-nums ${p.available === 0 ? "text-alarm" : ""}`}>{p.available}</td>
                <td className="px-3">{p.heldBy.length > 0 ? <IncidentLinks ids={p.heldBy} /> : <span className="text-soft">—</span>}</td>
                <td className="px-3">
                  {waiting.length > 0 ? (
                    <span className="flex items-center gap-2">
                      <IncidentLinks ids={waiting.map((i) => i.id)} />
                      {enough && <span className="text-xs font-semibold text-calm">已補足</span>}
                    </span>
                  ) : <span className="text-soft">—</span>}
                </td>
                <td className="py-1.5 pr-5 pl-3 text-right">
                  <button type="button" className="btn-quiet min-h-9 px-3" disabled={restock.isPending} onClick={() => restock.mutate(p.sku)} aria-label={`模擬補貨：${p.name} 加 1`}>＋1</button>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
