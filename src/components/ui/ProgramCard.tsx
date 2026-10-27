// i18n: explicit source copy
import { translate as tr } from '@/i18n/core';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { PartnerProgram } from '@/data/partners';

interface ProgramCardProps {
  program: PartnerProgram;
  compact?: boolean;
}

export function ProgramCard({ program, compact = false }: ProgramCardProps) {
  const Icon = program.icon;

  return (
    <Link to={program.href} className="group block h-full">
      <div className="h-full min-h-[220px] flex flex-col rounded-2xl border border-slate-200/90 bg-white p-5 sm:p-6 shadow-[0_4px_24px_rgba(15,23,42,0.04)] transition-all duration-300 hover:border-cyan-200 hover:shadow-[0_12px_40px_rgba(6,182,212,0.08)] hover:-translate-y-0.5">
        <div className="flex items-start justify-between gap-3 mb-4">
          <div
            className={`inline-flex h-11 w-11 items-center justify-center rounded-xl bg-gradient-to-br ${program.accent} text-white shrink-0 shadow-sm`}
          >
            <Icon size={20} strokeWidth={2} />
          </div>
          {program.metric && (
            <div className="text-right rounded-lg bg-slate-50 px-2.5 py-1.5 border border-slate-100">
              <p className="text-base font-black text-slate-900 leading-none">{program.metric}</p>
              {program.metricLabel && (
                <p className="text-[9px] uppercase tracking-wider text-slate-500 mt-1 max-w-[88px] ml-auto">
                  {program.metricLabel}
                </p>
              )}
            </div>
          )}
        </div>

        <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-slate-400 mb-1.5">
          {program.label}
        </p>
        <h3 className={`font-bold text-slate-900 leading-snug ${compact ? 'text-base' : 'text-lg'}`}>
          {program.title}
        </h3>

        <p className="mt-2 text-sm text-slate-600 leading-relaxed line-clamp-2 flex-1">
          {program.lead}
        </p>

        <span className="mt-4 pt-4 border-t border-slate-100 inline-flex items-center gap-1.5 text-sm font-semibold text-cyan-700 group-hover:text-cyan-600">
           {tr("Scopri il programma")} <ArrowRight size={14} className="transition-transform group-hover:translate-x-0.5" />
        </span>
      </div>
    </Link>
  );
}

export function ProgramCardStatic({
  program,
  children,
}: {
  program: PartnerProgram;
  children?: React.ReactNode;
}) {
  const Icon = program.icon;
  return (
    <article id={program.id} className="scroll-mt-28">
      <div className="grid lg:grid-cols-12 gap-8 lg:gap-12 items-start rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 lg:p-10">
        <div className="lg:col-span-4">
          <div
            className={`inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-gradient-to-br ${program.accent} text-white mb-4 shadow-sm`}
          >
            <Icon size={22} strokeWidth={2} />
          </div>
          <p className="text-xs font-semibold uppercase tracking-widest text-slate-500">{program.label}</p>
          <h3 className="mt-2 text-xl sm:text-2xl font-bold text-slate-900 leading-snug">{program.title}</h3>
        </div>
        <div className="lg:col-span-8">
          <p className="text-slate-600 leading-relaxed text-base sm:text-lg">{program.lead}</p>
          <ul className="mt-5 space-y-2.5">
            {program.points.map((point) => (
              <li key={point} className="flex gap-3 text-sm sm:text-base text-slate-700 leading-relaxed">
                <span className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-cyan-500" />
                {point}
              </li>
            ))}
          </ul>
          {children}
        </div>
      </div>
    </article>
  );
}
