"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { Assist } from "@/domain/assist";
import type { IncidentStatus } from "@/domain/types";
import type { ShopView } from "@/server/store";
import type { Action, SimulateInput } from "./schemas";

export const DISPATCHER = "dispatcher";

async function call<T>(user: string, path: string, body?: unknown): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api/${path}`, {
      method: body === undefined ? "GET" : "POST",
      headers: { "x-demo-user": user, "content-type": "application/json" },
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: AbortSignal.timeout(10_000),
    });
  } catch {
    throw new Error("連不上伺服器，請確認網路後重試。");
  }
  const json = await res.json().catch(() => null);
  if (!res.ok) throw new Error(json?.error?.message ?? "系統發生問題，請稍後再試。");
  return json as T;
}

/** 告警會自己進來，所以固定每 15 秒重新讀取。 */
export const useShop = (user = DISPATCHER) =>
  useQuery({ queryKey: ["shop", user], queryFn: () => call<ShopView>(user, "shop"), refetchInterval: 15_000 });

/** 不做樂觀更新：先顯示「可以出發」再收回，會讓師傅白跑。 */
function useShopMutation<V, R>(fn: (v: V) => Promise<R>) {
  const client = useQueryClient();
  return useMutation({ mutationFn: fn, onSettled: () => client.invalidateQueries({ queryKey: ["shop"] }) });
}

export const useAction = (id: string, user = DISPATCHER) =>
  useShopMutation((action: Action) =>
    call<{ status: IncidentStatus }>(user, `incidents/${encodeURIComponent(id)}`, action),
  );
/** 看板拖拉用：同一個 hook 可以對不同事件送動作。 */
export const useMove = () =>
  useShopMutation(({ id, action }: { id: string; action: Action }) =>
    call<{ status: IncidentStatus }>(DISPATCHER, `incidents/${encodeURIComponent(id)}`, action),
  );
export const useRestock = () => useShopMutation((sku: string) => call(DISPATCHER, "parts", { sku }));
export const useSimulate = () => useShopMutation((v: SimulateInput) => call(DISPATCHER, "simulate", v));
export function useReset() {
  const client = useQueryClient();
  return useShopMutation(async () => {
    await call(DISPATCHER, "reset", {});
    client.removeQueries({ queryKey: ["assist"] });
  });
}

/** 按下按鈕才整理；結果會留著，關掉事件再打開不用重跑。 */
export const useAssist = (incidentId: string, user: string, simulateFailure: boolean) =>
  useQuery({
    queryKey: ["assist", incidentId, user],
    queryFn: () => call<Assist>(user, "assist", { incidentId, simulateFailure }),
    enabled: false,
    retry: false,
  });
