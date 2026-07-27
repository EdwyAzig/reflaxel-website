import React, { useEffect, useState } from 'react';
import { formatItalianDecimal, parseItalianDecimal } from '@cms/utils/italianNumbers';

interface OrderQuantityInputProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  placeholder?: string;
  fractionDigits?: number;
  onFocusSelect?: boolean;
  inputMode?: 'decimal' | 'numeric';
}

/** Input quantità ordine: non forza 0 mentre si cancella/riscrive il numero */
export const OrderQuantityInput: React.FC<OrderQuantityInputProps> = ({
  value,
  onChange,
  className = '',
  placeholder = '0',
  fractionDigits = 4,
  onFocusSelect = true,
  inputMode = 'decimal',
}) => {
  const formatValue = (n: number) => formatItalianDecimal(n, fractionDigits, true);

  const [displayText, setDisplayText] = useState(() => formatValue(value));
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDisplayText(formatValue(value));
    }
  }, [value, focused, fractionDigits]);

  const applyNumber = (parsed: number) => {
    onChange(parsed);
    setDisplayText(formatValue(parsed));
  };

  const handleChange = (raw: string) => {
    setDisplayText(raw);
    const parsed = parseItalianDecimal(raw, fractionDigits);
    if (parsed !== null) onChange(parsed);
  };

  const handleBlur = () => {
    setFocused(false);
    const parsed = parseItalianDecimal(displayText, fractionDigits);
    if (parsed !== null) {
      applyNumber(parsed);
      return;
    }
    if (displayText.trim() === '') {
      onChange(0);
      setDisplayText('');
      return;
    }
    setDisplayText(formatValue(value));
  };

  return (
    <input
      type="text"
      inputMode={inputMode}
      autoComplete="off"
      placeholder={placeholder}
      className={className}
      value={displayText}
      onChange={(e) => handleChange(e.target.value)}
      onFocus={(e) => {
        setFocused(true);
        if (onFocusSelect) e.target.select();
      }}
      onBlur={handleBlur}
    />
  );
};
