import type { ReactNode } from 'react';

export function BentoGrid({
  children,
  className = '',
  cols = 2,
}: {
  children: ReactNode;
  className?: string;
  cols?: 2 | 4;
}) {
  const colClass =
    cols === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4'
      : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div className={`grid ${colClass} gap-4 lg:gap-5 auto-rows-fr ${className}`}>
      {children}
    </div>
  );
}

export function BentoCard({
  children,
  className = '',
  span = 1,
}: {
  children: ReactNode;
  className?: string;
  span?: 1 | 2;
}) {
  return (
    <div
      className={`card-premium p-5 sm:p-6 h-full flex flex-col transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5 ${
        span === 2 ? 'sm:col-span-2' : ''
      } ${className}`}
    >
      {children}
    </div>
  );
}
