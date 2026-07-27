import React, { useEffect, useState } from 'react';
import { formatItalianDecimal, parseItalianDecimal } from '@cms/utils/italianNumbers';

interface DdtMeasureInputProps {
  value: number | 'ND';
  onChange: (value: number | 'ND') => void;
  allowND?: boolean;
  fractionDigits?: number;
  className?: string;
  placeholder?: string;
  readOnly?: boolean;
  onFocusSelect?: boolean;
}

export const DdtMeasureInput: React.FC<DdtMeasureInputProps> = ({
  value,
  onChange,
  allowND = false,
  fractionDigits = 2,
  className = '',
  placeholder = '0',
  readOnly = false,
  onFocusSelect = true,
}) => {
  const formatValue = (n: number) => formatItalianDecimal(n, fractionDigits, true);

  const [displayText, setDisplayText] = useState(() =>
    value === 'ND' ? 'ND' : formatValue(typeof value === 'number' ? value : 0),
  );
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    if (!focused) {
      setDisplayText(value === 'ND' ? 'ND' : formatValue(typeof value === 'number' ? value : 0));
    }
  }, [value, focused, fractionDigits]);

  const applyNumber = (parsed: number) => {
    onChange(parsed);
    setDisplayText(formatValue(parsed));
  };

  const handleChange = (raw: string) => {
    const upper = raw.toUpperCase();
    if (allowND && (upper === 'ND' || upper === 'N')) {
      setDisplayText(upper);
      if (upper === 'ND') onChange('ND');
      return;
    }

    setDisplayText(raw);
    const parsed = parseItalianDecimal(raw, fractionDigits);
    if (parsed !== null) onChange(parsed);
  };

  const handleBlur = () => {
    setFocused(false);
    if (allowND && displayText.trim().toUpperCase() === 'ND') {
      onChange('ND');
      setDisplayText('ND');
      return;
    }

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

    setDisplayText(value === 'ND' ? 'ND' : formatValue(typeof value === 'number' ? value : 0));
  };

  return (
    <input
      type="text"
      inputMode="decimal"
      autoComplete="off"
      readOnly={readOnly}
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
