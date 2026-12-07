export default function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <svg viewBox="0 0 40 40" className="h-8 w-8" aria-hidden>
        <defs>
          <linearGradient id="lg" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor="#e8d29a" />
            <stop offset="0.5" stopColor="#c9a45c" />
            <stop offset="1" stopColor="#8a6a2c" />
          </linearGradient>
        </defs>
        <circle cx="20" cy="20" r="18.5" fill="none" stroke="url(#lg)" strokeWidth="1.2" />
        <circle cx="20" cy="20" r="14" fill="none" stroke="url(#lg)" strokeWidth="0.6" strokeDasharray="2 2.4" />
        <path d="M10 14 L15 27 L20 17 L25 27 L30 14" fill="none" stroke="url(#lg)" strokeWidth="2" strokeLinejoin="round" />
      </svg>
      <span className="h-serif text-xl leading-none sm:text-2xl">
        <span className="gold-text">web</span>
        <span className="text-ivory">megamoll</span>
      </span>
    </span>
  );
}
