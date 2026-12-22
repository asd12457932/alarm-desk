import { Suspense } from "react";
import { Board } from "@/components/board";

export default function Page() {
  return (
    <Suspense>
      <Board />
    </Suspense>
  );
}
