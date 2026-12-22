import type { ReactNode } from "react";
import { technicianOf } from "@/domain/catalog";
import { impactOf } from "@/domain/rules";
import type { Alarm, IncidentStatus, PartKind } from "@/domain/types";

export function Notice({ tone, children }: { tone: "alarm" | "calm" | "dusk"; children: ReactNode }) {
  const color = {
    alarm: "border-alarm bg-alarm-bg text-alarm",
    calm: "border-calm bg-calm-bg text-calm",
    dusk: "border-dusk bg-dusk-bg text-dusk",
  }[tone];
  return <div role={tone === "alarm" ? "alert" : "status"} className={`rounded border px-3 py-2.5 text-sm ${color}`}>{children}</div>;
}

/** 讀取中與讀取失敗的共用畫面。 */
export function LoadState({ error, onRetry, label }: { error: Error | null; onRetry: () => void; label: string }) {
  if (!error) return <p role="status" className="py-6 text-soft">正在讀取{label}…</p>;
  return (
    <Notice tone="alarm">
      <p>{error.message}</p>
      <button type="button" className="btn-quiet mt-2" onClick={onRetry}>重新讀取</button>
    </Notice>
  );
}

const STATUS: Record<IncidentStatus, [label: string, className: string]> = {
  triage: ["待判斷", "bg-alarm-bg text-alarm"],
  holding: ["先不派人", "bg-dusk-bg text-dusk"],
  prep: ["待確認備料", "bg-wash text-cell"],
  short: ["缺料", "bg-alarm-bg text-alarm"],
  go: ["可出發", "bg-wash text-cell"],
  verifying: ["待恢復", "bg-dusk-bg text-dusk"],
  closed: ["已結案", "bg-calm-bg text-calm"],
};
export const statusLabel = (status: IncidentStatus) => STATUS[status][0];

const TAG = "rounded px-1.5 py-0.5 text-xs font-semibold whitespace-nowrap";

export function StatusTag({ status }: { status: IncidentStatus }) {
  const [label, className] = STATUS[status];
  return <span className={`${TAG} ${className}`}>{label}</span>;
}

export function KindTag({ kind }: { kind: PartKind }) {
  return kind === "must" ? (
    <span className={`${TAG} shrink-0 bg-ink text-white`}>必帶</span>
  ) : (
    <span className="shrink-0 rounded border border-edge px-1.5 text-xs leading-5 text-soft">備用</span>
  );
}

export function ImpactText({ alarms }: { alarms: Alarm[] }) {
  const impact = impactOf(alarms);
  const color = { loss: "font-semibold text-alarm", unknown: "font-semibold text-dusk", watch: "text-soft" }[impact.level];
  return <span className={color}>{impact.text}</span>;
}

/** 一格代表一則告警：紅色未恢復，綠色空心已恢復。 */
export function Ticks({ alarms }: { alarms: Alarm[] }) {
  const cleared = alarms.filter((a) => a.clearedAt !== null).length;
  return (
    <span role="img" aria-label={`${alarms.length} 則告警，${cleared} 則已恢復`} className="inline-flex items-center gap-[3px]">
      {alarms.slice(0, 16).map((a) => (
        <span key={a.id} className={`h-3.5 w-[5px] rounded-[1px] border ${a.clearedAt === null ? "border-alarm bg-alarm" : "border-calm"}`} />
      ))}
    </span>
  );
}

/** 師傅頭像：用姓氏代表；未指派時是虛線空圈。 */
export function Avatar({ technicianId }: { technicianId: string | null }) {
  const name = technicianOf(technicianId)?.name;
  return (
    <span
      role="img"
      aria-label={name ?? "尚未指派"}
      title={name ?? "尚未指派"}
      className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-semibold ${name ? "bg-cell text-white" : "border border-dashed border-edge"}`}
    >
      {name?.[0]}
    </span>
  );
}

const clock = new Intl.DateTimeFormat("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Taipei" });
export const timeOf = (at: number) => clock.format(at);
