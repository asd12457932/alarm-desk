// 對執行中的服務實測防護。會先還原示範資料，結束後再還原一次。
// 用法：pnpm check:security（預設 http://localhost:3000，可用 BASE_URL 指定本機其他連接埠）
const BASE = process.env.BASE_URL ?? "http://localhost:3000";
if (!["localhost", "127.0.0.1"].includes(new URL(BASE).hostname)) {
  console.error("只能對本機執行。");
  process.exit(1);
}

async function call(user, path, body) {
  const res = await fetch(`${BASE}/api/${path}`, {
    method: body === undefined ? "GET" : "POST",
    headers: { "content-type": "application/json", ...(user && { "x-demo-user": user }) },
    body: body === undefined ? undefined : typeof body === "string" ? body : JSON.stringify(body),
  });
  return { status: res.status, json: await res.json().catch(() => null) };
}

let failed = 0;
function check(name, ok, actual) {
  if (!ok) failed++;
  console.log(`${ok ? "通過" : "失敗"}｜${name}｜實際：${actual}`);
}
const expectStatus = (name, r, status) => check(name, r.status === status, r.status);
const must = (sku, qty = 1) => ({ sku, qty, kind: "must" });
const DESK = "dispatcher", LIN = "tech-lin", CHEN = "tech-chen";

await call(DESK, "reset", {});
const { json: view } = await call(DESK, "shop");
const [temp, stop, comm, low] = ["temp", "stop", "comm", "low"].map((k) => view.incidents.find((i) => i.kind === k).id);
const act = (user, id, body) => call(user, `incidents/${id}`, body);

expectStatus("沒有身分不能讀取資料", await call(null, "shop"), 401);
await act(DESK, stop, { type: "assign", technicianId: LIN });
let r = await call(CHEN, "shop");
check("師傅看不到別人的事件與告警", r.json.incidents.length + r.json.alarms.length === 0, `${r.json.incidents.length} 件、${r.json.alarms.length} 則`);
expectStatus("師傅不能替別人確認備料", await act(CHEN, stop, { type: "confirm", parts: [] }), 404);
expectStatus("師傅不能讀別人事件的 AI 整理", await call(CHEN, "assist", { incidentId: stop }), 404);
expectStatus("師傅不能自己結案", await act(LIN, stop, { type: "close" }), 403);
expectStatus("師傅不能調整庫存", await call(LIN, "parts", { sku: "MC4" }), 403);
expectStatus("值班人員不能代替師傅確認備料", await act(DESK, stop, { type: "confirm", parts: [] }), 403);
expectStatus("還沒確認備料不能回報完工", await act(LIN, stop, { type: "complete", used: {}, note: "已完成" }), 409);
expectStatus("未知料號會被拒絕", await act(LIN, stop, { type: "confirm", parts: [must("HACK-1")] }), 404);
expectStatus("異常數量會被拒絕", await act(LIN, stop, { type: "confirm", parts: [must("MC4", 9999)] }), 422);
await act(LIN, stop, { type: "confirm", parts: [must("FUSE-DC", 2)] });
expectStatus("用量不能超過帶出數量", await act(LIN, stop, { type: "complete", used: { "FUSE-DC": 9 }, note: "已完成" }), 422);
await act(LIN, stop, { type: "complete", used: { "FUSE-DC": 1 }, note: "已更換" });
expectStatus("告警沒恢復不能結案", await act(DESK, stop, { type: "close" }), 409);
expectStatus("過長的說明會被拒絕", await act(DESK, temp, { type: "hold", note: "長".repeat(201) }), 422);
r = await act(DESK, temp, "{壞掉的 JSON");
check("格式錯誤不會洩漏內部細節", r.status === 400 && !/at |node_modules/.test(JSON.stringify(r.json)), r.status);
r = await call(DESK, "assist", { incidentId: comm });
check("AI 結果只有原因與依據，沒有任何操作指令", Object.keys(r.json).sort().join() === "causes,recordCount", Object.keys(r.json).join("、"));

// 三件事件同時搶唯一一個閘道電源
const ids = [temp, comm, low];
for (const id of ids) await act(DESK, id, { type: "assign", technicianId: LIN });
const race = await Promise.all(ids.map((id) => act(LIN, id, { type: "confirm", parts: [must("GW-PSU")] })));
const go = race.filter((x) => x.json.status === "go").length;
check("三件事件同時搶一個零件，只有一件可出發", go === 1, `${go} 件`);

await call(DESK, "reset", {});
console.log(failed ? `\n${failed} 項失敗` : "\n全部通過");
process.exit(failed ? 1 : 0);
