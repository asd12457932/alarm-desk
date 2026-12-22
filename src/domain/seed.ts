import { ingest } from "./rules";
import type { AlarmKind, Shop } from "./types";

type Burst = { deviceId: string; kind: AlarmKind; minutesAgo: number }[];

/** 北埔物流倉：閘道和 4 台變流器幾乎同時斷線，5 則告警其實是同一件事。 */
const INITIAL: Burst = [
  { deviceId: "S1-INV2", kind: "temp", minutesAgo: 96 },
  { deviceId: "S1-INV2", kind: "temp", minutesAgo: 81 },
  { deviceId: "S3-INV1", kind: "stop", minutesAgo: 52 },
  { deviceId: "S2-INV1", kind: "comm", minutesAgo: 24 },
  { deviceId: "S2-INV2", kind: "comm", minutesAgo: 24 },
  { deviceId: "S2-GW", kind: "comm", minutesAgo: 23 },
  { deviceId: "S2-INV3", kind: "comm", minutesAgo: 22 },
  { deviceId: "S2-INV4", kind: "comm", minutesAgo: 21 },
  { deviceId: "S1-INV3", kind: "low", minutesAgo: 9 },
];

/** 展示用：禾田畜舍整場市電異常。 */
const GRID: Burst = [
  { deviceId: "S3-INV1", kind: "grid", minutesAgo: 1 },
  { deviceId: "S3-INV2", kind: "grid", minutesAgo: 0 },
];

const play = (shop: Shop, burst: Burst, now: number) =>
  burst.reduce((s, b) => ingest(s, { deviceId: b.deviceId, kind: b.kind, at: now - b.minutesAgo * 60_000 }), shop);

export const addGridBurst = (shop: Shop, now: number) => play(shop, GRID, now);

export function seedShop(now: number): Shop {
  return play(
    {
      alarms: [],
      incidents: [],
      nextAlarm: 1001,
      nextIncident: 1,
      parts: [
        { sku: "GW-PSU", name: "閘道電源供應器", onHand: 1 },
        { sku: "RJ-CBL", name: "通訊線", onHand: 4 },
        { sku: "FAN-INV", name: "變流器風扇", onHand: 0 },
        { sku: "FUSE-DC", name: "直流保險絲", onHand: 6 },
        { sku: "FUSE-AC", name: "交流保險絲", onHand: 4 },
        { sku: "SPD-DC", name: "突波保護器", onHand: 1 },
        { sku: "MC4", name: "MC4 接頭", onHand: 8 },
      ],
    },
    INITIAL,
    now,
  );
}
