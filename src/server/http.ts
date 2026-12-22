import { ZodError, type ZodType } from "zod";
import { RuleError } from "@/domain/rules";
import { TECHNICIANS } from "@/domain/catalog";

export class HttpError extends Error {
  constructor(public status: number, public code: string, message: string) {
    super(message);
  }
}

export type Actor = { role: "dispatcher" } | { role: "technician"; id: string };

/**
 * 展示用身分。標頭可以偽造，所以這不是登入機制；
 * 正式版要改由伺服器驗證的 session 取得身分，下方的授權判斷則可以沿用。
 */
export function getActor(request: Request): Actor {
  const user = request.headers.get("x-demo-user");
  if (user === "dispatcher") return { role: "dispatcher" };
  if (user && TECHNICIANS.some((t) => t.id === user)) return { role: "technician", id: user };
  throw new HttpError(401, "UNAUTHENTICATED", "無法確認身分，請重新選擇角色。");
}

export function requireDispatcher(request: Request) {
  if (getActor(request).role !== "dispatcher") {
    throw new HttpError(403, "FORBIDDEN", "只有值班人員可以執行這個動作。");
  }
}

export async function readBody<T>(request: Request, schema: ZodType<T>): Promise<T> {
  const text = await request.text();
  if (text.length > 20_000) throw new HttpError(413, "TOO_LARGE", "送出的內容太長。");
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new HttpError(400, "BAD_JSON", "送出的格式不正確。");
  }
  return schema.parse(json);
}

const RULE_STATUS = { NOT_FOUND: 404, INVALID_STATE: 409, INVALID_QTY: 422, NOT_RECOVERED: 409 };

export async function handle(run: () => unknown | Promise<unknown>): Promise<Response> {
  const fail = (status: number, code: string, message: string) =>
    Response.json({ error: { code, message } }, { status });
  try {
    return Response.json(await run());
  } catch (e) {
    if (e instanceof HttpError) return fail(e.status, e.code, e.message);
    if (e instanceof RuleError) return fail(RULE_STATUS[e.code], e.code, e.message);
    if (e instanceof ZodError) return fail(422, "INVALID_INPUT", e.issues[0]?.message ?? "資料不正確。");
    // 內部細節只留在伺服器，也不記錄案場或維修內容。
    console.error("unexpected error:", e instanceof Error ? e.name : typeof e);
    return fail(500, "INTERNAL", "系統發生問題，請稍後再試。");
  }
}
