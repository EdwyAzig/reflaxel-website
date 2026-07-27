import React, { useEffect, useRef } from 'react';

interface DataTableProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'bordered' | 'compact';
  stickyHeader?: boolean;
  flat?: boolean;
}

/**
 * Responsive table wrapper — fits container width, scrolls only when truly needed.
 */
export const DataTable: React.FC<DataTableProps> = ({
  children,
  className = '',
  variant = 'default',
  stickyHeader = false,
  flat = false,
}) => {
  const wrapRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const scrollEl = scrollRef.current;
    const wrapEl = wrapRef.current;
    if (!scrollEl || !wrapEl) return;

    const checkScroll = () => {
      const hasOverflow = scrollEl.scrollWidth > scrollEl.clientWidth + 2;
      wrapEl.classList.toggle('is-scrollable', hasOverflow);
    };

    checkScroll();
    const observer = new ResizeObserver(checkScroll);
    observer.observe(scrollEl);
    scrollEl.addEventListener('scroll', checkScroll);
    window.addEventListener('resize', checkScroll);

    return () => {
      observer.disconnect();
      scrollEl.removeEventListener('scroll', checkScroll);
      window.removeEventListener('resize', checkScroll);
    };
  }, []);

  const tableClasses = [
    'data-table',
    variant === 'bordered' ? 'table-bordered' : '',
    variant === 'compact' ? 'table-compact' : '',
    className,
  ]
    .filter(Boolean)
    .join(' ');

  const wrapClasses = [
    flat ? 'table-wrap table-flat' : 'table-wrap',
    stickyHeader ? 'table-sticky' : '',
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <div ref={wrapRef} className={wrapClasses}>
      <div ref={scrollRef} className="table-scroll custom-scrollbar">
        <table className={tableClasses}>{children}</table>
      </div>
    </div>
  );
};

export default DataTable;
