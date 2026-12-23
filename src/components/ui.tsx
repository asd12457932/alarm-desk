import type { ReactNode } from "react";
import { technicianOf } from "@/domain/catalog";
import { impactOf } from "@/domain/rules";
import type { Alarm, IncidentStatus, PartKind } from "@/domain/types";

export function Notice({ tone, children }: { tone: "alarm" | "calm" | "dusk"; children: ReactNode }) {
  const color = {
    alarm: "border-alarm bg-blush text-alarm",
    calm: "border-calm bg-calm-bg text-calm",
    dusk: "border-dusk bg-dusk-bg text-dusk",
  }[tone];
  return <div role={tone === "alarm" ? "alert" : "status"} className={`rounded-xl border px-3 py-2.5 text-sm ${color}`}>{children}</div>;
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

const TONE = {
  pink: "bg-alarm-bg text-alarm",
  yellow: "bg-dusk-bg text-dusk",
  orange: "bg-ember-bg text-ember",
  green: "bg-calm-bg text-calm",
  blue: "bg-sky-bg text-sky",
  gray: "bg-steel text-soft",
};
export type Tone = keyof typeof TONE;

export function Pill({ tone, children }: { tone: Tone; children: ReactNode }) {
  return <span className={`inline-block max-w-full truncate rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${TONE[tone]}`}>{children}</span>;
}

const STATUS: Record<IncidentStatus, [label: string, tone: Tone]> = {
  triage: ["待判斷", "pink"],
  holding: ["先不派人", "yellow"],
  prep: ["待確認備料", "blue"],
  short: ["缺料", "orange"],
  go: ["可出發", "green"],
  verifying: ["待恢復", "yellow"],
  closed: ["已結案", "gray"],
};

export function StatusTag({ status }: { status: IncidentStatus }) {
  const [label, tone] = STATUS[status];
  return <Pill tone={tone}>{label}</Pill>;
}

export function KindTag({ kind }: { kind: PartKind }) {
  return <Pill tone={kind === "must" ? "blue" : "gray"}>{kind === "must" ? "必帶" : "備用"}</Pill>;
}

export function ImpactTag({ alarms }: { alarms: Alarm[] }) {
  const impact = impactOf(alarms);
  return <Pill tone={({ loss: "pink", unknown: "yellow", watch: "gray" } as const)[impact.level]}>{impact.text}</Pill>;
}

/** 一個圓點代表一則告警：紅色實心未恢復，綠色空心已恢復。全站同一個記號。 */
export function AlarmDot({ active, className = "size-2" }: { active: boolean; className?: string }) {
  return <span aria-hidden className={`inline-block shrink-0 rounded-full border-[1.5px] ${active ? "border-alarm bg-alarm" : "border-calm bg-white"} ${className}`} />;
}

export function Ticks({ alarms }: { alarms: Alarm[] }) {
  const cleared = alarms.filter((a) => a.clearedAt !== null).length;
  return (
    <span role="img" aria-label={`${alarms.length} 則告警，${cleared} 則已恢復`} className="inline-flex flex-wrap items-center gap-1">
      {alarms.slice(0, 16).map((a) => <AlarmDot key={a.id} active={a.clearedAt === null} />)}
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
      className={`grid size-6 shrink-0 place-items-center rounded-full text-xs font-medium ${name ? "bg-steel text-ink" : "border border-dashed border-edge"}`}
    >
      {name?.[0]}
    </span>
  );
}

const clock = new Intl.DateTimeFormat("zh-TW", { hour: "2-digit", minute: "2-digit", hour12: false, timeZone: "Asia/Taipei" });
export const timeOf = (at: number) => clock.format(at);
