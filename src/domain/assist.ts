import { z } from "zod";
import type { RepairRecord } from "./types";

/**
 * AI 只做一件事：讀過去的維修紀錄，整理可能原因與查修步驟，並附上原文依據。
 * 它拿不到派工、庫存與結案的操作，輸出一律當成不可信資料處理。
 */
export type Assist = {
  causes: { title: string; check: string; evidence: { recordId: string; quote: string }[] }[];
  /** 送進去的紀錄數量，讓使用者知道依據有多少。 */
  recordCount: number;
};

const outputSchema = z.object({
  causes: z
    .array(
      z.object({
        title: z.string().trim().min(1).max(40),
        check: z.string().trim().min(1).max(120),
        evidence: z.array(z.object({ recordId: z.string(), quote: z.string().trim().min(2).max(200) })).max(10),
      }),
    )
    .max(5),
});

/** 引用必須逐字出現在該筆紀錄裡；沒有任何有效依據的原因直接丟棄。 */
export function sanitizeAssist(raw: unknown, records: RepairRecord[]): Assist {
  const parsed = outputSchema.safeParse(raw);
  const causes = parsed.success ? parsed.data.causes : [];
  return {
    recordCount: records.length,
    causes: causes
      .map((c) => ({
        ...c,
        evidence: c.evidence.filter((e) => records.find((r) => r.id === e.recordId)?.text.includes(e.quote)),
      }))
      .filter((c) => c.evidence.length > 0)
      .sort((a, b) => b.evidence.length - a.evidence.length),
  };
}

// 模擬模型：用關鍵字把紀錄歸類，介面與真實模型相同，之後可以直接替換。
const PATTERNS: { match: RegExp; title: string; check: string }[] = [
  { match: /重開/, title: "閘道當機或網路變動", check: "先請現場人員把閘道斷電重開，等 5 分鐘看是否恢復。" },
  { match: /電源供應器/, title: "閘道電源供應器故障", check: "請現場人員看閘道的電源燈，不亮就需要到場。" },
  { match: /濾網/, title: "散熱濾網堵塞", check: "到場先檢查並清潔濾網，再觀察溫度。" },
  { match: /風扇(卡住|不轉)/, title: "散熱風扇故障", check: "開機後確認風扇是否轉動。" },
  { match: /保險絲/, title: "直流保險絲熔斷", check: "斷電後量測各串保險絲是否導通。" },
  { match: /突波保護器/, title: "突波保護器損壞", check: "查看保護器的指示窗是否變色，並確認近期是否打雷。" },
  { match: /接頭/, title: "接頭燒熔", check: "逐串量測電流，找出偏低的那一串。" },
  { match: /遮/, title: "樹木或物體遮蔽", check: "比對每天偏低的時段是否固定，並請現場人員拍照。" },
];

export function mockModel(records: RepairRecord[]): unknown {
  return {
    causes: PATTERNS.map((p) => ({
      title: p.title,
      check: p.check,
      evidence: records.filter((r) => p.match.test(r.text)).map((r) => ({ recordId: r.id, quote: r.text })),
    }))
      .filter((c) => c.evidence.length > 0)
      .slice(0, 5),
  };
}
