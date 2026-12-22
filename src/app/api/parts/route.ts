import { restock } from "@/domain/rules";
import { restockSchema } from "@/lib/schemas";
import { handle, readBody, requireDispatcher } from "@/server/http";
import { getShop, setShop } from "@/server/store";

export const POST = (request: Request) =>
  handle(async () => {
    requireDispatcher(request);
    const { sku } = await readBody(request, restockSchema);
    setShop(restock(getShop(), sku));
    return { ok: true };
  });
