import React from 'react';
import { LucideIcon } from 'lucide-react';

interface FormFieldProps {
  label?: string;
  htmlFor?: string;
  icon?: LucideIcon;
  iconRight?: React.ReactNode;
  error?: string;
  children: React.ReactNode;
  className?: string;
}

export const FormField: React.FC<FormFieldProps> = ({
  label,
  htmlFor,
  icon: Icon,
  iconRight,
  error,
  children,
  className = '',
}) => (
  <div className={`field-group ${className}`}>
    {label && (
      <label htmlFor={htmlFor} className="field-label">
        {label}
      </label>
    )}
    <div className="field-wrap">
      {Icon && <Icon className="field-icon" size={18} strokeWidth={2} />}
      {children}
      {iconRight}
    </div>
    {error && <p className="field-error">{error}</p>}
  </div>
);

interface FieldInputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  hasIconLeft?: boolean;
  hasIconRight?: boolean;
}

export const FieldInput = React.forwardRef<HTMLInputElement, FieldInputProps>(
  ({ hasIconLeft, hasIconRight, className = '', ...props }, ref) => {
    const padClass = [
      hasIconLeft ? 'field-input--icon-left' : '',
      hasIconRight ? 'field-input--icon-right' : '',
      className,
    ]
      .filter(Boolean)
      .join(' ');

    return <input ref={ref} className={`field-input ${padClass}`} {...props} />;
  }
);
FieldInput.displayName = 'FieldInput';

export default FormField;
