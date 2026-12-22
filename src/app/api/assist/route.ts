import { mockModel, sanitizeAssist } from "@/domain/assist";
import { RECORDS } from "@/domain/catalog";
import { assistSchema } from "@/lib/schemas";
import { getActor, handle, HttpError, readBody } from "@/server/http";
import { findOwn } from "@/server/store";

export const POST = (request: Request) =>
  handle(async () => {
    const actor = getActor(request);
    const { incidentId, simulateFailure } = await readBody(request, assistSchema);
    const incident = findOwn(actor, incidentId);
    // 只送同類的維修紀錄，不送案場名稱、地址或電話。
    const records = RECORDS.filter((r) => r.kind === incident.kind);
    await new Promise((r) => setTimeout(r, 900)); // 模擬模型的等待時間
    if (simulateFailure) {
      throw new HttpError(503, "ASSIST_FAILED", "整理逾時。可以重試，或不看建議直接決定。");
    }
    return sanitizeAssist(mockModel(records), records);
  });
