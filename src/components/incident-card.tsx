import { incidentTitle, mergeReason, siteName } from "@/domain/rules";
import type { Alarm, AlarmKind, Incident } from "@/domain/types";
import { openIncident } from "@/lib/incident-param";
import { Chevron } from "./app-shell";
import { Icon, type IconName } from "./icon";
import { Avatar, ImpactTag, StatusTag, Ticks } from "./ui";

const KIND_ICON: Record<AlarmKind, IconName> = { comm: "link", grid: "bolt", stop: "alert", temp: "heat", low: "low" };

/**
 * detailed：總覽的待判斷清單，直接說明為什麼併成一件。
 * compact：桌機看板的窄欄，省掉圖示讓標題有地方放。
 */
export function IncidentCard({ incident, alarms, detailed = false, compact = false }: { incident: Incident; alarms: Alarm[]; detailed?: boolean; compact?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => openIncident(incident.id)}
      aria-haspopup="dialog"
      className={`block w-full cursor-pointer rounded-2xl bg-white text-left ${compact ? "p-3" : "p-4"} transition-[background-color,box-shadow,scale] duration-150 active:scale-[0.985] active:bg-tray lg:hover:ring-1 lg:hover:ring-rule`}
    >
      <span className="flex items-start gap-3">
        <span className={`size-10 shrink-0 place-items-center rounded-full bg-tray ${compact ? "hidden" : "grid"}`}>
          <Icon name={KIND_ICON[incident.kind]} className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words">{incidentTitle(incident, alarms)}</span>
          <span className="block text-sm text-soft">{siteName(incident.siteId)}・{incident.id}</span>
        </span>
        {!compact && <span className="mt-2.5"><Chevron /></span>}
      </span>
      {detailed && <span className="mt-2.5 block text-sm text-soft">{mergeReason(incident, alarms)}</span>}
      <span className="mt-3 flex items-center gap-2 text-xs text-soft"><Ticks alarms={alarms} />{alarms.length} 則</span>
      {/* 標籤可以換行，頭像固定在右下角，窄欄也不會被擠出卡片。 */}
      <span className="mt-2 flex items-end gap-2">
        <span className="flex min-w-0 flex-1 flex-wrap items-center gap-1.5">
          <ImpactTag alarms={alarms} />
          {!detailed && (incident.status === "short" || incident.status === "prep") && <StatusTag status={incident.status} />}
        </span>
        {!detailed && <Avatar technicianId={incident.technicianId} />}
      </span>
    </button>
  );
}
