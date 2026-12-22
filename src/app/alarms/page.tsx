import type { Metadata } from "next";
import { AlarmsTable } from "@/components/alarms-table";

export const metadata: Metadata = { title: "原始告警｜案場值班台" };

export default function Page() {
  return <AlarmsTable />;
}
