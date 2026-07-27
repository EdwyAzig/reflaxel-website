import { socialProofLogos } from '@/data/socialProof';

export function LogoMarquee({ comingSoonLabel }: { comingSoonLabel: string }) {
  const items = [...socialProofLogos, ...socialProofLogos];

  return (
    <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-slate-50/50 py-3">
      <div className="absolute inset-y-0 left-0 w-20 bg-gradient-to-r from-slate-50 to-transparent z-10 pointer-events-none" />
      <div className="absolute inset-y-0 right-0 w-20 bg-gradient-to-l from-slate-50 to-transparent z-10 pointer-events-none" />
      <div className="flex animate-marquee gap-4 w-max px-4">
        {items.map((logo, i) => (
          <div
            key={`${logo.id}-${i}`}
            className="flex items-center gap-2.5 px-4 py-2 rounded-xl border border-slate-200/70 bg-white shrink-0 shadow-sm"
          >
            <div className="w-7 h-7 rounded-md bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">
              {logo.name.charAt(0)}
            </div>
            <span className="text-sm font-medium text-slate-700 whitespace-nowrap">{logo.name}</span>
            {logo.placeholder && (
              <span className="text-[9px] uppercase tracking-wider text-slate-400 font-semibold px-1.5 py-0.5 rounded bg-slate-50">
                {comingSoonLabel}
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
