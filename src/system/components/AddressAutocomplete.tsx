import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Loader2, MapPin } from 'lucide-react';
import {
  AddressSuggestion,
  ItalianAddressFields,
  searchItalianAddresses,
} from '@cms/utils/addressSearch';

interface AddressAutocompleteProps {
  value: string;
  onChange: (value: string) => void;
  onPlaceSelect: (fields: ItalianAddressFields) => void;
  placeholder?: string;
  className?: string;
  error?: boolean;
}

export const AddressAutocomplete: React.FC<AddressAutocompleteProps> = ({
  value,
  onChange,
  onPlaceSelect,
  placeholder = 'Via / Piazza...',
  className = '',
  error = false,
}) => {
  const rootRef = useRef<HTMLDivElement>(null);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const requestIdRef = useRef(0);
  const [suggestions, setSuggestions] = useState<AddressSuggestion[]>([]);
  const [isOpen, setIsOpen] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  useEffect(() => {
    const onPointerDown = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) {
        setIsOpen(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener('mousedown', onPointerDown);
    return () => document.removeEventListener('mousedown', onPointerDown);
  }, []);

  const handleSelect = useCallback(
    (suggestion: AddressSuggestion) => {
      setIsOpen(false);
      setSuggestions([]);
      setActiveIndex(-1);
      setHasSearched(false);
      // Mantieni il testo digitato dall'utente (es. "via ex internati, 19").
      // Il suggerimento serve solo per città, CAP e provincia.
      onPlaceSelect({
        address: value.trim(),
        city: suggestion.fields.city,
        zip: suggestion.fields.zip,
        province: suggestion.fields.province,
      });
    },
    [onPlaceSelect, value]
  );

  const runSearch = useCallback(
    (query: string) => {
      if (debounceRef.current) clearTimeout(debounceRef.current);

      if (query.trim().length < 3) {
        setSuggestions([]);
        setIsOpen(false);
        setIsSearching(false);
        setHasSearched(false);
        return;
      }

      setIsSearching(true);
      const requestId = ++requestIdRef.current;

      debounceRef.current = setTimeout(async () => {
        const results = await searchItalianAddresses(query);
        if (requestId !== requestIdRef.current) return;
        setSuggestions(results);
        setIsOpen(true);
        setHasSearched(true);
        setActiveIndex(-1);
        setIsSearching(false);
      }, 350);
    },
    []
  );

  const handleBlur = useCallback(() => {
    window.setTimeout(() => {
      setIsOpen(false);
      setActiveIndex(-1);
    }, 150);
  }, []);

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (!isOpen || suggestions.length === 0) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      setActiveIndex((prev) => (prev + 1) % suggestions.length);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? suggestions.length - 1 : prev - 1));
    } else if (event.key === 'Enter' && activeIndex >= 0) {
      event.preventDefault();
      handleSelect(suggestions[activeIndex]);
    } else if (event.key === 'Escape') {
      setIsOpen(false);
      setActiveIndex(-1);
    }
  };

  const showDropdown = isOpen && (isSearching || suggestions.length > 0 || hasSearched);
  const showEmpty = hasSearched && !isSearching && suggestions.length === 0 && value.trim().length >= 3;

  return (
    <div ref={rootRef} className="relative">
      <div className="relative">
        <MapPin
          className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none z-10"
          size={16}
        />
        <input
          type="text"
          autoComplete="off"
          className={`${className} pl-9 pr-10`}
          placeholder={placeholder}
          value={value}
          onChange={(e) => {
            onChange(e.target.value);
            runSearch(e.target.value);
          }}
          onFocus={() => {
            if (suggestions.length > 0 || hasSearched) setIsOpen(true);
          }}
          onBlur={handleBlur}
          onKeyDown={handleKeyDown}
        />
        {isSearching && (
          <Loader2
            className="absolute right-3 top-1/2 -translate-y-1/2 text-blue-500 animate-spin"
            size={16}
          />
        )}

        {showDropdown && (
          <div className="absolute left-0 right-0 top-[calc(100%+4px)] z-[9999] overflow-hidden rounded-xl border border-slate-200 bg-white shadow-xl">
            {isSearching && (
              <div className="px-3 py-2.5 text-xs text-slate-500">Ricerca indirizzi...</div>
            )}

            {!isSearching && suggestions.length > 0 && (
              <ul role="listbox">
                {suggestions.map((suggestion, index) => {
                  const locationLine = [suggestion.fields.city, suggestion.fields.zip, suggestion.fields.province]
                    .filter(Boolean)
                    .join(' · ');
                  const primary = locationLine || suggestion.mainText;
                  const secondary = locationLine ? suggestion.mainText : suggestion.secondaryText;

                  return (
                  <li key={suggestion.id} role="option" aria-selected={index === activeIndex}>
                    <button
                      type="button"
                      className={`flex w-full items-start gap-3 px-3 py-2.5 text-left transition-colors ${
                        index === activeIndex ? 'bg-blue-50' : 'hover:bg-slate-50'
                      }`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleSelect(suggestion)}
                    >
                      <MapPin className="mt-0.5 shrink-0 text-slate-400" size={16} />
                      <span className="min-w-0">
                        <span className="block text-sm font-semibold text-slate-900 truncate">
                          {primary}
                        </span>
                        {secondary && (
                          <span className="block text-xs text-slate-500 truncate">
                            {secondary}
                          </span>
                        )}
                      </span>
                    </button>
                  </li>
                  );
                })}
              </ul>
            )}

            {showEmpty && (
              <div className="px-3 py-2.5 text-xs text-slate-500">
                Nessun indirizzo trovato. Prova ad aggiungere la città, es. &quot;Via Sesia 8, Torino&quot;.
              </div>
            )}
          </div>
        )}
      </div>

      <p className="text-[10px] text-slate-400 mt-1 pl-1">
        Clicca un suggerimento per compilare <strong>città, CAP e provincia</strong>. L&apos;indirizzo che scrivi resta com&apos;è.
      </p>

      {error && (
        <p className="text-[10px] text-red-500 mt-1 pl-1">Indirizzo obbligatorio</p>
      )}
    </div>
  );
};
