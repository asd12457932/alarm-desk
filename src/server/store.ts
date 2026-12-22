import { alarmsOf, stockLines, type StockLine } from "@/domain/rules";
import { seedShop } from "@/domain/seed";
import type { Alarm, Incident, Shop } from "@/domain/types";
import { HttpError, type Actor } from "./http";

// 記憶體資料，重啟即還原。掛在 globalThis 是為了讓開發模式熱更新時不遺失。
const holder = globalThis as unknown as { __alarmDesk?: Shop };

export const getShop = (): Shop => (holder.__alarmDesk ??= seedShop(Date.now()));
export const setShop = (shop: Shop) => void (holder.__alarmDesk = shop);

export type ShopView = { now: number; incidents: Incident[]; alarms: Alarm[]; stock: StockLine[] };

/** 師傅只拿得到派給自己的事件與告警，也看不到零件被哪些事件保留。 */
export function viewFor(actor: Actor): ShopView {
  const shop = getShop();
  const stock = stockLines(shop);
  const now = Date.now();
  if (actor.role === "dispatcher") return { now, incidents: shop.incidents, alarms: shop.alarms, stock };
  const incidents = shop.incidents.filter((i) => i.technicianId === actor.id);
  return {
    now,
    incidents,
    alarms: incidents.flatMap((i) => alarmsOf(shop, i.id)),
    stock: stock.map((l) => ({ ...l, heldBy: [] })),
  };
}

/** 別人的事件回 404，不透露它是否存在。 */
export function findOwn(actor: Actor, id: string): Incident {
  const incident = viewFor(actor).incidents.find((i) => i.id === id);
  if (!incident) throw new HttpError(404, "NOT_FOUND", `找不到事件 ${id}。`);
  return incident;
}
