export function Card({
  children,
  className = '',
  hover = false,
  onClick,
  dark = false,
}: {
  children: React.ReactNode;
  className?: string;
  hover?: boolean;
  onClick?: () => void;
  dark?: boolean;
}) {
  const Tag = onClick ? 'button' : 'div';
  const base = dark
    ? 'bg-flexius-elevated/80 backdrop-blur border border-white/10 shadow-card-dark'
    : 'bg-white border border-slate-200 shadow-card';
  return (
    <Tag
      type={onClick ? 'button' : undefined}
      onClick={onClick}
      className={`rounded-card text-left w-full ${base} ${hover ? 'transition-all duration-300 hover:shadow-lg hover:-translate-y-0.5' : ''} ${className}`}
    >
      {children}
    </Tag>
  );
}

export function CardDark({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return (
    <div className={`card-dark ${className}`}>
      {children}
    </div>
  );
}
