import type { AlarmKind, Device, PartNeed, RepairRecord, Site, Technician } from "./types";

// 案場、設備、品牌、人名、電話與維修紀錄全部為虛構。

export const TECHNICIANS: Technician[] = [
  { id: "tech-lin", name: "林師傅" },
  { id: "tech-chen", name: "陳師傅" },
];

export const SITES: Site[] = [
  { id: "S1", name: "晴川國小屋頂", address: "示範市晴川路 1 號", contact: "0900-000-001", kw: 150 },
  { id: "S2", name: "北埔物流倉", address: "示範市倉儲二路 20 號", contact: "0900-000-002", kw: 200 },
  { id: "S3", name: "禾田畜舍", address: "示範縣禾田村 8 號", contact: "0900-000-003", kw: 100 },
];

const inverter = (siteId: string, n: number, brand: string, gatewayId: string): Device => ({
  id: `${siteId}-INV${n}`,
  siteId,
  name: `變流器 ${n}`,
  brand,
  kw: 50,
  gatewayId,
});
const gateway = (siteId: string): Device => ({
  id: `${siteId}-GW`,
  siteId,
  name: "通訊閘道",
  brand: "聯訊",
  kw: 0,
  gatewayId: null,
});

export const DEVICES: Device[] = [
  gateway("S1"),
  inverter("S1", 1, "曜能", "S1-GW"),
  inverter("S1", 2, "曜能", "S1-GW"),
  inverter("S1", 3, "日和", "S1-GW"),
  gateway("S2"),
  inverter("S2", 1, "日和", "S2-GW"),
  inverter("S2", 2, "日和", "S2-GW"),
  inverter("S2", 3, "日和", "S2-GW"),
  inverter("S2", 4, "曜能", "S2-GW"),
  gateway("S3"),
  inverter("S3", 1, "拓光", "S3-GW"),
  inverter("S3", 2, "拓光", "S3-GW"),
];

export const KIND: Record<AlarmKind, { label: string; incident: string }> = {
  comm: { label: "通訊中斷", incident: "通訊中斷" },
  grid: { label: "市電異常", incident: "市電異常，全場停機" },
  stop: { label: "停止發電", incident: "停止發電" },
  temp: { label: "溫度過高", incident: "溫度過高" },
  low: { label: "發電量偏低", incident: "發電量偏低" },
};

/** 維運商自己訂的備料規則，只當師傅確認時的起點。 */
export const DEFAULT_PARTS: Record<AlarmKind, PartNeed[]> = {
  comm: [
    { sku: "GW-PSU", qty: 1, kind: "must" },
    { sku: "RJ-CBL", qty: 1, kind: "spare" },
  ],
  grid: [{ sku: "FUSE-AC", qty: 2, kind: "must" }],
  stop: [
    { sku: "FUSE-DC", qty: 2, kind: "must" },
    { sku: "SPD-DC", qty: 1, kind: "spare" },
  ],
  temp: [{ sku: "FAN-INV", qty: 1, kind: "must" }],
  low: [
    { sku: "MC4", qty: 2, kind: "must" },
    { sku: "FUSE-DC", qty: 1, kind: "spare" },
  ],
};

export const RECORDS: RepairRecord[] = [
  { id: "R-101", kind: "comm", date: "2026-03-12", text: "整場斷線，電話請現場人員把閘道斷電重開就回來了，沒有派人。" },
  { id: "R-118", kind: "comm", date: "2026-06-02", text: "到場發現閘道電源供應器燒掉，換新後四台都上線。" },
  { id: "R-126", kind: "comm", date: "2026-08-21", text: "業主換了網路設備，請他們重開閘道後恢復。" },
  { id: "R-107", kind: "temp", date: "2026-04-18", text: "散熱風扇卡住不轉，換風扇，順便清掉濾網灰塵。" },
  { id: "R-121", kind: "temp", date: "2026-07-09", text: "濾網塞滿灰，清完溫度就下來了，風扇正常。" },
  { id: "R-111", kind: "stop", date: "2026-05-06", text: "直流保險絲熔斷兩顆，更換後恢復發電。" },
  { id: "R-123", kind: "stop", date: "2026-08-01", text: "雷雨後停機，突波保護器損壞，換掉就正常。" },
  { id: "R-115", kind: "low", date: "2026-05-25", text: "第三串接頭燒熔，重做 MC4 接頭。" },
  { id: "R-129", kind: "low", date: "2026-09-14", text: "旁邊的樹長高遮到下午的日照，已請業主修剪。" },
];

export const siteOf = (id: string) => SITES.find((s) => s.id === id);
export const deviceOf = (id: string) => DEVICES.find((d) => d.id === id);
export const technicianOf = (id: string | null) => TECHNICIANS.find((t) => t.id === id);
