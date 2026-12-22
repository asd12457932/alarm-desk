import type { Metadata } from "next";
import { Suspense } from "react";
import { TechTasks } from "@/components/tech-tasks";

export const metadata: Metadata = { title: "師傅任務｜案場值班台" };

export default function Page() {
  return (
    <Suspense>
      <TechTasks />
    </Suspense>
  );
}
