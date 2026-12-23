"use client";

import { addTransitionType, startTransition, useState, ViewTransition } from "react";
import { SITES } from "@/domain/catalog";
import { activeAlarms, alarmsOf, byUrgency } from "@/domain/rules";
import type { Incident, IncidentStatus } from "@/domain/types";
import { useMove, useShop } from "@/lib/api";
import type { Action } from "@/lib/schemas";
import { type ColumnKey, type Drop, DropDialog, dropFor } from "./board-drop";
import { PageBar } from "./app-shell";
import { IncidentCard } from "./incident-card";
import { LoadState, Notice } from "./ui";

const SLIDE = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" };

const COLUMNS: { key: ColumnKey; label: string; status: IncidentStatus[]; empty: string }[] = [
  { key: "triage", label: "待判斷", status: ["triage"], empty: "沒有等待判斷的事件。" },
  { key: "holding", label: "先不派", status: ["holding"], empty: "沒有遠端處理或觀察中的事件。" },
  { key: "prep", label: "備料中", status: ["prep", "short"], empty: "沒有等師傅確認或缺料的事件。" },
  { key: "go", label: "可出發", status: ["go"], empty: "沒有零件已備齊的事件。" },
  { key: "verifying", label: "待恢復", status: ["verifying"], empty: "沒有完工後等告警恢復的事件。" },
];

const HINT: Record<Drop["type"], string> = {
  hold: "放開後寫下先不派人的原因",
  assign: "放開後選擇師傅",
  recheck: "放開後重新檢查庫存",
  reopen: "放開後退回重新判斷",
};

export function Board() {
  const shop = useShop();
  const [siteId, setSiteId] = useState("");
  const [tab, setTab] = useState(0);
  // 桌機拖拉：拖著哪一件、停在哪一欄、放下後還要補資料的那一件。
  const [dragId, setDragId] = useState<string | null>(null);
  const [overKey, setOverKey] = useState<ColumnKey | null>(null);
  const [asking, setAsking] = useState<{ incident: Incident; drop: Extract<Drop, { type: "hold" | "assign" }> } | null>(null);
  const [feedback, setFeedback] = useState("");
  const move = useMove();
  // 切換階段跟切換分頁一樣左右滑，方向跟著階段順序。
  const pickTab = (i: number) =>
    startTransition(() => {
      addTransitionType(i > tab ? "nav-forward" : "nav-back");
      setTab(i);
    });

  if (!shop.data) {
    return <main className="page"><LoadState error={shop.error} onRetry={() => shop.refetch()} label="事件" /></main>;
  }

  const shown = shop.data.incidents.filter((i) => !siteId || i.siteId === siteId).sort(byUrgency(shop.data));
  const inColumn = (c: (typeof COLUMNS)[number]) => shown.filter((i) => c.status.includes(i.status));
  const column = COLUMNS[tab];
  const list = inColumn(column);
  const dragged = dragId ? shop.data.incidents.find((i) => i.id === dragId) ?? null : null;
  const dropOf = (i: Incident, to: ColumnKey) => dropFor(i, to, activeAlarms(alarmsOf(shop.data, i.id)).length);

  const send = (id: string, action: Action) => {
    setFeedback("");
    move.mutate({ id, action }, {
      onSuccess: (r) => {
        setAsking(null);
        if (action.type === "recheck" && r.status === "short") setFeedback(`${id} 剛檢查過，必帶零件還是不足。`);
      },
    });
  };
  const dropOn = (to: ColumnKey) => {
    const target = dragged;
    setDragId(null);
    setOverKey(null);
    if (!target) return;
    const drop = dropOf(target, to);
    if (!drop) return;
    if (drop.type === "hold" || drop.type === "assign") {
      move.reset();
      setAsking({ incident: target, drop });
    } else {
      send(target.id, { type: drop.type });
    }
  };

  return (
    <main className="page">
      <PageBar title="事件看板" hint="已結案的事件在總覽的全部事件">
        <select aria-label="依案場篩選" className="field w-auto max-w-32 shrink-0 border-transparent text-sm" value={siteId} onChange={(e) => setSiteId(e.target.value)}>
          <option value="">全部案場</option>
          {SITES.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
      </PageBar>
      {shop.isRefetchError && <div className="mb-3"><Notice tone="alarm">無法更新告警，畫面可能不是最新狀態。{shop.error.message}</Notice></div>}
      {move.error && !asking && <div className="mb-3"><Notice tone="alarm">{move.error.message}</Notice></div>}
      {feedback && <div className="mb-3"><Notice tone="alarm">{feedback}</Notice></div>}

      {/* 手機：一次看一個階段。 */}
      <div role="group" aria-label="處理階段" className="grid grid-cols-5 lg:hidden gap-0.5 rounded-2xl bg-steel p-1">
        {COLUMNS.map((c, i) => (
          <button
            key={c.label}
            type="button"
            aria-pressed={tab === i}
            onClick={() => i !== tab && pickTab(i)}
            className="flex min-h-13 cursor-pointer flex-col items-center justify-center rounded-xl text-xs text-soft transition-[background-color,color,box-shadow] duration-200 aria-pressed:bg-white aria-pressed:font-semibold aria-pressed:text-ink aria-pressed:shadow-[0_1px_3px_rgb(22_22_24/0.12)]"
          >
            {c.label}
            <span className="text-base leading-tight tabular-nums">{inColumn(c).length}</span>
          </button>
        ))}
      </div>

      <ViewTransition key={tab} enter={SLIDE} exit={SLIDE} default="none">
        <section aria-label={column.label} className="mt-4 grid gap-3 lg:hidden">
          {list.map((x) => <IncidentCard key={x.id} incident={x} alarms={alarmsOf(shop.data, x.id)} />)}
          {list.length === 0 && <p className="rounded-2xl bg-white p-4 text-sm text-soft">{column.empty}</p>}
        </section>
      </ViewTransition>

      {/* 桌機：五個階段並排，窄螢幕可左右捲動。卡片可以拖到下一個階段，鍵盤與手機改用事件詳情裡的按鈕。 */}
      <div className="hidden auto-cols-[minmax(15rem,1fr)] grid-flow-col gap-3 overflow-x-auto pb-2 lg:-mb-8 lg:grid">
        {COLUMNS.map((c) => {
          const items = inColumn(c);
          const target = dragged && !c.status.includes(dragged.status) ? dropOf(dragged, c.key) : null;
          const dimmed = dragged && !target && !c.status.includes(dragged.status);
          return (
            <section
              key={c.key}
              aria-label={c.label}
              onDragOver={(e) => {
                if (!target) return;
                e.preventDefault();
                e.dataTransfer.dropEffect = "move";
                if (overKey !== c.key) setOverKey(c.key);
              }}
              onDragLeave={(e) => {
                if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setOverKey((k) => (k === c.key ? null : k));
              }}
              onDrop={(e) => { e.preventDefault(); dropOn(c.key); }}
              className={`flex min-h-[calc(100dvh-9.5rem)] flex-col gap-2 rounded-2xl p-2 ring-inset transition-[opacity,box-shadow,background-color] ${
                overKey === c.key ? "bg-sky-bg ring-2 ring-sky" : target ? "bg-steel/60 ring-2 ring-sky/40" : "bg-steel/60"
              } ${dimmed ? "opacity-45" : ""}`}
            >
              <h2 className="flex items-baseline justify-between px-2 pt-1 pb-1 text-sm font-semibold">
                {c.label}<span className="text-soft tabular-nums">{items.length}</span>
              </h2>
              {target && <p className="px-2 text-xs font-medium text-sky">{HINT[target.type]}</p>}
              {items.map((x) => {
                const pending = move.isPending && move.variables?.id === x.id;
                return (
                  <div
                    key={x.id}
                    draggable={!pending}
                    onDragStart={(e) => {
                      e.dataTransfer.effectAllowed = "move";
                      e.dataTransfer.setData("text/plain", x.id);
                      setFeedback("");
                      move.reset();
                      setDragId(x.id);
                    }}
                    onDragEnd={() => { setDragId(null); setOverKey(null); }}
                    className={`cursor-grab rounded-2xl active:cursor-grabbing ${dragId === x.id ? "opacity-40" : ""} ${pending ? "animate-pulse" : ""}`}
                  >
                    <IncidentCard incident={x} alarms={alarmsOf(shop.data, x.id)} compact />
                  </div>
                );
              })}
              {items.length === 0 && <p className="px-2 text-xs text-soft">{c.empty}</p>}
            </section>
          );
        })}
      </div>

      {asking && (
        <DropDialog
          key={asking.incident.id}
          incident={asking.incident}
          drop={asking.drop}
          busy={move.isPending}
          error={move.error?.message}
          onSubmit={(action) => send(asking.incident.id, action)}
          onCancel={() => { setAsking(null); move.reset(); }}
        />
      )}
    </main>
  );
}
