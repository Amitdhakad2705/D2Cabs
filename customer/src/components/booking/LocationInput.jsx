import { useEffect, useRef, useState } from 'react';
import { matchFallbackLocations, searchLocations } from '../../data/cabs';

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
  const timerRef = useRef(null);
  const reqIdRef = useRef(0);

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
    <div ref={boxRef} className="field">
      <div className="field-row">
        <svg className="pin-icon" fill="currentColor" height="26" viewBox="0 0 24 24" width="26">
          <path d="M12 2C7.86 2 4.5 5.36 4.5 9.5C4.5 15.15 12 22 12 22C12 22 19.5 15.15 19.5 9.5C19.5 5.36 16.14 2 12 2ZM12 12.25C10.48 12.25 9.25 11.02 9.25 9.5C9.25 7.98 10.48 6.75 12 6.75C13.52 6.75 14.75 7.98 14.75 9.5C14.75 11.02 13.52 12.25 12 12.25Z" />
        </svg>
        <div className="field-text">
          <label htmlFor={id}>{label}</label>
          <input
            ref={inputRef}
            autoComplete="off"
            id={id}
            placeholder={placeholder}
            type="text"
            value={value}
            onChange={handleInput}
          />
        </div>
      </div>

      {open && (
        <div className="suggestions show">
          {searching && <div style={{ cursor: 'default', color: '#8a8a8e' }}>Searching…</div>}
          {items.map((item, idx) => (
            <div
              key={`${item.label}-${idx}`}
              onMouseDown={(e) => {
                e.preventDefault();
                handleSelect(item);
              }}
            >
              {item.label}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
