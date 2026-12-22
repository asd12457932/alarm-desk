import { incidentTitle, mergeReason, siteName } from "@/domain/rules";
import type { Alarm, AlarmKind, Incident } from "@/domain/types";
import { openIncident } from "@/lib/incident-param";
import { Icon, type IconName } from "./icon";
import { Avatar, ImpactTag, StatusTag, Ticks } from "./ui";

const KIND_ICON: Record<AlarmKind, IconName> = { comm: "link", grid: "bolt", stop: "alert", temp: "heat", low: "low" };

/** detailed：總覽的清單有足夠寬度，直接說明為什麼併成一件。 */
export function IncidentCard({ incident, alarms, detailed = false }: { incident: Incident; alarms: Alarm[]; detailed?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => openIncident(incident.id)}
      aria-haspopup="dialog"
      className="block w-full cursor-pointer rounded-2xl border border-transparent bg-tray p-4 text-left hover:border-edge"
    >
      <ImpactTag alarms={alarms} />
      <span className="mt-2 flex items-start gap-1.5 font-medium">
        <Icon name={KIND_ICON[incident.kind]} className="mt-0.5 size-5" />
        <span className="min-w-0 break-words">{incidentTitle(incident, alarms)}</span>
      </span>
      <span className="mt-1 block text-sm text-soft">{siteName(incident.siteId)}</span>
      {detailed && <span className="mt-1 block text-sm text-soft">{mergeReason(incident, alarms)}</span>}
      <span className="mt-3 flex min-h-6 flex-wrap items-center justify-between gap-2 text-xs text-soft">
        <span className="flex items-center gap-2"><Ticks alarms={alarms} />{alarms.length} 則告警</span>
        {detailed ? (
          <span className="text-sm font-medium text-brand">決定怎麼處理</span>
        ) : (
          <span className="flex items-center gap-2">
            {(incident.status === "short" || incident.status === "prep") && <StatusTag status={incident.status} />}
            <Avatar technicianId={incident.technicianId} />
          </span>
        )}
      </span>
    </button>
  );
}
