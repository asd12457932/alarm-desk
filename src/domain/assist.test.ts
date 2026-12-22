import { describe, expect, it } from "vitest";
import { mockModel, sanitizeAssist } from "./assist";
import { RECORDS } from "./catalog";

const comm = RECORDS.filter((r) => r.kind === "comm");

describe("AI 整理結果", () => {
  it("依有依據的紀錄數量排序，並附上原文", () => {
    const result = sanitizeAssist(mockModel(comm), comm);
    expect(result.recordCount).toBe(3);
    expect(result.causes[0]).toMatchObject({ title: "閘道當機或網路變動" });
    expect(result.causes[0].evidence.map((e) => e.recordId)).toEqual(["R-101", "R-126"]);
  });

  it("丟棄捏造的引用、不存在的紀錄與沒有依據的原因", () => {
    const result = sanitizeAssist(
      {
        causes: [
          { title: "捏造", check: "x", evidence: [{ recordId: "R-101", quote: "變流器爆炸" }] },
          { title: "不存在", check: "x", evidence: [{ recordId: "R-999", quote: "重開" }] },
          { title: "沒有依據", check: "x", evidence: [] },
          { title: "有效", check: "x", evidence: [{ recordId: "R-101", quote: "斷電重開" }, { recordId: "R-1", quote: "假的" }] },
        ],
      },
      comm,
    );
    expect(result.causes).toEqual([{ title: "有效", check: "x", evidence: [{ recordId: "R-101", quote: "斷電重開" }] }]);
  });

  it("格式錯誤就回傳空結果，不會多帶出其他欄位", () => {
    expect(sanitizeAssist("直接結案", comm).causes).toEqual([]);
    expect(sanitizeAssist({ causes: [], status: "closed" }, comm)).toEqual({ causes: [], recordCount: 3 });
  });
});
