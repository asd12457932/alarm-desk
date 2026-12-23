const PATHS = {
  home: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
  board: "M4 4h4v16H4zM10 4h4v10h-4zM16 4h4v13h-4z",
  bell: "M6 17v-6a6 6 0 0112 0v6M4 17h16M10 20.5h4",
  flask: "M9 3h6M10 3v6l-5 9a2 2 0 001.700 3h10.600a2 2 0 001.700-3l-5-9V3M7.500 15h9",
  box: "M4 8l8-4 8 4v8l-8 4-8-4zM4 8l8 4 8-4M12 12v8",
  phone: "M7 3h10v18H7zM11 18h2",
  alert: "M12 4l9 16H3zM12 10v5M12 17.5v.5",
  wrench: "M14.5 6.5a4 4 0 015-1l-3 3 1 2 2 1 2-3a4 4 0 01-5.500 5L8 21l-4-4 8-7.500a4 4 0 012.500-3z",
  check: "M12 3a9 9 0 100 18 9 9 0 000-18zM8 12l3 3 5-6",
  bolt: "M13 3L5 14h6l-1 7 8-11h-6z",
  link: "M9 7H7a5 5 0 000 10h2M15 7h2a5 5 0 010 10h-2M4 4l16 16",
  heat: "M10 14V5a2 2 0 114 0v9a4 4 0 11-4 0zM12 9v8",
  low: "M4 5v15h16M8 9l4 4 3-2 4 5",
  search: "M11 4a7 7 0 100 14 7 7 0 000-14zM16 16l5 5",
  spark: "M10 4l1.800 5.200L17 11l-5.200 1.800L10 18l-1.800-5.200L3 11l5.200-1.800zM18 3v4M16 5h4M19 16v4M17 18h4",
} as const;

export type IconName = keyof typeof PATHS;

export function Icon({ name, className = "size-4" }: { name: IconName; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 ${className}`} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinejoin="round" strokeLinecap="round">
      <path d={PATHS[name]} />
    </svg>
  );
}
