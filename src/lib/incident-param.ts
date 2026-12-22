/** 開啟的事件放在網址，重新整理、分享連結與上一頁都能用。 */
export function openIncident(id: string | null) {
  const url = new URL(window.location.href);
  if (id) url.searchParams.set("incident", id);
  else url.searchParams.delete("incident");
  window.history.pushState(null, "", url);
}
