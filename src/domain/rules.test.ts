import { describe, expect, it } from "vitest";
import {
  alarmsOf, assign, byUrgency, close, complete, confirmParts, hold, impactOf, incidentTitle, ingest, mergeReason,
  recheck, recover, reopen, restock, RuleError, stockLines,
} from "./rules";
import { addGridBurst, seedShop } from "./seed";
import type { Shop } from "./types";

const NOW = 1_800_000_000_000;
const MIN = 60_000;
const start = () => seedShop(NOW);
const byKind = (shop: Shop, kind: string) => shop.incidents.find((i) => i.kind === kind)!;
const stock = (shop: Shop, sku: string) => stockLines(shop).find((l) => l.sku === sku)!;
const codeOf = (run: () => unknown) => {
  try {
    run();
  } catch (e) {
    return e instanceof RuleError ? e.code : e;
  }
};

describe("告警合併", () => {
  it("閘道與底下設備的 5 則斷線告警併成一件，並說明原因", () => {
    const shop = start();
    const comm = byKind(shop, "comm");
    const alarms = alarmsOf(shop, comm.id);
    expect(alarms).toHaveLength(5);
    expect(incidentTitle(comm, alarms)).toBe("5 台設備通訊中斷");
    expect(mergeReason(comm, alarms)).toContain("同一台通訊閘道");
    expect(shop.alarms).toHaveLength(9);
    expect(shop.incidents).toHaveLength(4);
  });

  it("超過 30 分鐘、不同設備或不同類別都不合併", () => {
    const shop = start();
    const add = (deviceId: string, kind: "temp" | "stop", at: number) => ingest(shop, { deviceId, kind, at }).incidents.length;
    expect(add("S1-INV2", "temp", NOW - 81 * MIN + 30 * MIN)).toBe(4);
    expect(add("S1-INV2", "temp", NOW - 81 * MIN + 31 * MIN)).toBe(5);
    expect(add("S1-INV1", "temp", NOW - 80 * MIN)).toBe(5);
    expect(add("S1-INV2", "stop", NOW - 80 * MIN)).toBe(5);
  });

  it("市電異常以案場合併；結案後的新告警另開事件", () => {
    let shop = addGridBurst(start(), NOW);
    const grid = byKind(shop, "grid");
    expect(alarmsOf(shop, grid.id)).toHaveLength(2);
    shop = close(recover(hold(shop, grid.id, "台電停電", NOW), grid.id, NOW), grid.id, NOW);
    shop = ingest(shop, { deviceId: "S3-INV1", kind: "grid", at: NOW + MIN });
    expect(shop.incidents.filter((i) => i.kind === "grid")).toHaveLength(2);
  });

  it("通訊中斷只能說狀態未知，不能算成停止發電", () => {
    const shop = start();
    expect(impactOf(alarmsOf(shop, byKind(shop, "comm").id)).text).toBe("發電狀態未知");
    expect(impactOf(alarmsOf(shop, byKind(shop, "stop").id)).text).toBe("停止發電 50 kW");
    expect([...shop.incidents].sort(byUrgency(shop)).map((i) => i.kind)).toEqual(["stop", "comm", "temp", "low"]);
  });
});

describe("備料與出發", () => {
  it("派工後要等師傅確認備料，才會保留庫存並可以出發", () => {
    let shop = start();
    const id = byKind(shop, "stop").id;
    shop = assign(shop, id, "tech-lin", NOW);
    expect(byKind(shop, "stop").status).toBe("prep");
    expect(stock(shop, "FUSE-DC").reserved).toBe(0);
    expect(codeOf(() => complete(shop, id, {}, "x", NOW))).toBe("INVALID_STATE");

    shop = confirmParts(shop, id, [{ sku: "FUSE-DC", qty: 3, kind: "must" }, { sku: "SPD-DC", qty: 2, kind: "spare" }], NOW);
    expect(byKind(shop, "stop").status).toBe("go");
    // 備用只有 1 個，留 1 個，不擋出發。
    expect(byKind(shop, "stop").reserved).toEqual({ "FUSE-DC": 3, "SPD-DC": 1 });
  });

  it("必帶缺料時完全不保留；補貨後重新檢查才放行", () => {
    let shop = start();
    const id = byKind(shop, "temp").id;
    shop = assign(shop, id, "tech-lin", NOW);
    shop = confirmParts(shop, id, [{ sku: "FAN-INV", qty: 1, kind: "must" }, { sku: "MC4", qty: 1, kind: "spare" }], NOW);
    expect(byKind(shop, "temp")).toMatchObject({ status: "short", reserved: {} });
    expect(byKind(recheck(shop, id, NOW), "temp").status).toBe("short");
    shop = recheck(restock(shop, "FAN-INV"), id, NOW);
    expect(byKind(shop, "temp").status).toBe("go");
  });

  it("拒絕重複、未知與不合理的零件", () => {
    let shop = start();
    const id = byKind(shop, "stop").id;
    shop = assign(shop, id, "tech-lin", NOW);
    const confirm = (sku: string, qty: number, times = 1) =>
      codeOf(() => confirmParts(shop, id, Array(times).fill({ sku, qty, kind: "must" }), NOW));
    expect(confirm("HACK", 1)).toBe("NOT_FOUND");
    expect(confirm("MC4", 0)).toBe("INVALID_QTY");
    expect(confirm("MC4", 1, 2)).toBe("INVALID_QTY");
  });
});

describe("結案", () => {
  const finished = () => {
    let shop = start();
    const id = byKind(shop, "stop").id;
    shop = assign(shop, id, "tech-lin", NOW);
    shop = confirmParts(shop, id, [{ sku: "FUSE-DC", qty: 2, kind: "must" }], NOW);
    return { shop, id };
  };

  it("用量不能超過帶出數量，沒用到的退回庫存", () => {
    const { shop, id } = finished();
    expect(codeOf(() => complete(shop, id, { "FUSE-DC": 3 }, "x", NOW))).toBe("INVALID_QTY");
    const done = complete(shop, id, { "FUSE-DC": 1 }, "換一顆", NOW);
    expect(stock(done, "FUSE-DC")).toMatchObject({ onHand: 5, reserved: 0, available: 5 });
  });

  it("師傅回報完工但告警沒恢復，不能結案；恢復後才可以", () => {
    const { shop, id } = finished();
    const done = complete(shop, id, {}, "已更換", NOW);
    expect(codeOf(() => close(done, id, NOW))).toBe("NOT_RECOVERED");
    expect(byKind(reopen(done, id, NOW), "stop").status).toBe("triage");
    expect(byKind(close(recover(done, id, NOW), id, NOW), "stop").status).toBe("closed");
  });
});
