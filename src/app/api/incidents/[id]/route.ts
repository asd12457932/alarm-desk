import { assign, close, complete, confirmParts, hold, recheck, reopen } from "@/domain/rules";
import type { Shop } from "@/domain/types";
import { actionSchema, type Action } from "@/lib/schemas";
import { getActor, handle, HttpError, readBody, requireDispatcher } from "@/server/http";
import { findOwn, getShop, setShop } from "@/server/store";

function apply(shop: Shop, id: string, action: Action, at: number): Shop {
  switch (action.type) {
    case "hold": return hold(shop, id, action.note, at);
    case "assign": return assign(shop, id, action.technicianId, at);
    case "recheck": return recheck(shop, id, at);
    case "close": return close(shop, id, at);
    case "reopen": return reopen(shop, id, at);
    case "confirm": return confirmParts(shop, id, action.parts, at);
    case "complete": return complete(shop, id, action.used, action.note, at);
  }
}

export const POST = (request: Request, { params }: { params: Promise<{ id: string }> }) =>
  handle(async () => {
    const { id } = await params;
    const actor = getActor(request);
    const action = await readBody(request, actionSchema);
    // 確認備料與回報完工只能由被指派的師傅執行，其他動作只有值班人員可以。
    if (action.type === "confirm" || action.type === "complete") {
      if (actor.role !== "technician") throw new HttpError(403, "FORBIDDEN", "這個動作要由師傅執行。");
      findOwn(actor, id);
    } else {
      requireDispatcher(request);
    }
    // 讀取與寫入之間沒有 await，單一行程內不會交錯；正式版要改用資料庫交易。
    setShop(apply(getShop(), id, action, Date.now()));
    return { status: getShop().incidents.find((i) => i.id === id)?.status };
  });
