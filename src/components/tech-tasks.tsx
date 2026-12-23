"use client";

import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { siteOf, TECHNICIANS, technicianOf } from "@/domain/catalog";
import { alarmsOf, incidentTitle, type StockLine } from "@/domain/rules";
import type { Alarm, Incident, PartNeed } from "@/domain/types";
import { useAction, useShop } from "@/lib/api";
import { partsSchema, reportNote } from "@/lib/schemas";
import { PageBar } from "./app-shell";
import { AssistPanel } from "./assist-panel";
import { ImpactTag, KindTag, LoadState, Notice, StatusTag, Ticks } from "./ui";

export function TechTasks() {
  const as = technicianOf(useSearchParams().get("as"));
  const [picked, setPicked] = useState<string | null>(null);
  const user = picked ?? as?.id ?? TECHNICIANS[0].id;
  const shop = useShop(user);
  const open = shop.data?.incidents.filter((i) => i.status !== "closed") ?? [];

  return (
    <main className="page">
      <PageBar title="我的任務" hint={`${open.length} 件進行中`}>
        <label className="shrink-0">
          <span className="sr-only">展示用：以誰的身分查看</span>
          <select className="field w-auto border-transparent text-sm" value={user} onChange={(e) => setPicked(e.target.value)}>
            {TECHNICIANS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
          </select>
        </label>
      </PageBar>
      {!shop.data ? (
        <LoadState error={shop.error} onRetry={() => shop.refetch()} label="任務" />
      ) : (
        <div className="grid gap-4 lg:grid-cols-2 lg:items-start xl:grid-cols-3">
          {open.map((i) => (
            // 狀態改變時重新掛載，讓備料與回報表單從最新資料開始。
            <TaskCard key={`${i.id}-${i.status}`} incident={i} alarms={alarmsOf(shop.data, i.id)} stock={shop.data.stock} user={user} />
          ))}
          {open.length === 0 && <p className="panel text-sm">目前沒有任務，派工後會出現在這裡。</p>}
        </div>
      )}
    </main>
  );
}

type TaskProps = { incident: Incident; stock: StockLine[]; user: string };

function TaskCard({ incident, alarms, stock, user }: TaskProps & { alarms: Alarm[] }) {
  const site = siteOf(incident.siteId);
  const { status } = incident;
  return (
    <article aria-label={`任務 ${incident.id}`} className="panel">
      <p className="flex items-center justify-between"><span className="text-sm text-soft">{incident.id}</span><StatusTag status={status} /></p>
      <p className="mt-1 text-sm text-soft">{site?.name}</p>
      <h2 className="text-xl leading-snug font-bold tracking-tight">{incidentTitle(incident, alarms)}</h2>
      <p className="mt-1 flex items-center gap-3 text-sm"><Ticks alarms={alarms} /><ImpactTag alarms={alarms} /></p>
      <p className="mt-2 text-sm">{site?.address}</p>
      <a href={`tel:${site?.contact}`} className="btn-quiet mt-2 w-full">撥打 {site?.contact}</a>

      {(status === "prep" || status === "short") && (
        <>
          <div className="mt-5"><AssistPanel incidentId={incident.id} user={user} /></div>
          <PrepareForm incident={incident} stock={stock} user={user} />
        </>
      )}
      {status === "go" && <ReportForm incident={incident} stock={stock} user={user} />}
      {status === "verifying" && <div className="mt-4"><Notice tone="dusk">已回報完工，等值班人員確認告警恢復。</Notice></div>}
    </article>
  );
}

function Stepper({ name, value, min, max, onChange }: { name: string; value: number; min: number; max: number; onChange: (v: number) => void }) {
  const button = "btn-quiet size-11 shrink-0 px-0 text-lg";
  return (
    <span className="flex shrink-0 items-center gap-1.5">
      <button type="button" aria-label={`${name} 減 1`} className={button} disabled={value <= min} onClick={() => onChange(value - 1)}>−</button>
      <output aria-label={`${name} 數量`} className="w-5 text-center font-medium">{value}</output>
      <button type="button" aria-label={`${name} 加 1`} className={button} disabled={value >= max} onClick={() => onChange(value + 1)}>＋</button>
    </span>
  );
}

function PrepareForm({ incident, stock, user }: TaskProps) {
  const act = useAction(incident.id, user);
  const [parts, setParts] = useState<PartNeed[]>(incident.parts);
  const [error, setError] = useState("");
  const lineOf = (sku: string) => stock.find((s) => s.sku === sku);
  const rest = stock.filter((s) => !parts.some((p) => p.sku === s.sku));
  const patch = (sku: string, value: Partial<PartNeed>) => setParts(parts.map((p) => (p.sku === sku ? { ...p, ...value } : p)));

  function submit() {
    const checked = partsSchema.safeParse(parts);
    setError(checked.success ? "" : checked.error.issues[0].message);
    if (checked.success) act.mutate({ type: "confirm", parts: checked.data });
  }

  return (
    <section className="mt-5">
      <h3 className="font-medium">這趟要帶什麼？</h3>
      <p className="text-xs text-soft">先帶出店內備料規則，由你決定要增減。必帶缺料就不能出發。</p>
      <ul className="mt-2 grid gap-2">
        {parts.map((p) => {
          const line = lineOf(p.sku);
          const name = line?.name ?? p.sku;
          const missing = Math.max(0, p.qty - (line?.available ?? 0));
          return (
            <li key={p.sku} className="rounded-xl bg-tray px-3 py-3">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="font-medium">{name}</p>
                  <p className={`text-xs ${missing > 0 && p.kind === "must" ? "font-medium text-alarm" : "text-soft"}`}>
                    可用 {line?.available ?? 0}{missing > 0 && `，缺 ${missing}`}
                  </p>
                </div>
                <Stepper name={name} value={p.qty} min={1} max={9} onChange={(qty) => patch(p.sku, { qty })} />
              </div>
              <div className="mt-1 flex items-center justify-between gap-2">
                <button type="button" className="flex min-h-11 cursor-pointer items-center gap-2 text-sm" aria-label={`${name} 改成${p.kind === "must" ? "備用" : "必帶"}`} onClick={() => patch(p.sku, { kind: p.kind === "must" ? "spare" : "must" })}>
                  <KindTag kind={p.kind} /><span className="text-brand">改成{p.kind === "must" ? "備用" : "必帶"}</span>
                </button>
                <button type="button" className="link" aria-label={`不帶 ${name}`} onClick={() => setParts(parts.filter((x) => x.sku !== p.sku))}>不帶</button>
              </div>
            </li>
          );
        })}
      </ul>
      {parts.length === 0 && <p className="mt-2 text-sm text-soft">沒有要帶零件，也可以直接確認。</p>}
      {rest.length > 0 && parts.length < 8 && (
        <select
          aria-label="加帶零件"
          className="field mt-3"
          value=""
          onChange={(e) => setParts([...parts, { sku: e.target.value, qty: 1, kind: "spare" }])}
        >
          <option value="">加帶其他零件…</option>
          {rest.map((s) => <option key={s.sku} value={s.sku}>{s.name}（可用 {s.available}）</option>)}
        </select>
      )}
      {(error || act.error) && <div className="mt-3"><Notice tone="alarm">{error || act.error?.message}</Notice></div>}
      {incident.status === "short" && <div className="mt-3"><Notice tone="alarm">必帶零件不足，先不要出發。等值班人員補貨，或調整清單後再確認。</Notice></div>}
      <button type="button" className="btn-main mt-3 w-full" disabled={act.isPending} onClick={submit}>
        {act.isPending ? "保留零件中…" : "確認備料"}
      </button>
    </section>
  );
}

function ReportForm({ incident, stock, user }: TaskProps) {
  const act = useAction(incident.id, user);
  const [reporting, setReporting] = useState(false);
  const [note, setNote] = useState("");
  const [error, setError] = useState("");
  const carried = Object.entries(incident.reserved);
  // 預設全部用掉的是必帶，備用沒用到，師傅只需要改例外。
  const [used, setUsed] = useState(() =>
    Object.fromEntries(carried.map(([sku, qty]) => [sku, incident.parts.find((p) => p.sku === sku)?.kind === "must" ? qty : 0])),
  );
  const nameOf = (sku: string) => stock.find((s) => s.sku === sku)?.name ?? sku;

  function submit() {
    const checked = reportNote.safeParse(note);
    setError(checked.success ? "" : checked.error.issues[0].message);
    if (checked.success) act.mutate({ type: "complete", used, note: checked.data });
  }

  return (
    <section className="mt-5">
      <h3 className="font-medium">{reporting ? "實際用了幾個？" : "零件已保留，出門前帶齊"}</h3>
      <ul className="mt-1 grid gap-2">
        {carried.map(([sku, qty]) => (
          <li key={sku} className="flex min-h-14 items-center justify-between gap-3 rounded-xl bg-tray px-3 py-1.5">
            <span className="font-medium">{nameOf(sku)}</span>
            {reporting ? (
              <Stepper name={nameOf(sku)} value={used[sku]} min={0} max={qty} onChange={(v) => setUsed({ ...used, [sku]: v })} />
            ) : (
              <strong className="text-xl">×{qty}</strong>
            )}
          </li>
        ))}
        {carried.length === 0 && <li className="py-3 text-sm text-soft">這趟不用帶零件。</li>}
      </ul>
      {reporting ? (
        <>
          <p className="mt-2 text-xs text-soft">沒用到的零件會退回庫存。</p>
          <label htmlFor={`note-${incident.id}`} className="mt-3 block text-sm font-medium">做了什麼處理？</label>
          <textarea id={`note-${incident.id}`} rows={3} maxLength={200} className="field mt-1" value={note} aria-invalid={!!error} aria-describedby={error ? `note-error-${incident.id}` : undefined} onChange={(e) => { setNote(e.target.value); setError(""); }} />
          {error && <p id={`note-error-${incident.id}`} role="alert" className="text-sm text-alarm">{error}</p>}
          {act.error && <div className="mt-3"><Notice tone="alarm">{act.error.message}</Notice></div>}
          <button type="button" className="btn-main mt-3 w-full" disabled={act.isPending} onClick={submit}>{act.isPending ? "回報中…" : "送出完工回報"}</button>
          <button type="button" className="link w-full justify-center" onClick={() => setReporting(false)}>返回</button>
        </>
      ) : (
        <button type="button" className="btn-main mt-4 w-full" onClick={() => setReporting(true)}>回報完工</button>
      )}
    </section>
  );
}
