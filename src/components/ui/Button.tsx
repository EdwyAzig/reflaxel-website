import { forwardRef, type ButtonHTMLAttributes } from 'react';

type Variant = 'primary' | 'secondary' | 'ghost' | 'outline';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
}

const variants: Record<Variant, string> = {
  primary:
    'bg-flexius-gradient text-white hover:opacity-90 shadow-md hover:shadow-lg active:scale-[0.98] transition-all duration-300',
  secondary: 'bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.98] transition-all duration-200',
  ghost: 'text-slate-600 hover:text-slate-900 hover:bg-slate-100 active:scale-[0.98] transition-all duration-200',
  outline: 'border border-slate-300 text-slate-700 hover:border-cyan-500/50 hover:text-cyan-700 bg-white active:scale-[0.98] transition-all duration-200',
};

const sizes: Record<Size, string> = {
  sm: 'px-3 py-1.5 text-sm',
  md: 'px-5 py-2.5 text-sm font-medium',
  lg: 'px-6 py-3 text-base font-semibold',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ variant = 'primary', size = 'md', className = '', children, ...props }, ref) => (
    <button
      ref={ref}
      className={`inline-flex items-center justify-center gap-2 rounded-[10px] disabled:opacity-50 disabled:cursor-not-allowed disabled:active:scale-100 ${variants[variant]} ${sizes[size]} ${className}`}
      {...props}
    >
      {children}
    </button>
  ),
);
Button.displayName = 'Button';
