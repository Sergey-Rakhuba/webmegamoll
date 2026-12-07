const P: Record<string, string> = {
  car: "M5 16h14M6 16l1.5-5h9L18 16M4 16v3h3v-3m10 0v3h3v-3M8 13.5h.01M16 13.5h.01",
  bike: "M5.5 17a3 3 0 100-6 3 3 0 000 6zm13 0a3 3 0 100-6 3 3 0 000 6zM5.5 14l4-6h4l5 6M9.5 8H7",
  wrench: "M14.5 4.5a4 4 0 00-5 5L4 15l3 3 5.5-5.5a4 4 0 005-5l-2.5 2.5-2-.5-.5-2z",
  home: "M4 11l8-6 8 6v8H4zM10 19v-5h4v5",
  building: "M6 20V4h9v16M15 9h3v11M9 7h3M9 10h3M9 13h3M4 20h16",
  store: "M4 9l1.5-4h13L20 9M4 9h16v2a2.5 2.5 0 01-5 0 2.5 2.5 0 01-5 0 2.5 2.5 0 01-5 0zM5 12v8h14v-8M10 20v-5h4v5",
  phone: "M8 3h8v18H8zM11 18h2",
  laptop: "M5 6h14v9H5zM3 18h18",
  tv: "M3 6h18v11H3zM8 21h8M9 2l3 3 3-3",
  sofa: "M4 12V9a2 2 0 012-2h12a2 2 0 012 2v3M3 12h18v5H3zM5 17v2M19 17v2",
  shirt: "M8 4l-4 3 2 3 2-1v11h8V9l2 1 2-3-4-3a4 4 0 01-8 0z",
  briefcase: "M4 8h16v11H4zM9 8V5h6v3M4 13h16",
  tools: "M4 20l7-7M14 4l6 6-3 3-6-6zM3 17l4 4",
  baby: "M12 4a7 7 0 100 14 7 7 0 000-14zM9.5 10h.01M14.5 10h.01M9.5 13.5a3 3 0 005 0",
  paw: "M12 13c-3 0-5 3-5 5s2 2 5 2 5 0 5-2-2-5-5-5zM6 9a1.5 2 0 100 .1M18 9a1.5 2 0 100 .1M9.5 5.5a1.5 2 0 100 .1M14.5 5.5a1.5 2 0 100 .1",
  ball: "M12 3a9 9 0 100 18 9 9 0 000-18zM3.5 9h17M3.5 15h17M12 3c-3 3-3 15 0 18M12 3c3 3 3 15 0 18",
};

export default function CategoryIcon({ name, className = "h-7 w-7" }: { name: string | null; className?: string }) {
  const d = P[name ?? ""] ?? "M12 3l3 6 6 .9-4.5 4.3 1 6.3L12 17.5 6.5 20.5l1-6.3L3 9.9 9 9z";
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth={1.4} strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      <path d={d} />
    </svg>
  );
}
