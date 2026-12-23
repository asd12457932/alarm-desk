"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { siteOf, TECHNICIANS, technicianOf } from "@/domain/catalog";
import { activeAlarms, incidentTitle, mergeReason, type StockLine } from "@/domain/rules";
import type { Alarm, Incident, IncidentStatus } from "@/domain/types";
import { DISPATCHER, useAction, useSimulate } from "@/lib/api";
import { holdNote } from "@/lib/schemas";
import { AssistPanel } from "./assist-panel";
import { Timeline } from "./timeline";
import { Avatar, ImpactTag, KindTag, Notice, StatusTag, timeOf } from "./ui";

const DISPATCH_PATH: { label: string; status: IncidentStatus[] }[] = [
  { label: "待判斷", status: ["triage"] },
  { label: "備料", status: ["prep", "short"] },
  { label: "可出發", status: ["go"] },
  { label: "待恢復", status: ["verifying"] },
  { label: "已結案", status: ["closed"] },
];
const REMOTE_PATH: typeof DISPATCH_PATH = [
  { label: "待判斷", status: ["triage"] },
  { label: "先不派人", status: ["holding"] },
  { label: "已結案", status: ["closed"] },
];

export function IncidentDetail({ incident, alarms, stock, now, onClose }: {
  incident: Incident; alarms: Alarm[]; stock: StockLine[]; now: number; onClose: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const site = siteOf(incident.siteId);
  const technician = technicianOf(incident.technicianId);
  // 沒派過師傅的事件走遠端路線，階段列要照實顯示。
  const remote = incident.status === "holding" || (incident.status === "closed" && !incident.technicianId);
  const path = remote ? REMOTE_PATH : DISPATCH_PATH;
  const current = path.findIndex((s) => s.status.includes(incident.status));

  // 原生 dialog 會處理焦點、Esc 與背景不可操作。
  useEffect(() => {
    if (ref.current && !ref.current.open) {
      ref.current.showModal();
      // 焦點放在標題，讀屏會先念事件名稱，也不會一打開就框住關閉鈕。
      ref.current.querySelector<HTMLElement>("#incident-title")?.focus();
    }
  }, []);

  const facts = [
    ["案場", site?.name],
    ["容量", site && `${site.kw} kW`],
    ["現場電話", site?.contact],
    ["地址", site?.address],
  ];

  return (
    <dialog
      ref={ref}
      aria-labelledby="incident-title"
      // 關閉時先讓收合動畫播完再卸載；不支援或減少動態時沒有動畫，立刻卸載。
      onClose={(e) => {
        const el = e.currentTarget;
        Promise.all(el.getAnimations().map((a) => a.finished)).then(onClose, onClose);
      }}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="sheet mx-auto mt-auto mb-0 max-h-[92dvh] w-full max-w-app overflow-y-auto overscroll-contain rounded-t-3xl bg-canvas p-0 text-ink lg:my-0 lg:mr-0 lg:ml-auto lg:h-dvh lg:max-h-dvh lg:max-w-xl lg:rounded-none lg:rounded-l-3xl"
    >
      <div className="sticky top-0 z-10 bg-canvas/90 px-4 pt-2 backdrop-blur-md lg:px-6 lg:pt-4">
        <span aria-hidden className="mx-auto block h-1.5 w-10 rounded-full bg-rule lg:hidden" />
        <div className="flex items-center justify-between gap-3">
          <p className="flex items-center gap-2 text-sm"><span className="text-soft tabular-nums">{incident.id}</span><StatusTag status={incident.status} /></p>
          <button type="button" aria-label="關閉事件" className="btn -mr-1.5 size-11 rounded-full px-0 active:bg-steel" onClick={() => ref.current?.close()}>
            <span className="grid size-8 place-items-center rounded-full bg-steel">
              <svg aria-hidden viewBox="0 0 24 24" className="size-4" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round"><path d="M7 7l10 10M17 7L7 17" /></svg>
            </span>
          </button>
        </div>
      </div>

      <div className="px-4 pb-[calc(1.5rem+env(safe-area-inset-bottom))] lg:px-6">
        <p className="text-sm text-soft">{site?.name}</p>
        <h2 id="incident-title" tabIndex={-1} className="outline-none text-2xl leading-tight font-bold tracking-tight break-words">{incidentTitle(incident, alarms)}</h2>
        <p className="mt-2"><ImpactTag alarms={alarms} /></p>

        <ol aria-label="處理階段" className="mt-4 flex">
          {path.map((s, i) => (
            <li
              key={s.label}
              aria-current={i === current ? "step" : undefined}
              className={`stage flex-1 py-1.5 pl-2 text-center text-xs font-medium ${
                i === current ? "bg-ink text-white" : i < current ? "bg-blush text-brand" : "bg-steel text-soft"
              }`}
            >
              {s.label}
            </li>
          ))}
        </ol>

        <div className="mt-5 grid gap-6">
          <Actions key={incident.status} incident={incident} alarms={alarms} />

          <section>
            <h3 className="px-1 font-semibold">告警時間軸</h3>
            <p className="px-1 text-xs text-soft">{mergeReason(incident, alarms)}</p>
            <Timeline alarms={alarms} now={now} />
          </section>

          {incident.status !== "closed" && <AssistPanel incidentId={incident.id} user={DISPATCHER} />}

          {incident.parts.length > 0 && <PartsStatus incident={incident} stock={stock} />}

          <section>
            <h3 className="px-1 font-semibold">案場</h3>
            <dl className="group-list mt-2 text-sm">
              <div className="row min-h-12">
                <dt className="w-16 shrink-0 text-soft">師傅</dt>
                <dd className="flex items-center gap-2">{technician ? <><Avatar technicianId={technician.id} />{technician.name}</> : "尚未指派"}</dd>
              </div>
              {facts.map(([label, value]) => (
                <div key={label} className="row min-h-12">
                  <dt className="w-16 shrink-0 text-soft">{label}</dt>
                  <dd className="min-w-0 break-words">
                    {label === "現場電話" && value ? <a href={`tel:${value}`} className="link min-h-0">{value}</a> : value}
                  </dd>
                </div>
              ))}
            </dl>
          </section>

          <section>
            <h3 className="px-1 font-semibold">處理紀錄</h3>
            <ol className="group-list mt-2 text-sm">
              {incident.log.map((l, i) => (
                <li key={i} className="px-4 py-2.5">
                  <p className="text-xs text-soft"><time className="tabular-nums">{timeOf(l.at)}</time>・{l.who}</p>
                  <p className="break-words">{l.text}</p>
                </li>
              ))}
            </ol>
          </section>
        </div>
      </div>
    </dialog>
  );
}

function PartsStatus({ incident, stock }: { incident: Incident; stock: StockLine[] }) {
  return (
    <section>
      <h3 className="px-1 font-semibold">備料清單</h3>
      {incident.status === "prep" && <p className="px-1 text-xs text-soft">先帶出店內備料規則，由師傅確認後才算數。</p>}
      <ul className="group-list mt-2 text-sm">
        {incident.parts.map((p) => {
          const line = stock.find((s) => s.sku === p.sku);
          const missing = incident.status === "short" ? Math.max(0, p.qty - (line?.available ?? 0)) : 0;
          const text = incident.used
            ? `用了 ${incident.used[p.sku] ?? 0}`
            : incident.status === "go"
              ? `已保留 ${incident.reserved[p.sku] ?? 0}`
              : missing > 0
                ? `缺 ${missing}${line?.heldBy.length ? `，${line.heldBy.join("、")} 已保留` : ""}`
                : `可用 ${line?.available ?? 0}`;
          return (
            <li key={p.sku} className="row min-h-12">
              <KindTag kind={p.kind} />
              <span className="min-w-0 flex-1">{line?.name ?? p.sku} ×{p.qty}</span>
              <span className={missing > 0 && p.kind === "must" ? "font-medium text-alarm" : "text-soft"}>{text}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}

const BOX = "rounded-2xl bg-white p-4 text-sm";

function Actions({ incident, alarms }: { incident: Incident; alarms: Alarm[] }) {
  const act = useAction(incident.id);
  const simulate = useSimulate();
  const [technicianId, setTechnicianId] = useState("");
  const [note, setNote] = useState("");
  const [noteError, setNoteError] = useState("");
  const busy = act.isPending || simulate.isPending;
  const left = activeAlarms(alarms).length;
  const { status } = incident;
  const error = act.error ?? simulate.error;
  const name = technicianOf(incident.technicianId)?.name;

  const assign = (
    <form
      className={BOX}
      onSubmit={(e) => { e.preventDefault(); act.mutate({ type: "assign", technicianId }); }}
    >
      <label htmlFor="assignee" className="font-medium">需要派人</label>
      <select id="assignee" className="field mt-1" required value={technicianId} onChange={(e) => setTechnicianId(e.target.value)}>
        <option value="">選擇師傅</option>
        {TECHNICIANS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
      </select>
      <button type="submit" className="btn-main mt-2 w-full" disabled={busy}>派給師傅備料</button>
    </form>
  );

  const closing = (
    <>
      {left > 0 ? (
        <p>還有 <strong className="text-alarm">{left} 則告警沒恢復</strong>，恢復後才能結案。</p>
      ) : (
        <p className="font-medium text-calm">告警已全部恢復，可以結案。</p>
      )}
      <button type="button" className="btn-main mt-2 w-full" disabled={busy || left > 0} onClick={() => act.mutate({ type: "close" })}>結案</button>
      {left > 0 && (
        <button type="button" className="link text-xs" disabled={busy} onClick={() => simulate.mutate({ type: "recover", incidentId: incident.id })}>
          展示用：模擬告警恢復
        </button>
      )}
    </>
  );

  return (
    <div className="grid gap-3">
      {error && <Notice tone="alarm">{error.message}</Notice>}

      {status === "triage" && (
        <>
          <form
            className={BOX}
            noValidate
            onSubmit={(e) => {
              e.preventDefault();
              const checked = holdNote.safeParse(note);
              setNoteError(checked.success ? "" : checked.error.issues[0].message);
              if (checked.success) act.mutate({ type: "hold", note: checked.data });
            }}
          >
            <label htmlFor="hold-note" className="font-medium">先不派人</label>
            <p id="hold-hint" className="text-xs text-soft">例如請現場重開閘道，或先觀察一小時。</p>
            <textarea id="hold-note" rows={2} maxLength={200} className="field mt-1" value={note} aria-invalid={!!noteError} aria-describedby={noteError ? "hold-error" : "hold-hint"} onChange={(e) => { setNote(e.target.value); setNoteError(""); }} />
            {noteError && <p id="hold-error" role="alert" className="text-xs text-alarm">{noteError}</p>}
            <button type="submit" className="btn-quiet mt-2 w-full" disabled={busy}>記下原因，先不派人</button>
          </form>
          {assign}
        </>
      )}

      {status === "holding" && <><div className={`${BOX} ring-2 ring-dusk-bg ring-inset`}>{closing}</div>{assign}</>}

      {status === "prep" && (
        <div className={BOX}>
          <p className="font-medium">等{name}確認備料</p>
          <p className="mt-1 text-soft">師傅在手機確認要帶的零件後，才會保留庫存。</p>
          <Link href={`/tech?as=${incident.technicianId}`} className="link">切換到師傅畫面</Link>
        </div>
      )}

      {status === "short" && (
        <div className={`${BOX} ring-2 ring-alarm-bg ring-inset`}>
          <p className="font-medium text-alarm">必帶零件不足，還不能出發</p>
          <button type="button" className="btn-main mt-2 w-full" disabled={busy} onClick={() => act.mutate({ type: "recheck" })}>
            {busy ? "檢查中…" : "重新檢查庫存"}
          </button>
          <Link href="/parts" className="link">到零件庫存補貨</Link>
          {act.data?.status === "short" && !busy && <p role="status" className="font-medium text-alarm">剛檢查過，必帶零件還是不足。</p>}
        </div>
      )}

      {status === "go" && (
        <div className={BOX}>
          <p className="font-medium">零件備齊，{name}可以出發</p>
          <Link href={`/tech?as=${incident.technicianId}`} className="link">切換到師傅畫面</Link>
        </div>
      )}

      {status === "verifying" && (
        <div className={`${BOX} ring-2 ring-dusk-bg ring-inset`}>
          <p className="mb-1 font-medium">{name}已回報完工</p>
          {closing}
          {left > 0 && <button type="button" className="btn-quiet mt-1 w-full" disabled={busy} onClick={() => act.mutate({ type: "reopen" })}>沒修好，退回重新判斷</button>}
        </div>
      )}
    </div>
  );
}
