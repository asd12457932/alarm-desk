"use client";

import { useSearchParams } from "next/navigation";
import { alarmsOf } from "@/domain/rules";
import { useShop } from "@/lib/api";
import { openIncident } from "@/lib/incident-param";
import { IncidentDetail } from "./incident-detail";
import { Notice } from "./ui";

/** 任何頁面的網址帶 ?incident= 都能直接開啟事件，不用跳回看板。 */
export function IncidentHost() {
  const id = useSearchParams().get("incident");
  return id ? <Opened id={id} /> : null;
}

function Opened({ id }: { id: string }) {
  const shop = useShop();
  if (!shop.data) return null;
  const incident = shop.data.incidents.find((i) => i.id === id);
  if (!incident) {
    return <div className="fixed inset-x-4 bottom-4 z-10 mx-auto max-w-md"><Notice tone="alarm">找不到事件 {id}，可能已還原示範資料。</Notice></div>;
  }
  return (
    <IncidentDetail key={id} incident={incident} alarms={alarmsOf(shop.data, id)} stock={shop.data.stock} now={shop.data.now} onClose={() => openIncident(null)} />
  );
}
