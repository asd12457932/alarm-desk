import { incidentTitle, mergeReason, siteName } from "@/domain/rules";
import type { Alarm, AlarmKind, Incident } from "@/domain/types";
import { openIncident } from "@/lib/incident-param";
import { Chevron } from "./app-shell";
import { Icon, type IconName } from "./icon";
import { Avatar, ImpactTag, StatusTag, Ticks } from "./ui";

const KIND_ICON: Record<AlarmKind, IconName> = { comm: "link", grid: "bolt", stop: "alert", temp: "heat", low: "low" };

/** detailed：總覽的待判斷清單，直接說明為什麼併成一件。 */
export function IncidentCard({ incident, alarms, detailed = false }: { incident: Incident; alarms: Alarm[]; detailed?: boolean }) {
  return (
    <button
      type="button"
      onClick={() => openIncident(incident.id)}
      aria-haspopup="dialog"
      className="block w-full cursor-pointer rounded-2xl bg-white p-4 text-left active:bg-tray"
    >
      <span className="flex items-start gap-3">
        <span className="grid size-10 shrink-0 place-items-center rounded-full bg-tray">
          <Icon name={KIND_ICON[incident.kind]} className="size-5" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="block font-semibold break-words">{incidentTitle(incident, alarms)}</span>
          <span className="block text-sm text-soft">{siteName(incident.siteId)}・{incident.id}</span>
        </span>
        <span className="mt-2.5"><Chevron /></span>
      </span>
      {detailed && <span className="mt-2.5 block text-sm text-soft">{mergeReason(incident, alarms)}</span>}
      <span className="mt-3 flex min-h-6 flex-wrap items-center justify-between gap-2 text-xs text-soft">
        <span className="flex items-center gap-2"><Ticks alarms={alarms} />{alarms.length} 則</span>
        <span className="flex items-center gap-2">
          <ImpactTag alarms={alarms} />
          {!detailed && (incident.status === "short" || incident.status === "prep") && <StatusTag status={incident.status} />}
          {!detailed && <Avatar technicianId={incident.technicianId} />}
        </span>
      </span>
    </button>
  );
}
