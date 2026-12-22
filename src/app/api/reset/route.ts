import { seedShop } from "@/domain/seed";
import { handle, requireDispatcher } from "@/server/http";
import { setShop } from "@/server/store";

export const POST = (request: Request) =>
  handle(() => {
    requireDispatcher(request);
    setShop(seedShop(Date.now()));
    return { ok: true };
  });
