"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { photoUrl } from "@/lib/photo-url";

export default function Gallery({ photos, alt }: { photos: { base: string; width: number | null; height: number | null }[]; alt: string }) {
  const [i, setI] = useState(0);
  if (!photos.length) return <div className="card grid aspect-[4/3] place-items-center text-6xl text-line">◆</div>;
  const p = photos[i];
  return (
    <div>
      <div className="card relative aspect-[4/3] overflow-hidden bg-ink-3">
        <AnimatePresence mode="wait">
          <motion.img
            key={p.base}
            src={photoUrl(p.base, "lg")}
            srcSet={`${photoUrl(p.base, "md")} 900w, ${photoUrl(p.base, "lg")} 1600w`}
            sizes="(max-width: 1024px) 100vw, 800px"
            alt={alt}
            className="h-full w-full object-contain"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.25 }}
          />
        </AnimatePresence>
        {photos.length > 1 && (
          <>
            <button aria-label="prev" onClick={() => setI((i - 1 + photos.length) % photos.length)} className="absolute left-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-ink/70 text-gold hover:bg-ink">‹</button>
            <button aria-label="next" onClick={() => setI((i + 1) % photos.length)} className="absolute right-3 top-1/2 grid h-10 w-10 -translate-y-1/2 place-items-center rounded-full bg-ink/70 text-gold hover:bg-ink">›</button>
            <span className="absolute bottom-3 right-3 rounded-full bg-ink/70 px-3 py-1 text-xs">{i + 1} / {photos.length}</span>
          </>
        )}
      </div>
      {photos.length > 1 && (
        <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
          {photos.map((ph, k) => (
            <button key={ph.base} onClick={() => setI(k)} className={`h-16 w-20 shrink-0 overflow-hidden rounded-lg border ${k === i ? "border-gold" : "border-line opacity-60 hover:opacity-100"}`}>
              <img src={photoUrl(ph.base, "sm")} alt="" className="h-full w-full object-cover" loading="lazy" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
