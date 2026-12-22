import { incidentTitle, siteName } from "@/domain/rules";
import type { Alarm, Incident } from "@/domain/types";
import { Avatar, ImpactText, StatusTag, Ticks } from "./ui";

export function IncidentCard({ incident, alarms, onOpen }: { incident: Incident; alarms: Alarm[]; onOpen: () => void }) {
  return (
    <button
      type="button"
      onClick={onOpen}
      aria-haspopup="dialog"
      className="block w-full cursor-pointer rounded border border-rule bg-white p-3 text-left text-sm shadow-xs hover:border-edge hover:shadow-sm"
    >
      <span className="block text-xs text-soft">{siteName(incident.siteId)}</span>
      <span className="block font-semibold break-words">{incidentTitle(incident, alarms)}</span>
      <span className="mt-1 block text-xs"><ImpactText alarms={alarms} /></span>
      <span className="mt-2 flex items-center gap-2 text-xs text-soft">
        <Ticks alarms={alarms} />
        {alarms.length} 則告警
      </span>
      <span className="mt-2 flex min-h-6 items-center justify-between gap-2">
        <span className="font-mono text-xs text-soft">{incident.id}</span>
        <span className="flex items-center gap-2">
          {(incident.status === "short" || incident.status === "prep") && <StatusTag status={incident.status} />}
          <Avatar technicianId={incident.technicianId} />
        </span>
      </span>
    </button>
  );
}
