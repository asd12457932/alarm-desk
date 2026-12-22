import { DEFAULT_PARTS, deviceOf, KIND, siteOf, technicianOf } from "./catalog";
import type { Alarm, AlarmKind, Incident, Part, PartNeed, Quantities, Shop } from "./types";

/** 違反業務規則。code 給程式判斷，message 直接給使用者看。 */
export class RuleError extends Error {
  constructor(
    public code: "NOT_FOUND" | "INVALID_STATE" | "INVALID_QTY" | "NOT_RECOVERED",
    message: string,
  ) {
    super(message);
  }
}

/* ---------- 告警合併 ---------- */

export const MERGE_WINDOW = 30 * 60_000;

/** 市電異常的根源是整個案場，通訊中斷的根源是閘道，其他都是設備自己。 */
export function rootOf(kind: AlarmKind, deviceId: string): string {
  const device = deviceOf(deviceId);
  if (!device) throw new RuleError("NOT_FOUND", `找不到設備 ${deviceId}。`);
  if (kind === "grid") return device.siteId;
  if (kind === "comm") return device.gatewayId ?? device.id;
  return device.id;
}

export const alarmsOf = (shop: Pick<Shop, "alarms">, incidentId: string) =>
  shop.alarms.filter((a) => a.incidentId === incidentId);

export const activeAlarms = (alarms: Alarm[]) => alarms.filter((a) => a.clearedAt === null);

/** 收進一則告警：同類、同根源、距離該事件最後一則不到 30 分鐘就併入，否則開新事件。 */
export function ingest(shop: Shop, input: { deviceId: string; kind: AlarmKind; at: number }): Shop {
  const { deviceId, kind, at } = input;
  const rootId = rootOf(kind, deviceId);
  const siteId = deviceOf(deviceId)!.siteId;
  const match = shop.incidents.find(
    (i) =>
      i.status !== "closed" &&
      i.kind === kind &&
      i.rootId === rootId &&
      at - Math.max(...alarmsOf(shop, i.id).map((a) => a.raisedAt)) <= MERGE_WINDOW,
  );
  const incidentId = match?.id ?? `E-${String(shop.nextIncident).padStart(3, "0")}`;
  const alarm: Alarm = { id: `AL-${shop.nextAlarm}`, siteId, deviceId, kind, raisedAt: at, clearedAt: null, incidentId };
  const opened: Incident = {
    id: incidentId,
    siteId,
    rootId,
    kind,
    status: "triage",
    technicianId: null,
    parts: [],
    reserved: {},
    used: null,
    log: [{ at, who: "系統", text: "收到告警，建立事件" }],
  };
  return {
    ...shop,
    alarms: [...shop.alarms, alarm],
    incidents: match ? shop.incidents : [...shop.incidents, opened],
    nextAlarm: shop.nextAlarm + 1,
    nextIncident: shop.nextIncident + (match ? 0 : 1),
  };
}

export function incidentTitle(incident: Incident, alarms: Alarm[]): string {
  const label = KIND[incident.kind].incident;
  if (incident.kind === "grid") return label;
  const devices = new Set(alarms.map((a) => a.deviceId));
  const only = devices.size === 1 ? deviceOf([...devices][0]) : undefined;
  return only ? `${only.name} ${label}` : `${devices.size} 台設備${label}`;
}

/** 用一句話說明為什麼併在一起，讓值班人員可以判斷合併對不對。 */
export function mergeReason(incident: Incident, alarms: Alarm[]): string {
  if (alarms.length === 1) return "只有一則告警，沒有合併。";
  const times = alarms.map((a) => a.raisedAt);
  const minutes = Math.max(1, Math.round((Math.max(...times) - Math.min(...times)) / 60_000));
  const why =
    incident.kind === "comm" ? "都經過同一台通訊閘道" : incident.kind === "grid" ? "都在同一個案場" : "都來自同一台設備";
  return `${alarms.length} 則告警在 ${minutes} 分鐘內發生，${why}，所以併成一件。`;
}

/** 同一台設備有多則告警時只算一次。 */
const kwOf = (alarms: Alarm[]) =>
  [...new Set(alarms.map((a) => a.deviceId))].reduce((sum, id) => sum + (deviceOf(id)?.kw ?? 0), 0);

export const stoppedKw = (alarms: Alarm[]) =>
  kwOf(activeAlarms(alarms).filter((a) => a.kind === "stop" || a.kind === "grid"));

export type Impact = { level: "loss" | "unknown" | "watch"; text: string };

/** 通訊中斷不等於停止發電，只能說狀態未知，不能算成損失。 */
export function impactOf(alarms: Alarm[]): Impact {
  const active = activeAlarms(alarms);
  if (active.length === 0) return { level: "watch", text: "告警已全部恢復" };
  const stopped = stoppedKw(active);
  if (stopped > 0) return { level: "loss", text: `停止發電 ${stopped} kW` };
  if (active.some((a) => a.kind === "comm")) return { level: "unknown", text: "發電狀態未知" };
  return { level: "watch", text: `仍在發電，受影響 ${kwOf(active)} kW` };
}

const IMPACT_ORDER = { loss: 0, unknown: 1, watch: 2 };

/** 正在損失發電的排最前面；同級的先來先處理。 */
export function byUrgency(shop: Pick<Shop, "alarms">) {
  const rank = (i: Incident) => IMPACT_ORDER[impactOf(alarmsOf(shop, i.id)).level];
  return (a: Incident, b: Incident) => rank(a) - rank(b) || a.log[0].at - b.log[0].at;
}

/* ---------- 庫存 ---------- */

export type StockLine = Part & { reserved: number; available: number; heldBy: string[] };

/** 已保留量一律由事件推算，不另外儲存，避免兩邊數字不一致。 */
export function stockLines(shop: Pick<Shop, "parts" | "incidents">): StockLine[] {
  return shop.parts.map((part) => {
    const holders = shop.incidents.filter((i) => (i.reserved[part.sku] ?? 0) > 0);
    const reserved = holders.reduce((sum, i) => sum + i.reserved[part.sku], 0);
    return { ...part, reserved, available: part.onHand - reserved, heldBy: holders.map((i) => i.id) };
  });
}

function validateParts(shop: Shop, parts: PartNeed[]) {
  if (new Set(parts.map((p) => p.sku)).size !== parts.length) {
    throw new RuleError("INVALID_QTY", "同一個零件不能重複列出，請合併數量。");
  }
  for (const p of parts) {
    if (!shop.parts.some((x) => x.sku === p.sku)) throw new RuleError("NOT_FOUND", `找不到零件 ${p.sku}。`);
    if (!Number.isInteger(p.qty) || p.qty < 1) throw new RuleError("INVALID_QTY", "零件數量至少是 1。");
  }
}

/** 必帶缺任何一項就完全不保留，避免缺料的事件卡住別人；備用有多少留多少。 */
function reserve(shop: Shop, parts: PartNeed[]): { status: "short" | "go"; reserved: Quantities } {
  const available = new Map(stockLines(shop).map((l) => [l.sku, l.available]));
  if (parts.some((p) => p.kind === "must" && (available.get(p.sku) ?? 0) < p.qty)) {
    return { status: "short", reserved: {} };
  }
  const reserved: Quantities = {};
  for (const p of parts) {
    const qty = Math.min(p.qty, available.get(p.sku) ?? 0);
    if (qty > 0) reserved[p.sku] = qty;
  }
  return { status: "go", reserved };
}

export function restock(shop: Shop, sku: string): Shop {
  if (!shop.parts.some((p) => p.sku === sku)) throw new RuleError("NOT_FOUND", `找不到零件 ${sku}。`);
  return { ...shop, parts: shop.parts.map((p) => (p.sku === sku ? { ...p, onHand: p.onHand + 1 } : p)) };
}

/* ---------- 事件流程 ---------- */

function find(shop: Shop, id: string, allowed: Incident["status"][], action: string): Incident {
  const incident = shop.incidents.find((i) => i.id === id);
  if (!incident) throw new RuleError("NOT_FOUND", `找不到事件 ${id}。`);
  if (!allowed.includes(incident.status)) {
    throw new RuleError("INVALID_STATE", `事件 ${id} 目前的狀態不能${action}，請重新整理後再試。`);
  }
  return incident;
}

function update(shop: Shop, incident: Incident, patch: Partial<Incident>, who: string, text: string, at: number): Shop {
  const next = { ...incident, ...patch, log: [...incident.log, { at, who, text }] };
  return { ...shop, incidents: shop.incidents.map((i) => (i.id === incident.id ? next : i)) };
}

const DESK = "值班人員";
const nameOf = (id: string | null) => technicianOf(id)?.name ?? "師傅";

/** 先不派人：一定要寫下原因，之後才知道當初為什麼這樣判斷。 */
export function hold(shop: Shop, id: string, note: string, at: number): Shop {
  const incident = find(shop, id, ["triage"], "改成先不派人");
  return update(shop, incident, { status: "holding" }, DESK, `先不派人：${note}`, at);
}

/** 派給師傅後先進入備料，清單由師傅確認，還不能出發。 */
export function assign(shop: Shop, id: string, technicianId: string, at: number): Shop {
  const incident = find(shop, id, ["triage", "holding"], "派工");
  if (!technicianOf(technicianId)) throw new RuleError("NOT_FOUND", "找不到這位師傅。");
  return update(
    shop,
    incident,
    { status: "prep", technicianId, parts: DEFAULT_PARTS[incident.kind], used: null },
    DESK,
    `派給${nameOf(technicianId)}，等師傅確認備料`,
    at,
  );
}

export function confirmParts(shop: Shop, id: string, parts: PartNeed[], at: number): Shop {
  const incident = find(shop, id, ["prep", "short"], "確認備料");
  validateParts(shop, parts);
  const result = reserve(shop, parts);
  const text = result.status === "go" ? "確認備料，零件已保留，可以出發" : "確認備料，必帶零件不足，還不能出發";
  return update(shop, incident, { ...result, parts }, nameOf(incident.technicianId), text, at);
}

export function recheck(shop: Shop, id: string, at: number): Shop {
  const incident = find(shop, id, ["short"], "重新檢查庫存");
  const result = reserve(shop, incident.parts);
  if (result.status === "short") return shop;
  return update(shop, incident, result, DESK, "補貨後零件已保留，可以出發", at);
}

export function complete(shop: Shop, id: string, used: Quantities, note: string, at: number): Shop {
  const incident = find(shop, id, ["go"], "回報完工");
  for (const [sku, qty] of Object.entries(used)) {
    if (!Number.isInteger(qty) || qty < 0 || qty > (incident.reserved[sku] ?? 0)) {
      throw new RuleError("INVALID_QTY", "實際用量不能超過帶出門的數量。");
    }
  }
  const next = update(
    shop,
    incident,
    { status: "verifying", reserved: {}, used },
    nameOf(incident.technicianId),
    `回報完工：${note}`,
    at,
  );
  return { ...next, parts: next.parts.map((p) => ({ ...p, onHand: p.onHand - (used[p.sku] ?? 0) })) };
}

/** 師傅說修好了不算，告警真的恢復才能結案。 */
export function close(shop: Shop, id: string, at: number): Shop {
  const incident = find(shop, id, ["holding", "verifying"], "結案");
  const left = activeAlarms(alarmsOf(shop, id)).length;
  if (left > 0) throw new RuleError("NOT_RECOVERED", `還有 ${left} 則告警沒有恢復，不能結案。`);
  return update(shop, incident, { status: "closed" }, DESK, "告警已全部恢復，結案", at);
}

export function reopen(shop: Shop, id: string, at: number): Shop {
  const incident = find(shop, id, ["verifying"], "退回重新判斷");
  return update(
    shop,
    incident,
    { status: "triage", technicianId: null, parts: [] },
    DESK,
    "告警沒有恢復，退回重新判斷",
    at,
  );
}

/** 展示用：模擬監控系統回報該事件的告警全部恢復。 */
export function recover(shop: Shop, id: string, at: number): Shop {
  const incident = shop.incidents.find((i) => i.id === id);
  if (!incident) throw new RuleError("NOT_FOUND", `找不到事件 ${id}。`);
  if (activeAlarms(alarmsOf(shop, id)).length === 0) return shop;
  const next = {
    ...shop,
    alarms: shop.alarms.map((a) => (a.incidentId === id && a.clearedAt === null ? { ...a, clearedAt: at } : a)),
  };
  return update(next, incident, {}, "系統", "告警全部恢復", at);
}

export const siteName = (id: string) => siteOf(id)?.name ?? id;
