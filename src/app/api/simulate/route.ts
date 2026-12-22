import { recover } from "@/domain/rules";
import { addGridBurst } from "@/domain/seed";
import { simulateSchema } from "@/lib/schemas";
import { handle, HttpError, readBody, requireDispatcher } from "@/server/http";
import { getShop, setShop } from "@/server/store";

/** 代替真實監控系統：送進新告警，或回報告警恢復。 */
export const POST = (request: Request) =>
  handle(async () => {
    requireDispatcher(request);
    const input = await readBody(request, simulateSchema);
    const shop = getShop();
    if (input.type === "recover") {
      setShop(recover(shop, input.incidentId, Date.now()));
    } else {
      if (shop.alarms.length >= 200) throw new HttpError(409, "TOO_MANY", "示範告警太多了，請先還原資料。");
      setShop(addGridBurst(shop, Date.now()));
    }
    return { ok: true };
  });
