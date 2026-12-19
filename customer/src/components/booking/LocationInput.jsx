import { useEffect, useRef, useState } from 'react';
import { matchFallbackLocations, searchLocations } from '../../data/cabs';
import Icon from '../Icon';

export default function LocationInput({
  id,
  label,
  placeholder,
  value,
  inputRef,
  onChangeText,
  onSelectLocation,
  onToast,
}) {
  const [items, setItems] = useState([]);
  const [open, setOpen] = useState(false);
  const [searching, setSearching] = useState(false);
  const boxRef = useRef(null);
  const localInputRef = useRef(null);
  const timerRef = useRef(null);
  const reqIdRef = useRef(0);

  function setInputNode(el) {
    localInputRef.current = el;
    if (typeof inputRef === 'function') inputRef(el);
    else if (inputRef && 'current' in inputRef) inputRef.current = el;
  }

  function handleClear() {
    clearTimeout(timerRef.current);
    reqIdRef.current += 1;
    setSearching(false);
    setItems([]);
    setOpen(false);
    onChangeText('');
    localInputRef.current?.focus();
  }

  useEffect(() => {
    function handleOutside(e) {
      if (boxRef.current && !boxRef.current.contains(e.target)) {
        setOpen(false);
      }
    }
    document.addEventListener('click', handleOutside);
    return () => {
      document.removeEventListener('click', handleOutside);
      clearTimeout(timerRef.current);
    };
  }, []);

  function showFallback(val) {
    const matches = matchFallbackLocations(val);
    setItems(matches);
    setOpen(matches.length > 0);
  }

  function handleInput(e) {
    const raw = e.target.value;
    const trimmed = raw.trim();
    onChangeText(raw);
    clearTimeout(timerRef.current);
    setSearching(false);

    if (!trimmed) {
      setItems([]);
      setOpen(false);
      return;
    }

    const fallback = matchFallbackLocations(trimmed);
    if (trimmed.length < 3) {
      setItems(fallback);
      setOpen(fallback.length > 0);
      return;
    }

    const myReq = ++reqIdRef.current;
    setSearching(true);
    setItems(fallback);
    setOpen(true);

    timerRef.current = setTimeout(async () => {
      try {
        const results = await searchLocations(trimmed);
        if (myReq !== reqIdRef.current) return;
        setSearching(false);
        if (results.length) {
          setItems(results);
          setOpen(true);
        } else {
          showFallback(trimmed);
        }
      } catch {
        if (myReq !== reqIdRef.current) return;
        setSearching(false);
        showFallback(trimmed);
      }
    }, 300);
  }

  async function handleSelect(item) {
    setOpen(false);
    setItems([]);
    setSearching(false);

    if (Number.isFinite(item.lat) && Number.isFinite(item.lon)) {
      onSelectLocation(item.label, item.lat, item.lon);
      return;
    }

    onChangeText(item.label);
    const myReq = ++reqIdRef.current;
    try {
      const results = await searchLocations(item.label);
      if (myReq !== reqIdRef.current) return;
      const match = results.find((r) => r.label === item.label) || results[0];
      if (match && Number.isFinite(match.lat) && Number.isFinite(match.lon)) {
        onSelectLocation(item.label, match.lat, match.lon);
      } else {
        onToast?.(`Couldn't pin an exact location for "${item.label}". Please pick a suggestion from the live search instead.`);
      }
    } catch {
      if (myReq !== reqIdRef.current) return;
      onToast?.(`Couldn't pin an exact location for "${item.label}". Please pick a suggestion from the live search instead.`);
    }
  }

  return (
    <div ref={boxRef} className="relative">
      <div className="relative flex items-center gap-2.5 px-3 py-2 rounded border border-light-border-strong dark:border-dark-border-strong bg-light-background dark:bg-dark-surface-variant focus-within:ring-2 focus-within:ring-taxi-amber focus-within:border-taxi-amber transition-colors">
        <Icon name="location_on" className="text-[20px] text-taxi-amber shrink-0" />
        <div className="flex-1 min-w-0">
          <label htmlFor={id} className="block text-[11px] font-semibold uppercase tracking-wide text-light-muted dark:text-dark-muted leading-none mb-0.5">
            {label}
          </label>
          <input
            ref={setInputNode}
            autoComplete="off"
            id={id}
            placeholder={placeholder}
            type="text"
            value={value}
            onChange={handleInput}
            onFocus={() => {
              if (!value.trim()) {
                const matches = matchFallbackLocations('');
                setItems(matches.slice(0, 6));
                setOpen(matches.length > 0);
              } else if (items.length > 0) {
                setOpen(true);
              }
            }}
            className="w-full bg-transparent border-0 p-0 text-[16px] sm:text-body-md font-medium text-light-on-surface dark:text-dark-on-surface placeholder:text-light-muted/70 dark:placeholder:text-dark-muted/70 focus:outline-none focus:ring-0"
          />
        </div>
        {value && (
          <button
            aria-label={`Clear ${label} location`}
            type="button"
            onMouseDown={(e) => e.preventDefault()}
            onClick={handleClear}
            className="w-7 h-7 rounded-full flex items-center justify-center text-light-muted hover:text-light-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface dark:hover:text-dark-on-surface shrink-0"
          >
            <Icon name="close" className="text-[17px]" />
          </button>
        )}
      </div>

      {open && (items.length > 0 || searching) && (
        <div className="absolute left-0 right-0 mt-1 z-30 rounded-md bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-xl max-h-52 overflow-y-auto">
          {searching && (
            <div className="px-3.5 py-2 text-body-sm text-light-muted dark:text-dark-muted flex items-center gap-2 border-b border-light-border dark:border-dark-border">
              <Icon name="progress_activity" className="text-[16px] animate-spin text-taxi-amber" />
              <span>Searching locations…</span>
            </div>
          )}
          {items.map((item) => (
            <button
              key={item.label}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(item);
              }}
              className="w-full text-left px-3.5 py-2.5 text-body-sm text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center gap-2 border-b last:border-b-0 border-light-border/50 dark:border-dark-border/50"
            >
              <Icon name="location_on" className="text-[16px] text-taxi-amber shrink-0" />
              <span className="truncate">{item.label}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
