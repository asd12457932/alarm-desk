import { z } from "zod";

const sku = z.string().min(1, "請選擇零件。").max(20);
const note = (label: string) => z.string().trim().min(2, `請填寫${label}。`).max(200, `${label}最多 200 字。`);

export const holdNote = note("先不派人的原因");
export const reportNote = note("處理說明");

export const partsSchema = z
  .array(
    z.object({
      sku,
      qty: z.number().int("數量要是整數。").min(1, "零件數量至少是 1。").max(9, "單項零件最多 9 個。"),
      kind: z.enum(["must", "spare"]),
    }),
  )
  .max(8, "一次最多帶 8 種零件。");

export const actionSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("hold"), note: holdNote }),
  z.object({ type: z.literal("assign"), technicianId: z.string().min(1, "請選擇師傅。").max(40) }),
  z.object({ type: z.literal("recheck") }),
  z.object({ type: z.literal("close") }),
  z.object({ type: z.literal("reopen") }),
  z.object({ type: z.literal("confirm"), parts: partsSchema }),
  z.object({
    type: z.literal("complete"),
    used: z.record(z.string().max(20), z.number().int().min(0).max(9)),
    note: reportNote,
  }),
]);

export const assistSchema = z.object({ incidentId: z.string().max(20), simulateFailure: z.boolean().default(false) });
export const restockSchema = z.object({ sku });
export const simulateSchema = z.discriminatedUnion("type", [
  z.object({ type: z.literal("grid") }),
  z.object({ type: z.literal("recover"), incidentId: z.string().max(20) }),
]);

export type Action = z.infer<typeof actionSchema>;
export type SimulateInput = z.infer<typeof simulateSchema>;
