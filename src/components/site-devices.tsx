import { DEVICES, KIND, SITES } from "@/domain/catalog";
import { activeAlarms } from "@/domain/rules";
import type { Alarm, AlarmKind, Device } from "@/domain/types";
import { openIncident } from "@/lib/incident-param";
import { Icon } from "./icon";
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

/** 用設備的實際連線關係呈現：閘道在左，底下的變流器在右。 */
export function SiteDevices({ alarms }: { alarms: Alarm[] }) {
  const active = activeAlarms(alarms);
  const worst = (d: Device) =>
    active.filter((a) => a.deviceId === d.id).sort((a, b) => ORDER.indexOf(a.kind) - ORDER.indexOf(b.kind))[0] as Alarm | undefined;

  return (
    <ul className="mt-4 grid gap-3">
      {SITES.map((site) => {
        const devices = DEVICES.filter((d) => d.siteId === site.id);
        const gateway = devices.find((d) => d.gatewayId === null)!;
        return (
          <li key={site.id} className="grid items-center gap-x-5 gap-y-3 rounded-2xl bg-tray p-4 sm:grid-cols-[8.5rem_minmax(0,1fr)]">
            <div>
              <p className="font-medium">{site.name}</p>
              <p className="text-xs text-soft">{site.kw} kW</p>
              <p className="mt-1.5">{worst(gateway) ? <Pill tone="yellow">閘道斷線</Pill> : <Pill tone="green">閘道正常</Pill>}</p>
            </div>
            <ul className="grid grid-cols-2 gap-2.5 xl:grid-cols-4">
              {devices.filter((d) => d.gatewayId !== null).map((d) => {
                const alarm = worst(d);
                const tone = alarm ? TONE[alarm.kind] : "green";
                const body = (
                  <>
                    <span aria-hidden className={`array grid h-11 place-items-center overflow-hidden rounded-lg ${ARRAY[tone]}`} />
                    <span className="mt-1.5 flex items-center justify-between gap-1 text-xs"><span>{d.name}</span><span className="text-soft">{d.brand}</span></span>
                    <span className={`flex items-center gap-1 text-xs ${alarm ? "font-medium" : "text-soft"}`}>
                      {alarm && <Icon name="alert" className="size-3.5" />}{alarm ? KIND[alarm.kind].label : "正常"}
                    </span>
                  </>
                );
                return (
                  <li key={d.id}>
                    {alarm ? (
                      <button type="button" aria-haspopup="dialog" className="w-full cursor-pointer rounded-xl bg-white p-2 text-left outline-edge hover:outline" onClick={() => openIncident(alarm.incidentId)}>{body}</button>
                    ) : (
                      <div className="rounded-xl bg-white p-2">{body}</div>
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
