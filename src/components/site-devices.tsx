import { DEVICES, KIND, SITES } from "@/domain/catalog";
import { activeAlarms } from "@/domain/rules";
import type { Alarm, AlarmKind, Device } from "@/domain/types";
import { openIncident } from "@/lib/incident-param";
import { Pill, type Tone } from "./ui";

// 同一台有多種告警時，顯示對發電影響最大的那一種。
const ORDER: AlarmKind[] = ["grid", "stop", "comm", "temp", "low"];
const TONE: Record<AlarmKind, Tone> = { grid: "pink", stop: "pink", comm: "yellow", temp: "orange", low: "orange" };
const ARRAY: Partial<Record<Tone, string>> = {
  pink: "bg-alarm-bg text-alarm/35",
  yellow: "bg-dusk-bg text-dusk/30",
  orange: "bg-ember-bg text-ember/30",
  green: "bg-calm-bg text-calm/30",
};

/** 每個案場一張卡：上方是閘道狀態，底下一格一台變流器。點有告警的格子開啟事件。 */
export function SiteDevices({ alarms }: { alarms: Alarm[] }) {
  const active = activeAlarms(alarms);
  const worst = (d: Device) =>
    active.filter((a) => a.deviceId === d.id).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))[0] as Alarm | undefined;

  return (
    <ul className="grid gap-3 lg:grid-cols-2 xl:grid-cols-3">
      {SITES.map((site) => {
        const devices = DEVICES.filter((d) => d.siteId === site.id);
        const gateway = devices.find((d) => d.gatewayId === null)!;
        return (
          <li key={site.id} className="panel">
            <div className="flex items-center justify-between gap-3">
              <p><span className="font-semibold">{site.name}</span><span className="ml-2 text-xs text-soft">{site.kw} kW</span></p>
              {worst(gateway) ? <Pill tone="yellow">閘道斷線</Pill> : <Pill tone="green">閘道正常</Pill>}
            </div>
            <ul className="mt-3 grid grid-cols-4 gap-2">
              {devices.filter((d) => d.gatewayId !== null).map((d) => {
                const alarm = worst(d);
                const tone = alarm ? TONE[alarm.kind] : "green";
                const body = (
                  <>
                    <span aria-hidden className={`array block h-9 rounded-lg ${ARRAY[tone]}`} />
                    <span className="mt-1 block truncate text-[0.6875rem] text-soft">{d.name.replace("變流器 ", "#")}・{d.brand}</span>
                    <span className={`block truncate text-xs ${alarm ? "font-semibold" : "text-soft"}`}>{alarm ? KIND[alarm.kind].label : "正常"}</span>
                  </>
                );
                return (
                  <li key={d.id} className="min-w-0">
                    {alarm ? (
                      <button type="button" aria-haspopup="dialog" aria-label={`${d.name}：${KIND[alarm.kind].label}，開啟事件`} className="w-full cursor-pointer rounded-xl text-left active:opacity-70" onClick={() => openIncident(alarm.incidentId)}>{body}</button>
                    ) : (
                      <div>{body}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          </li>
        );
      })}
    </ul>
  );
}
