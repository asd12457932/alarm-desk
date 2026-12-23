import type { Metadata } from "next";
import { PageTransition } from "@/components/page-transition";
import { PartsTable } from "@/components/parts-table";

export const metadata: Metadata = { title: "零件庫存｜案場值班台" };

export default function Page() {
  return <PageTransition><PartsTable /></PageTransition>;
}
