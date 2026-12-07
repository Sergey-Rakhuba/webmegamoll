/**
 * Векторні ілюстрації товарів і послуг для анімації на головній.
 * SVG — чіткі на будь-якій роздільній здатності (Retina, 4K) і майже нічого не важать.
 */
type Art = { vb: string; body: React.ReactNode };

const G = (id: string, a: string, b: string, c?: string) => (
  <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stopColor={a} />
    {c && <stop offset=".5" stopColor={c} />}
    <stop offset="1" stopColor={b} />
  </linearGradient>
);
const gold = (id: string) => G(id, "#fff3d0", "#8a6a2c", "#c9a45c");

export const ARTS: Art[] = [
  // 0 — позашляховик
  {
    vb: "0 0 240 150",
    body: (
      <>
        <defs>{gold("c0g")}{G("c0b", "#2a2f36", "#0d0f12")}{G("c0w", "#9fb8d0", "#2b3a4a")}</defs>
        <ellipse cx="120" cy="128" rx="100" ry="7" fill="#000" opacity=".45" />
        <path d="M22 106 L28 84 Q32 76 44 74 L70 70 L92 50 Q98 45 108 45 L160 45 Q170 45 176 52 L194 72 L212 78 Q222 82 222 92 L222 106 Q222 112 214 112 L30 112 Q22 112 22 106Z" fill="url(#c0b)" stroke="url(#c0g)" strokeWidth="1.4" />
        <path d="M98 53 L106 50 L150 50 L156 72 L84 72Z" fill="url(#c0w)" opacity=".85" />
        <path d="M160 50 L170 51 L188 72 L164 72Z" fill="url(#c0w)" opacity=".7" />
        <path d="M30 92 L216 92" stroke="url(#c0g)" strokeWidth=".8" opacity=".7" />
        <rect x="204" y="82" width="14" height="5" rx="2" fill="#fff3d0" />
        <rect x="24" y="84" width="10" height="5" rx="2" fill="#c4505c" />
        {[66, 178].map((x) => (
          <g key={x}>
            <circle cx={x} cy="112" r="19" fill="#0b0a08" stroke="url(#c0g)" strokeWidth="1.5" />
            <circle cx={x} cy="112" r="10" fill="none" stroke="#c9a45c" strokeWidth="2" strokeDasharray="3 2.5" />
            <circle cx={x} cy="112" r="3" fill="#e8d29a" />
          </g>
        ))}
        <path d="M100 58 Q128 54 150 58" stroke="#fff" strokeOpacity=".5" strokeWidth="1.2" fill="none" />
      </>
    ),
  },
  // 1 — пентхаус
  {
    vb: "0 0 200 240",
    body: (
      <>
        <defs>{gold("c1g")}{G("c1s", "#3b2b4f", "#0f1b2b")}{G("c1w", "#ffe6a8", "#c9a45c")}</defs>
        <rect width="200" height="240" fill="url(#c1s)" />
        <circle cx="160" cy="44" r="14" fill="#fff3d0" opacity=".9" />
        {[[30, 40], [70, 22], [120, 30]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1" fill="#fff" />)}
        <rect x="48" y="70" width="104" height="170" fill="#14110d" stroke="url(#c1g)" strokeWidth="1.2" />
        <path d="M40 70 H160 M44 62 H156" stroke="url(#c1g)" strokeWidth="2" />
        <rect x="60" y="48" width="80" height="14" fill="#1c1913" stroke="url(#c1g)" />
        {Array.from({ length: 7 }).map((_, r) =>
          Array.from({ length: 4 }).map((__, c) => (
            <rect key={`${r}-${c}`} x={58 + c * 22} y={82 + r * 22} width="14" height="14" rx="1" fill={(r * 3 + c) % 4 === 0 ? "#1c1913" : "url(#c1w)"} opacity={(r + c) % 3 === 0 ? 0.55 : 0.95} />
          )),
        )}
        <path d="M30 240 V200 H48 M170 240 V210 H152" stroke="#2c271d" strokeWidth="2" fill="#0b0a08" />
        <path d="M70 52 l4 -6 l4 6 M120 52 l4 -6 l4 6" stroke="#4fae84" strokeWidth="1.5" fill="none" />
      </>
    ),
  },
  // 2 — годинник
  {
    vb: "0 0 200 200",
    body: (
      <>
        <defs>{gold("c2g")}<radialGradient id="c2d" cx=".4" cy=".35" r=".7"><stop offset="0" stopColor="#1f4f42" /><stop offset="1" stopColor="#081812" /></radialGradient></defs>
        <rect x="78" y="0" width="44" height="52" rx="6" fill="url(#c2g)" opacity=".9" />
        <rect x="78" y="148" width="44" height="52" rx="6" fill="url(#c2g)" opacity=".9" />
        {[10, 22, 34, 160, 172, 184].map((y) => <path key={y} d={`M80 ${y} H120`} stroke="#8a6a2c" strokeWidth=".8" />)}
        <circle cx="100" cy="100" r="58" fill="url(#c2g)" />
        <circle cx="100" cy="100" r="50" fill="url(#c2d)" stroke="#fff3d0" strokeWidth=".8" />
        <rect x="156" y="92" width="10" height="16" rx="3" fill="url(#c2g)" />
        {Array.from({ length: 12 }).map((_, i) => {
          const a = (i / 12) * Math.PI * 2;
          const r1 = i % 3 === 0 ? 38 : 42;
          return <line key={i} x1={(100 + r1 * Math.sin(a)).toFixed(2)} y1={(100 - r1 * Math.cos(a)).toFixed(2)} x2={(100 + 46 * Math.sin(a)).toFixed(2)} y2={(100 - 46 * Math.cos(a)).toFixed(2)} stroke="#e8d29a" strokeWidth={i % 3 === 0 ? 2.4 : 1} />;
        })}
        <line x1="100" y1="100" x2="100" y2="70" stroke="#fff3d0" strokeWidth="3" strokeLinecap="round" />
        <line x1="100" y1="100" x2="124" y2="112" stroke="#fff3d0" strokeWidth="2" strokeLinecap="round" />
        <line x1="100" y1="108" x2="100" y2="62" stroke="#c4505c" strokeWidth=".8" />
        <circle cx="100" cy="100" r="3.5" fill="#e8d29a" />
        <path d="M70 72 Q86 58 108 58" stroke="#fff" strokeOpacity=".25" strokeWidth="5" fill="none" strokeLinecap="round" />
      </>
    ),
  },
  // 3 — каблучка з діамантом
  {
    vb: "0 0 200 190",
    body: (
      <>
        <defs>{gold("c3g")}{G("c3d", "#ffffff", "#8fb3ff", "#dbe8ff")}<radialGradient id="c3h" cx=".5" cy=".5" r=".5"><stop offset="0" stopColor="#fff" stopOpacity=".6" /><stop offset="1" stopColor="#fff" stopOpacity="0" /></radialGradient></defs>
        <circle cx="100" cy="58" r="56" fill="url(#c3h)" />
        <ellipse cx="100" cy="124" rx="56" ry="52" fill="none" stroke="url(#c3g)" strokeWidth="11" />
        <ellipse cx="100" cy="124" rx="56" ry="52" fill="none" stroke="#fff3d0" strokeWidth="1.5" strokeOpacity=".6" strokeDasharray="40 300" strokeDashoffset="-30" />
        <path d="M84 76 L92 64 H108 L116 76 Z" fill="url(#c3g)" />
        <path d="M72 46 L84 28 H116 L128 46 L100 82 Z" fill="url(#c3d)" stroke="#fff" strokeWidth=".8" />
        <path d="M72 46 H128 M84 28 L92 46 L100 82 L108 46 L116 28 M92 46 L100 28 L108 46" stroke="#5c7bb5" strokeWidth=".7" fill="none" />
        {[[148, 30], [52, 22], [140, 70]].map(([x, y]) => <path key={x} d={`M${x} ${y - 7} L${x + 2} ${y - 2} L${x + 7} ${y} L${x + 2} ${y + 2} L${x} ${y + 7} L${x - 2} ${y + 2} L${x - 7} ${y} L${x - 2} ${y - 2}Z`} fill="#fff" />)}
      </>
    ),
  },
  // 4 — смартфон
  {
    vb: "0 0 160 220",
    body: (
      <>
        <defs>{gold("c4g")}{G("c4s", "#7a1f2b", "#0f3b2e", "#2b1d3a")}</defs>
        <rect x="30" y="10" width="100" height="200" rx="18" fill="#0b0a08" stroke="url(#c4g)" strokeWidth="2.5" />
        <rect x="36" y="16" width="88" height="188" rx="13" fill="url(#c4s)" />
        <rect x="64" y="22" width="32" height="9" rx="4.5" fill="#0b0a08" />
        <text x="80" y="78" textAnchor="middle" fontSize="30" fill="#fff3d0" fontFamily="Georgia, serif">16:02</text>
        <text x="80" y="94" textAnchor="middle" fontSize="7" fill="#e8d29a" letterSpacing="2">MONDAY</text>
        {[0, 1, 2, 3].map((i) => <rect key={i} x={46 + i * 18} y="170" width="12" height="12" rx="3.5" fill="#fff3d0" opacity={0.2 + i * 0.15} />)}
        <path d="M40 30 Q60 120 40 200" stroke="#fff" strokeOpacity=".12" strokeWidth="8" fill="none" />
        <rect x="132" y="60" width="3" height="26" rx="1.5" fill="url(#c4g)" />
      </>
    ),
  },
  // 5 — юридичні послуги (терези)
  {
    vb: "0 0 220 170",
    body: (
      <>
        <defs>{gold("c5g")}</defs>
        <path d="M110 22 V146" stroke="url(#c5g)" strokeWidth="4" />
        <circle cx="110" cy="18" r="6" fill="url(#c5g)" />
        <path d="M44 42 H176" stroke="url(#c5g)" strokeWidth="3" strokeLinecap="round" />
        <path d="M80 146 H140 L132 136 H88Z" fill="url(#c5g)" />
        {[48, 172].map((x, i) => (
          <g key={x} transform={i ? "translate(0 6)" : undefined}>
            <path d={`M${x} 42 L${x - 24} 96 M${x} 42 L${x + 24} 96`} stroke="#c9a45c" strokeWidth="1" />
            <path d={`M${x - 30} 96 Q${x} 122 ${x + 30} 96Z`} fill="url(#c5g)" />
          </g>
        ))}
        <path d="M100 60 H120 V98 H100Z" fill="#14110d" stroke="url(#c5g)" />
        <path d="M104 68 H116 M104 76 H116 M104 84 H112" stroke="#e8d29a" strokeWidth="1" />
      </>
    ),
  },
  // 6 — ноутбук
  {
    vb: "0 0 240 150",
    body: (
      <>
        <defs>{gold("c6g")}{G("c6s", "#16533f", "#0b0a08")}</defs>
        <rect x="44" y="14" width="152" height="100" rx="8" fill="#0b0a08" stroke="url(#c6g)" strokeWidth="2" />
        <rect x="52" y="22" width="136" height="84" rx="3" fill="url(#c6s)" />
        <path d="M60 92 L84 70 L102 82 L128 52 L150 66 L178 38" stroke="#e8d29a" strokeWidth="2" fill="none" strokeLinejoin="round" />
        {[60, 84, 102, 128, 150, 178].map((x, i) => <circle key={x} cx={x} cy={[92, 70, 82, 52, 66, 38][i]} r="2.5" fill="#fff3d0" />)}
        <path d="M20 118 H220 L208 132 Q206 136 200 136 H40 Q34 136 32 132Z" fill="url(#c6g)" />
        <rect x="104" y="118" width="32" height="5" rx="2" fill="#8a6a2c" />
      </>
    ),
  },
  // 7 — диван
  {
    vb: "0 0 240 140",
    body: (
      <>
        <defs>{gold("c7g")}{G("c7v", "#a3354a", "#4a1019")}</defs>
        <ellipse cx="120" cy="128" rx="104" ry="6" fill="#000" opacity=".4" />
        <path d="M40 40 Q40 22 60 22 H180 Q200 22 200 40 V78 H40Z" fill="url(#c7v)" />
        {[80, 120, 160].map((x) => <path key={x} d={`M${x} 28 V74`} stroke="#3a0c14" strokeWidth="1.2" />)}
        <rect x="20" y="58" width="34" height="56" rx="14" fill="url(#c7v)" stroke="#c9a45c" strokeOpacity=".4" />
        <rect x="186" y="58" width="34" height="56" rx="14" fill="url(#c7v)" stroke="#c9a45c" strokeOpacity=".4" />
        <rect x="46" y="74" width="148" height="32" rx="8" fill="url(#c7v)" />
        <path d="M120 76 V104" stroke="#3a0c14" strokeWidth="1.2" />
        <path d="M34 114 L30 128 M206 114 L210 128" stroke="url(#c7g)" strokeWidth="4" strokeLinecap="round" />
        <path d="M60 36 Q120 28 180 36" stroke="#fff" strokeOpacity=".18" strokeWidth="5" fill="none" />
      </>
    ),
  },
  // 8 — ремонт під ключ
  {
    vb: "0 0 200 180",
    body: (
      <>
        <defs>{gold("c8g")}</defs>
        <path d="M30 150 V80 L100 30 L170 80 V150Z" fill="#14110d" stroke="url(#c8g)" strokeWidth="2" />
        <rect x="84" y="104" width="32" height="46" fill="#1c1913" stroke="url(#c8g)" />
        <rect x="46" y="92" width="26" height="22" fill="#e8d29a" opacity=".85" />
        <rect x="128" y="92" width="26" height="22" fill="#e8d29a" opacity=".5" />
        <g transform="rotate(-35 140 60)">
          <rect x="134" y="20" width="12" height="74" rx="4" fill="url(#c8g)" />
          <path d="M126 20 Q140 0 154 20 L148 28 H132Z" fill="url(#c8g)" />
        </g>
        <path d="M44 62 l8 -14 h10 l-4 10 h10 l-16 22 l4 -18Z" fill="#4fae84" />
      </>
    ),
  },
  // 9 — робота
  {
    vb: "0 0 220 160",
    body: (
      <>
        <defs>{gold("c9g")}{G("c9b", "#3a2a1a", "#140e08")}</defs>
        <path d="M84 40 V28 Q84 20 92 20 H128 Q136 20 136 28 V40" stroke="url(#c9g)" strokeWidth="5" fill="none" />
        <rect x="34" y="40" width="152" height="100" rx="12" fill="url(#c9b)" stroke="url(#c9g)" strokeWidth="2" />
        <path d="M34 80 H186" stroke="url(#c9g)" strokeWidth="1.5" />
        <rect x="98" y="72" width="24" height="18" rx="3" fill="url(#c9g)" />
        <circle cx="172" cy="34" r="18" fill="#4fae84" />
        <path d="M163 34 l6 6 l12 -12" stroke="#fff" strokeWidth="3" fill="none" strokeLinecap="round" />
      </>
    ),
  },
];

export const BG = [
  "from-[#1d2a24] to-[#0b0a08]", "from-[#241a33] to-[#0b0a08]", "from-[#0f3b2e] to-[#0b0a08]", "from-[#1b2233] to-[#0b0a08]", "from-[#2a1016] to-[#0b0a08]",
  "from-[#2b2416] to-[#0b0a08]", "from-[#10261f] to-[#0b0a08]", "from-[#2a1318] to-[#0b0a08]", "from-[#1e1c14] to-[#0b0a08]", "from-[#22190f] to-[#0b0a08]",
];
export const PRICES = ["31 200 €", "289 000 €", "4 200 €", "6 900 €", "899 €", "50 € / 1 h", "1 890 €", "1 450 €", "35 € / m²", "1 800 € / 30 d"];

export function ProductArt({ i, className = "" }: { i: number; className?: string }) {
  const a = ARTS[i % ARTS.length];
  return (
    <svg viewBox={a.vb} className={className} aria-hidden preserveAspectRatio="xMidYMid meet">
      {a.body}
    </svg>
  );
}
