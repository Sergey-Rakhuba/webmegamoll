"use client";
import Link from "next/link";
import { motion, useMotionValue, useReducedMotion, useSpring, useTransform, animate } from "framer-motion";
import { useEffect, useRef, useState } from "react";
import FallingCards from "./FallingCards";

type Props = {
  locale: string;
  t: { flow: { t: string; c: string }[]; eyebrow: string; title1: string; title2: string; title3: string; lead: string; cta: string; cta2: string; stats: { listings: string; sellers: string; moderation: string } };
  stats: { active: number; verified: number };
};

function Counter({ to, suffix = "" }: { to: number; suffix?: string }) {
  const [v, setV] = useState(0);
  const reduce = useReducedMotion();
  useEffect(() => {
    const c = animate(0, to, { duration: reduce ? 0 : 1.8, ease: [0.16, 1, 0.3, 1], onUpdate: (x) => setV(Math.round(x)) });
    return () => c.stop();
  }, [to, reduce]);
  return <>{v.toLocaleString("ro-MD")}{suffix}</>;
}

export default function Hero({ locale, t, stats }: Props) {
  const ref = useRef<HTMLDivElement>(null);
  const reduce = useReducedMotion();
  const mx = useMotionValue(0), my = useMotionValue(0);
  const sx = useSpring(mx, { stiffness: 60, damping: 20 }), sy = useSpring(my, { stiffness: 60, damping: 20 });
  const rx = useTransform(sy, [-0.5, 0.5], [3, -3]);
  const ry = useTransform(sx, [-0.5, 0.5], [-3, 3]);

  const words = [t.title1, t.title2];
  const ease = [0.16, 1, 0.3, 1] as const;

  return (
    <section
      ref={ref}
      onMouseMove={(e) => {
        if (reduce || !ref.current) return;
        const r = ref.current.getBoundingClientRect();
        mx.set((e.clientX - r.left) / r.width - 0.5);
        my.set((e.clientY - r.top) / r.height - 0.5);
      }}
      className="relative overflow-hidden border-b border-line"
    >
      {/* Мармурові «колони» юридичної контори */}
      <div aria-hidden className="pointer-events-none absolute inset-0 opacity-[.07] [background:repeating-linear-gradient(90deg,#e8d29a_0_1px,transparent_1px_120px)]" />
      <div aria-hidden className="pointer-events-none absolute -left-40 top-20 h-[520px] w-[520px] rounded-full bg-felt/40 blur-[120px]" />
      <div aria-hidden className="pointer-events-none absolute -right-20 -top-20 h-[420px] w-[420px] rounded-full bg-claret/30 blur-[120px]" />

      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 md:py-24 lg:grid-cols-[1.1fr_1fr]">
        <div>
          <motion.p initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, ease }} className="eyebrow">
            ◆ {t.eyebrow} ◆
          </motion.p>
          <h1 className="h-serif mt-5 text-5xl leading-[0.95] sm:text-6xl lg:text-7xl xl:text-8xl">
            {words.map((w, i) => (
              <span key={i} className="block overflow-hidden pb-1">
                <motion.span className="block" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 1.1, delay: 0.15 + i * 0.15, ease }}>
                  {i === 1 ? <em className="gold-text not-italic">{w}</em> : w}
                </motion.span>
              </span>
            ))}
            <span className="block overflow-hidden">
              <motion.span className="block text-3xl italic text-muted sm:text-4xl lg:text-5xl" initial={{ y: "110%" }} animate={{ y: 0 }} transition={{ duration: 1.1, delay: 0.5, ease }}>
                {t.title3}
              </motion.span>
            </span>
          </h1>
          <motion.div initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ duration: 1.2, delay: 0.7, ease }} className="gold-rule mt-8 h-px w-48 origin-left" />
          <motion.p initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1, delay: 0.9 }} className="mt-6 max-w-xl text-lg text-muted">
            {t.lead}
          </motion.p>
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.8, delay: 1.05, ease }} className="mt-8 flex flex-wrap gap-3">
            <Link href={`/${locale}/account/new`} className="btn-gold">{t.cta}</Link>
            <Link href={`/${locale}/search`} className="btn-ghost">{t.cta2}</Link>
          </motion.div>
          <motion.dl initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ delay: 1.2, duration: 1 }} className="mt-12 grid max-w-lg grid-cols-3 gap-6 border-t border-line pt-6">
            <div><dt className="text-xs text-muted">{t.stats.listings}</dt><dd className="h-serif gold-text text-4xl"><Counter to={stats.active} /></dd></div>
            <div><dt className="text-xs text-muted">{t.stats.sellers}</dt><dd className="h-serif gold-text text-4xl"><Counter to={stats.verified} /></dd></div>
            <div><dt className="text-xs text-muted">{t.stats.moderation}</dt><dd className="h-serif gold-text text-4xl"><Counter to={100} suffix="%" /></dd></div>
          </motion.dl>
        </div>
        <motion.div style={{ rotateX: rx, rotateY: ry, transformPerspective: 1000 }} initial={{ opacity: 0, scale: 0.9 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 1.4, ease }} className="mx-auto w-full max-w-[560px]">
          <FallingCards items={t.flow} />
        </motion.div>
      </div>
    </section>
  );
}
