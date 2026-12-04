export function Logo({ className = "" }: { className?: string }) {
  return (
    <span className={`inline-flex items-center gap-2.5 ${className}`}>
      <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-brand-gradient shadow-glow">
        <svg viewBox="0 0 64 64" className="size-5" aria-hidden="true">
          <path d="M20 16v32h24" fill="none" stroke="currentColor" strokeWidth="7" strokeLinecap="round" strokeLinejoin="round" />
          <path d="M33 18l11 11-11 11" fill="none" stroke="currentColor" strokeOpacity=".75" strokeWidth="6" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      <span className="font-display text-lg font-semibold tracking-tight">LEXFORGE</span>
    </span>
  );
}
