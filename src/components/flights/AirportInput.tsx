'use client';

import { useEffect, useRef, useState } from 'react';
import { flightsApi } from '../../lib/api';
import { Airport } from '../../types';
import { Loader2, Plane } from 'lucide-react';

interface AirportInputProps {
  label: string;
  /** Selected IATA code, e.g. "DAC". Empty string means nothing chosen. */
  value: string;
  onSelect: (airport: Airport) => void;
  placeholder?: string;
  error?: string;
  id?: string;
}

const EMPTY_AIRPORT: Airport = {
  iataCode: '',
  name: '',
  city: null,
  country: null,
  type: null,
};

/**
 * Type-ahead airport picker backed by Duffel's /places/suggestions.
 * The parent owns the IATA code; this component owns the display text.
 */
export default function AirportInput({
  label,
  value,
  onSelect,
  placeholder = 'City or airport',
  error,
  id,
}: AirportInputProps) {
  const [text, setText] = useState(value);
  const [results, setResults] = useState<Airport[]>([]);
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  const typingRef = useRef(false);
  const selectedRef = useRef<string | null>(null);
  const emittedRef = useRef<string | null>(null);
  const boxRef = useRef<HTMLDivElement>(null);

  // A code set from outside (URL params, defaults) should replace the text,
  // but never while the user is mid-keystroke.
  useEffect(() => {
    if (typingRef.current) return;
    if (emittedRef.current === value) return;
    setText(value);
  }, [value]);

  // Debounced suggestions lookup.
  useEffect(() => {
    if (!typingRef.current) return;
    const query = text.trim();
    if (query.length < 2) {
      setResults([]);
      return;
    }
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await flightsApi.searchAirports(query);
        setResults(res.data);
        setOpen(true);
      } catch {
        setResults([]);
      } finally {
        setLoading(false);
      }
    }, 300);
    return () => clearTimeout(timer);
  }, [text]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (boxRef.current && !boxRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const pick = (airport: Airport) => {
    const display = airport.city
      ? `${airport.iataCode} · ${airport.city}`
      : `${airport.iataCode} · ${airport.name}`;
    selectedRef.current = display;
    emittedRef.current = airport.iataCode;
    typingRef.current = false;
    setText(display);
    setResults([]);
    setOpen(false);
    onSelect(airport);
  };

  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const next = event.target.value;
    typingRef.current = true;
    selectedRef.current = null;
    setText(next);
    // Editing after a selection invalidates the code the form would submit.
    if (emittedRef.current) {
      emittedRef.current = null;
      onSelect(EMPTY_AIRPORT);
    }
  };

  const handleBlur = () => {
    typingRef.current = false;
    if (selectedRef.current === null) {
      setText('');
      setResults([]);
    }
  };

  const inputId = id || label.toLowerCase().replace(/\s+/g, '-');

  return (
    <div className="flex flex-col gap-1 relative" ref={boxRef}>
      <label htmlFor={inputId} className="text-sm font-medium text-text-main">
        {label}
      </label>
      <div className="relative">
        <Plane className="w-4 h-4 text-muted absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          id={inputId}
          type="text"
          autoComplete="off"
          value={text}
          onChange={handleChange}
          onFocus={() => results.length > 0 && setOpen(true)}
          onBlur={handleBlur}
          placeholder={placeholder}
          className={`w-full border rounded-sm pl-9 pr-8 py-2 text-sm outline-none transition-colors
            focus:ring-2 focus:ring-primary/30 focus:border-primary
            ${error ? 'border-danger bg-red-50' : 'border-border bg-white'}`}
        />
        {loading && (
          <Loader2 className="w-4 h-4 text-muted animate-spin absolute right-3 top-1/2 -translate-y-1/2" />
        )}
      </div>
      {error && <p className="text-xs text-danger">{error}</p>}

      {open && results.length > 0 && (
        <ul className="absolute top-full left-0 right-0 mt-1 bg-white border border-border rounded-sm shadow-lg z-30 max-h-64 overflow-y-auto">
          {results.map((airport) => (
            <li key={`${airport.iataCode}-${airport.name}`}>
              <button
                type="button"
                // mousedown fires before blur, so the click is never swallowed.
                onMouseDown={(event) => {
                  event.preventDefault();
                  pick(airport);
                }}
                className="w-full text-left px-3 py-2 hover:bg-primary/5 transition-colors"
              >
                <span className="block text-sm font-medium text-text-main">
                  {airport.iataCode}
                  {airport.city ? ` · ${airport.city}` : ''}
                </span>
                <span className="block text-xs text-muted">
                  {airport.name}
                  {airport.country ? `, ${airport.country}` : ''}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
