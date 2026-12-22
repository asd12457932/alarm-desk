import type { Metadata } from "next";
import { PartsTable } from "@/components/parts-table";

export const metadata: Metadata = { title: "零件庫存｜案場值班台" };

export default function Page() {
  return <PartsTable />;
}
