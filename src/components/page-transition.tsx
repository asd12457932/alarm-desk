import { ViewTransition, type ReactNode } from "react";

/**
 * 切換分頁時整頁左右滑動：往右邊的分頁走，內容往左出；反之往右。
 * 方向由連結的 transitionTypes 決定（見 app-shell 的 navTypes）。
 * 要放在每個 page.tsx 裡，放在 layout 不會觸發 enter / exit。
 */
export function PageTransition({ children }: { children: ReactNode }) {
  const slide = { "nav-forward": "nav-forward", "nav-back": "nav-back", default: "none" };
  return (
    <ViewTransition enter={slide} exit={slide} default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
