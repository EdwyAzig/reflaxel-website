import { useId, useState, type ComponentPropsWithoutRef, type ChangeEvent } from 'react';
import { translate as tr } from '@/i18n/core';
import { completePhoneInput, formatPhoneInput, isValidPhone, suggestEmail } from '@/services/contactInput';
import './smart-fields.css';

type InputProps = Omit<ComponentPropsWithoutRef<'input'>, 'onChange' | 'defaultValue' | 'value' | 'type'> & {
  value?: string;
  defaultValue?: string;
  onValue?: (value: string) => void;
};

export function PhoneInput({value, defaultValue = '', onValue, onBlur, ...props}: InputProps) {
  const [ownValue, setOwnValue] = useState(defaultValue);
  const [checked, setChecked] = useState(false);
  const hintId = useId();
  const current = value ?? ownValue;
  const invalid = checked && !isValidPhone(current);
  const update = (next: string) => { setOwnValue(next); onValue?.(next); };

  function format(event: ChangeEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    const raw = input.value;
    const caret = input.selectionStart ?? raw.length;
    const removedOnlyFormatting = current.length === raw.length + 1 &&
      raw.replace(/\D/g, '') === current.replace(/\D/g, '') &&
      (event.nativeEvent as InputEvent).inputType === 'deleteContentBackward';
    const editable = removedOnlyFormatting && caret > 0 ? raw.slice(0, caret - 1) + raw.slice(caret) : raw;
    let next = formatPhoneInput(editable);
    if (next === current) return;
    if (current === '+39' && (raw === '+3' || !raw)) next = '';
    update(next);
    if (caret < raw.length && next !== raw) {
      let remaining = (raw.slice(caret).match(/\d/g) ?? []).length;
      let target = next.length;
      while (remaining > 0 && target > 0) {
        target -= 1;
        if (/\d/.test(next[target])) remaining -= 1;
      }
      requestAnimationFrame(() => { if (document.activeElement === input) input.setSelectionRange(target, target); });
    }
  }

  return <span className="smart-contact-field">
    <input {...props} type="tel" inputMode="tel" autoComplete={props.autoComplete ?? 'tel'}
      placeholder={props.placeholder ?? '+39 351 292 4452'} value={current} maxLength={props.maxLength ?? 40}
      onChange={format} onBlur={event => {
        update(completePhoneInput(event.currentTarget.value));
        setChecked(true);
        onBlur?.(event);
      }}
      aria-invalid={invalid || undefined}
      aria-describedby={[props['aria-describedby'], invalid && hintId].filter(Boolean).join(' ') || undefined} />
    {invalid && <small id={hintId} className="smart-field-error" role="status">{tr('Controlla il numero, incluso il prefisso internazionale.')}</small>}
  </span>;
}

export function EmailInput({value, defaultValue = '', onValue, onBlur, ...props}: InputProps) {
  const [ownValue, setOwnValue] = useState(defaultValue);
  const [checked, setChecked] = useState(false);
  const hintId = useId();
  const current = value ?? ownValue;
  const suggestion = checked ? suggestEmail(current) : '';
  const update = (next: string) => { setOwnValue(next); onValue?.(next); };
  return <span className="smart-contact-field">
    <input {...props} type="email" inputMode="email" autoComplete={props.autoComplete ?? 'email'}
      autoCapitalize="none" spellCheck={false} value={current} maxLength={props.maxLength ?? 254}
      onChange={event => {setChecked(false); update(event.currentTarget.value);}}
      onBlur={event => {update(event.currentTarget.value.trim()); setChecked(true); onBlur?.(event);}}
      aria-describedby={[props['aria-describedby'], suggestion && hintId].filter(Boolean).join(' ') || undefined} />
    {suggestion && <small className="smart-field-hint" id={hintId} role="status">
      <button type="button" className="smart-field-action" onClick={() => update(suggestion)}>{tr('Usa')} {suggestion}</button>
    </small>}
  </span>;
}
