import type { ReactNode } from 'react';
import { Container } from '@/components/ui/Container';

type SectionTone = 'white' | 'muted' | 'dark' | 'elevated';
type SectionSize = 'sm' | 'md' | 'lg';

const toneClass: Record<SectionTone, string> = {
  white: 'bg-white border-b border-slate-100/90',
  muted: 'bg-slate-50 border-b border-slate-100/90',
  dark: 'section-dark border-b border-slate-800/50',
  elevated: 'section-elevated border-b border-slate-700/50',
};

const sizeClass: Record<SectionSize, string> = {
  sm: 'py-12 lg:py-16',
  md: 'py-20 lg:py-24',
  lg: 'py-24 lg:py-32',
};

export function Section({
  id,
  tone = 'white',
  size = 'md',
  container = true,
  className = '',
  children,
}: {
  id?: string;
  tone?: SectionTone;
  size?: SectionSize;
  container?: boolean;
  className?: string;
  children: ReactNode;
}) {
  const inner = container ? <Container>{children}</Container> : children;

  return (
    <section
      id={id}
      className={`relative scroll-mt-24 ${toneClass[tone]} ${sizeClass[size]} ${className}`}
    >
      {inner}
    </section>
  );
}
