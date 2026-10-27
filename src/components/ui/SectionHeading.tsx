export function SectionHeading({
  title,
  subtitle,
  eyebrow,
  dark = false,
  align = 'center',
  size = 'default',
  className = '',
  as: Heading = 'h2',
}: {
  title: string;
  subtitle?: string;
  eyebrow?: string;
  dark?: boolean;
  align?: 'center' | 'left';
  size?: 'default' | 'compact' | 'hero';
  className?: string;
  as?: 'h1' | 'h2';
}) {
  const alignClass = align === 'center' ? 'text-center max-w-3xl mx-auto' : 'max-w-2xl';

  const titleClass =
    size === 'hero'
      ? 'text-3xl sm:text-4xl lg:text-[2.85rem] font-black tracking-tight'
      : size === 'compact'
        ? 'text-2xl sm:text-3xl font-bold tracking-tight'
        : 'text-3xl sm:text-4xl lg:text-[2.65rem] font-bold tracking-tight';

  const mbClass = size === 'compact' ? 'mb-8' : 'mb-10 lg:mb-12';

  return (
    <div className={`${mbClass} ${alignClass} ${className}`}>
      {eyebrow && (
        <p
          className={`inline-flex items-center rounded-full px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.18em] mb-4 ${
            dark
              ? 'bg-white/10 text-cyan-300 border border-white/10'
              : 'bg-cyan-50 text-cyan-800 border border-cyan-100'
          }`}
        >
          {eyebrow}
        </p>
      )}
      <Heading className={`${titleClass} mb-3 ${dark ? 'text-white' : 'text-slate-900'}`}>{title}</Heading>
      {subtitle && (
        <p
          className={`text-base sm:text-lg leading-relaxed ${
            dark ? 'text-slate-400' : 'text-slate-600'
          } ${align === 'center' ? 'mx-auto max-w-2xl' : ''}`}
        >
          {subtitle}
        </p>
      )}
    </div>
  );
}
