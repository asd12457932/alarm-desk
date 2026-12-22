export type AlarmKind = "comm" | "grid" | "stop" | "temp" | "low";

export type Site = { id: string; name: string; address: string; contact: string; kw: number };

export type Device = {
  id: string;
  siteId: string;
  name: string;
  brand: string;
  kw: number;
  /** 上游通訊設備；閘道本身為 null。 */
  gatewayId: string | null;
};

export type Alarm = {
  id: string;
  siteId: string;
  deviceId: string;
  kind: AlarmKind;
  /** 毫秒時間戳記。 */
  raisedAt: number;
  clearedAt: number | null;
  incidentId: string;
};

export type Part = { sku: string; name: string; onHand: number };
export type PartKind = "must" | "spare";
export type PartNeed = { sku: string; qty: number; kind: PartKind };
export type Quantities = Record<string, number>;

/**
 * triage 待判斷 → holding 先不派人／prep 待師傅確認備料 → short 缺料 → go 可出發
 * → verifying 待恢復 → closed 已結案
 */
export type IncidentStatus = "triage" | "holding" | "prep" | "short" | "go" | "verifying" | "closed";

export type LogEntry = { at: number; who: string; text: string };

export type Incident = {
  id: string;
  siteId: string;
  /** 合併依據：同一個根源才會併在一起。 */
  rootId: string;
  kind: AlarmKind;
  status: IncidentStatus;
  technicianId: string | null;
  parts: PartNeed[];
  /** 已保留數量；只有 go 狀態會有值。 */
  reserved: Quantities;
  used: Quantities | null;
  log: LogEntry[];
};

export type Technician = { id: string; name: string };

/** 過去的維修紀錄。內容是師傅自由書寫的文字，視為不可信輸入。 */
export type RepairRecord = { id: string; kind: AlarmKind; date: string; text: string };

export type Shop = {
  alarms: Alarm[];
  incidents: Incident[];
  parts: Part[];
  nextAlarm: number;
  nextIncident: number;
};
