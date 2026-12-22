import { deviceOf } from "@/domain/catalog";
import type { Alarm } from "@/domain/types";
import { timeOf } from "./ui";

/** 告警時間軸：左緣對齊就代表同時發生，讓人自己看出為什麼併成一件。 */
export function Timeline({ alarms, now }: { alarms: Alarm[]; now: number }) {
  const end = Math.max(now, ...alarms.map((a) => a.clearedAt ?? now));
  const first = Math.min(...alarms.map((a) => a.raisedAt));
  const start = first - Math.max(60_000, (end - first) * 0.06);
  const at = (t: number) => ((t - start) / (end - start)) * 100;
  return (
    <div className="mt-1.5 rounded-xl bg-tray text-xs">
      <ul className="py-1.5">
        {alarms.map((a) => {
          const device = deviceOf(a.deviceId);
          const active = a.clearedAt === null;
          return (
            <li key={a.id} className="grid grid-cols-[6.5rem_minmax(0,1fr)_3rem] items-center gap-2 px-3 py-1.5">
              <span className="truncate">{device?.name} <span className="text-soft">{device?.brand}</span></span>
              <span aria-hidden className="relative h-3 rounded-full bg-steel">
                <span
                  className={`absolute inset-y-0 min-w-3 rounded-full ${active ? "bg-alarm" : "border border-calm bg-calm-bg"}`}
                  style={{ left: `${at(a.raisedAt)}%`, right: `${100 - at(a.clearedAt ?? end)}%` }}
                />
              </span>
              <span className={`text-right font-medium ${active ? "text-alarm" : "text-calm"}`}>{active ? "未恢復" : "已恢復"}</span>
            </li>
          );
        })}
      </ul>
      <p className="flex justify-between border-t border-rule px-3 py-1.5 text-soft">
        <span>{timeOf(first)} 第一則</span>
        <span>現在 {timeOf(now)}</span>
      </p>
    </div>
  );
}
