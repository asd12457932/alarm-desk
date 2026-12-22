"use client";

import { useState } from "react";
import { useAssist } from "@/lib/api";
import { Icon } from "./icon";
import { Notice } from "./ui";

export function AssistPanel({ incidentId, user }: { incidentId: string; user: string }) {
  const [fail, setFail] = useState(false);
  const assist = useAssist(incidentId, user, fail);
  const busy = assist.isFetching;

  async function run() {
    await assist.refetch();
    setFail(false);
  }

  return (
    <section aria-labelledby={`assist-${incidentId}`}>
      <h3 id={`assist-${incidentId}`} className="text-sm font-medium">過去怎麼處理的</h3>
      {assist.data ? (
        <>
          <p className="text-xs text-soft">
            AI（模擬）讀了 {assist.data.recordCount} 筆同類維修紀錄，依出現次數排列。原因僅供參考，由你決定。
          </p>
          {assist.data.causes.length === 0 && <p className="mt-1.5 text-sm">沒有找到有依據的原因，請自行判斷。</p>}
          <ol className="mt-1.5 grid gap-2 text-sm">
            {assist.data.causes.map((c) => (
              <li key={c.title} className="rounded-xl bg-tray px-3.5 py-3">
                <p className="font-medium">{c.title}<span className="ml-2 text-xs font-normal text-soft">{c.evidence.length} 筆紀錄</span></p>
                <p className="mt-0.5">{c.check}</p>
                <details className="mt-1 text-xs">
                  <summary className="cursor-pointer py-1 text-brand">看原始紀錄</summary>
                  <ul className="mt-1 grid gap-1 text-soft">
                    {c.evidence.map((e) => <li key={e.recordId}><span className="text-ink">{e.recordId}</span>　{e.quote}</li>)}
                  </ul>
                </details>
              </li>
            ))}
          </ol>
        </>
      ) : (
        <div className="mt-1.5 rounded-xl bg-tray p-3">
          {assist.error && !busy && <div className="mb-3"><Notice tone="alarm">{assist.error.message}</Notice></div>}
          <button type="button" className="btn-quiet" disabled={busy} onClick={run}>
            <Icon name="spark" />
            {busy ? "整理中…" : assist.error ? "再試一次" : "整理同類維修紀錄"}
          </button>
          <label className="mt-1 flex min-h-11 items-center gap-2 text-xs text-soft lg:min-h-8">
            <input type="checkbox" className="size-4" checked={fail} disabled={busy} onChange={(e) => setFail(e.target.checked)} />
            展示用：讓下一次整理失敗
          </label>
        </div>
      )}
    </section>
  );
}
