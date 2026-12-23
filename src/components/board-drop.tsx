"use client";

import { useEffect, useRef, useState } from "react";
import { TECHNICIANS } from "@/domain/catalog";
import type { Incident } from "@/domain/types";
import type { Action } from "@/lib/schemas";
import { holdNote } from "@/lib/schemas";

export type ColumnKey = "triage" | "holding" | "prep" | "go" | "verifying";

/** 拖到某一欄要做的動作；hold 與 assign 還要補資料才能送出。 */
export type Drop = { type: "hold" } | { type: "assign" } | { type: "recheck" } | { type: "reopen" };

/**
 * 只開放值班人員本來就能做的動作，規則跟事件詳情的按鈕一致。
 * 確認備料與回報完工要由師傅做，所以拖到「可出發」「待恢復」大多不行。
 */
export function dropFor(incident: Incident, to: ColumnKey, activeAlarms: number): Drop | null {
  const from = incident.status;
  if (to === "holding" && from === "triage") return { type: "hold" };
  if (to === "prep" && (from === "triage" || from === "holding")) return { type: "assign" };
  if (to === "go" && from === "short") return { type: "recheck" };
  if (to === "triage" && from === "verifying" && activeAlarms > 0) return { type: "reopen" };
  return null;
}

/** 拖到需要補資料的欄位時，先問原因或師傅，取消就留在原欄。 */
export function DropDialog({ incident, drop, busy, error: serverError, onSubmit, onCancel }: {
  incident: Incident; drop: { type: "hold" } | { type: "assign" }; busy: boolean; error?: string;
  onSubmit: (action: Action) => void; onCancel: () => void;
}) {
  const ref = useRef<HTMLDialogElement>(null);
  const [note, setNote] = useState("");
  const [technicianId, setTechnicianId] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    if (ref.current && !ref.current.open) ref.current.showModal();
  }, []);

  const submit = () => {
    if (drop.type === "assign") {
      if (!technicianId) return setError("請選擇師傅。");
      return onSubmit({ type: "assign", technicianId });
    }
    const checked = holdNote.safeParse(note);
    if (!checked.success) return setError(checked.error.issues[0].message);
    onSubmit({ type: "hold", note: checked.data });
  };

  return (
    <dialog
      ref={ref}
      aria-labelledby="drop-title"
      onClose={onCancel}
      onClick={(e) => e.target === e.currentTarget && e.currentTarget.close()}
      className="m-auto w-full max-w-sm rounded-3xl bg-canvas p-5 text-ink backdrop:bg-ink/30"
    >
      <form noValidate onSubmit={(e) => { e.preventDefault(); submit(); }}>
        <p className="text-sm text-soft tabular-nums">{incident.id}</p>
        <h2 id="drop-title" className="text-lg font-bold">{drop.type === "hold" ? "先不派人" : "派給師傅備料"}</h2>
        <div className="mt-3 rounded-2xl bg-white p-4 text-sm">
          {drop.type === "hold" ? (
            <>
              <label htmlFor="drop-note" className="font-medium">先不派人的原因</label>
              <p id="drop-hint" className="text-xs text-soft">例如請現場重開閘道，或先觀察一小時。</p>
              <textarea id="drop-note" autoFocus rows={2} maxLength={200} className="field mt-1" value={note} aria-invalid={!!error} aria-describedby={error ? "drop-error" : "drop-hint"} onChange={(e) => { setNote(e.target.value); setError(""); }} />
            </>
          ) : (
            <>
              <label htmlFor="drop-tech" className="font-medium">師傅</label>
              <select id="drop-tech" autoFocus className="field mt-1" value={technicianId} aria-invalid={!!error} aria-describedby={error ? "drop-error" : undefined} onChange={(e) => { setTechnicianId(e.target.value); setError(""); }}>
                <option value="">選擇師傅</option>
                {TECHNICIANS.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
              </select>
            </>
          )}
          {error && <p id="drop-error" role="alert" className="mt-1 text-xs text-alarm">{error}</p>}
          {serverError && <p role="alert" className="mt-1 text-xs text-alarm">{serverError}</p>}
        </div>
        <div className="mt-4 grid grid-cols-2 gap-2">
          <button type="button" className="btn-quiet" onClick={() => ref.current?.close()}>取消</button>
          <button type="submit" className="btn-main" disabled={busy}>{busy ? "送出中…" : drop.type === "hold" ? "記下原因" : "派工"}</button>
        </div>
      </form>
    </dialog>
  );
}
