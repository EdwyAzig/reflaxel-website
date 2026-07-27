import React, { useEffect, useRef, useState } from 'react';
import { Check } from 'lucide-react';
import { formatItalianAmount, parseItalianAmount } from '@cms/utils/italianNumbers';

interface ItalianAmountInputProps {
  value: number;
  onChange: (value: number) => void;
  className?: string;
  inputClassName?: string;
  placeholder?: string;
  showHint?: boolean;
  onFocusSelect?: boolean;
}

export const ItalianAmountInput: React.FC<ItalianAmountInputProps> = ({
  value,
  onChange,
  className = '',
  inputClassName = '',
  placeholder = '0,00',
  showHint = true,
  onFocusSelect = true,
}) => {
  const [displayText, setDisplayText] = useState(() => formatItalianAmount(value));
  const [focused, setFocused] = useState(false);
  const [justParsed, setJustParsed] = useState(false);
  const parsedFlashRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!focused) {
      setDisplayText(formatItalianAmount(value));
    }
  }, [value, focused]);

  useEffect(() => {
    return () => {
      if (parsedFlashRef.current) clearTimeout(parsedFlashRef.current);
    };
  }, []);

  const applyParsed = (parsed: number) => {
    onChange(parsed);
    setDisplayText(formatItalianAmount(parsed));
    setJustParsed(true);
    if (parsedFlashRef.current) clearTimeout(parsedFlashRef.current);
    parsedFlashRef.current = setTimeout(() => setJustParsed(false), 1800);
  };

  const tryParseAndApply = (raw: string) => {
    setDisplayText(raw);
    const parsed = parseItalianAmount(raw);
    if (parsed !== null) onChange(parsed);
  };

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    const text = event.clipboardData.getData('text');
    const parsed = parseItalianAmount(text);
    if (parsed !== null) {
      event.preventDefault();
      applyParsed(parsed);
    }
  };

  const handleBlur = () => {
    setFocused(false);
    const parsed = parseItalianAmount(displayText);
    if (parsed !== null) {
      applyParsed(parsed);
    } else if (displayText.trim() === '') {
      onChange(0);
      setDisplayText('');
    } else {
      setDisplayText(formatItalianAmount(value));
    }
  };

  return (
    <div className={className}>
      <input
        type="text"
        inputMode="decimal"
        autoComplete="off"
        placeholder={placeholder}
        className={inputClassName}
        value={displayText}
        onChange={(e) => tryParseAndApply(e.target.value)}
        onPaste={handlePaste}
        onFocus={(e) => {
          setFocused(true);
          if (onFocusSelect) e.target.select();
        }}
        onBlur={handleBlur}
      />
      {showHint && (
        <p className={`text-[10px] mt-1 pl-0.5 flex items-center gap-1 ${justParsed ? 'text-emerald-600 font-semibold' : 'text-slate-400'}`}>
          {justParsed ? (
            <>
              <Check size={11} />
              Importo riconosciuto: {formatItalianAmount(value)}
            </>
          ) : (
            <>Incolla da PDF/email, es. 1.785,12</>
          )}
        </p>
      )}
    </div>
  );
};
