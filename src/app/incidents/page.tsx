import type { Metadata } from "next";
import { PageTransition } from "@/components/page-transition";
import { Board } from "@/components/board";

export const metadata: Metadata = { title: "事件看板｜案場值班台" };

export default function Page() {
  return <PageTransition><Board /></PageTransition>;
}
