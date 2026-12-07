import type { CSSProperties } from "react";
import { BG, PRICES, ProductArt } from "./ProductArt";

type Item = { t: string; c: string };

/**
 * Кожна картка падає окремо: своя ширина, позиція по горизонталі, нахил і глибина.
 * Цикл однаковий для всіх (CYCLE), а старт зсунутий — тому одночасно в кадрі 3–5 карток.
 */
const CYCLE = 32; // секунд на повний цикл однієї картки
const FALL = 50; // % циклу, коли картка видима (решту часу чекає над кадром)
// Сусідні за часом картки чергуються ліворуч/праворуч, щоб потік був рівномірним.
const CARDS = [
  { left: 4, w: 46, tilt: -6, z: 3 },
  { left: 54, w: 40, tilt: 5, z: 2 },
  { left: 26, w: 48, tilt: -3, z: 4 },
  { left: 58, w: 38, tilt: 7, z: 1 },
  { left: 8, w: 42, tilt: 4, z: 3 },
  { left: 46, w: 44, tilt: -5, z: 4 },
  { left: 16, w: 40, tilt: 6, z: 2 },
  { left: 56, w: 42, tilt: -4, z: 3 },
  { left: 32, w: 36, tilt: 3, z: 1 },
  { left: 60, w: 38, tilt: -7, z: 4 },
];

function Card({ i, item }: { i: number; item: Item }) {
  return (
    <div className="group/card overflow-hidden rounded-2xl border border-gold/30 bg-ink-2 shadow-[0_40px_70px_-25px_rgba(0,0,0,.95)] transition hover:border-gold/80">
      <div className={`relative bg-gradient-to-br ${BG[i]} px-6 py-6`}>
        <ProductArt i={i} className="mx-auto block max-h-56 w-full drop-shadow-[0_14px_20px_rgba(0,0,0,.55)] transition duration-700 group-hover/card:scale-105" />
        <span className="pointer-events-none absolute inset-0 bg-[linear-gradient(115deg,transparent_35%,rgba(255,243,208,.16)_50%,transparent_65%)] bg-[length:250%_100%] [animation:shimmer_5s_linear_infinite]" />
        {i % 3 === 0 && <span className="badge absolute left-3 top-3 bg-gold text-ink">VIP</span>}
        {i % 4 === 1 && <span className="badge absolute right-3 top-3 border border-gold/50 bg-ink/70 text-gold-2">✓</span>}
      </div>
      <div className="space-y-0.5 px-4 py-3">
        <p className="text-[10px] uppercase tracking-[.2em] text-muted">{item.c}</p>
        <p className="line-clamp-2 text-sm leading-snug text-ivory/90">{item.t}</p>
        <p className="h-serif gold-text text-2xl">{PRICES[i]}</p>
      </div>
    </div>
  );
}

export default function FallingCards({ items }: { items: Item[] }) {
  return (
    <div className="falling relative h-[520px] w-full overflow-hidden sm:h-[620px] [mask-image:linear-gradient(to_bottom,transparent,#000_12%,#000_88%,transparent)]">
      {CARDS.map((c, i) => {
        const depth = c.z / 4; // 0.25…1: менші й дальші картки трохи тьмяніші
        const style = {
          "--l": `${c.left}%`,
          "--w": `${c.w}%`,
          zIndex: c.z,
          animationDuration: `${CYCLE}s`,
          animationDelay: `${-(CYCLE - (i * CYCLE) / CARDS.length)}s`,
          "--tilt": `${c.tilt}deg`,
          filter: depth < 0.5 ? "brightness(.7) blur(.6px)" : depth < 1 ? "brightness(.88)" : undefined,
        } as CSSProperties;
        return (
          <div key={i} className="falling-card absolute top-0 h-full" style={style}>
            <div className="falling-card-inner">
              <Card i={i} item={items[i]} />
            </div>
          </div>
        );
      })}
    </div>
  );
}
