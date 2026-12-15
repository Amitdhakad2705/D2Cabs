import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DAY_NAMES_FULL,
  buildDateOptions,
  formatDateDisplay,
  formatTimeDisplay,
} from '../../utils/bookingDates';

const ITEM_H = 44;
const HOUR_OPTIONS = Array.from({ length: 12 }, (_, i) => (i === 0 ? 12 : i));
const MINUTE_OPTIONS = Array.from({ length: 12 }, (_, i) => i * 5);
const PERIOD_OPTIONS = ['AM', 'PM'];

function WheelColumn({ items, formatItem, loop = false, selectedIndex, onChangeIndex, flexStyle }) {
  const ref = useRef(null);
  const timerRef = useRef(null);
  const frameRef = useRef(false);

  const renderedItems = useMemo(() => {
    if (!loop) return items.map((item, i) => ({ item, idx: i, key: i }));
    return Array.from({ length: 5 }, () => items)
      .flat()
      .map((item, physicalIdx) => ({
        item,
        idx: physicalIdx % items.length,
        key: physicalIdx,
      }));
  }, [items, loop]);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const targetIdx = loop ? items.length * 2 + selectedIndex : selectedIndex;
    el.scrollTo({ top: targetIdx * ITEM_H, behavior: 'auto' });
  }, [loop, items.length, selectedIndex]);

  function handleScroll() {
    const el = ref.current;
    if (!el) return;

    const sync = () => {
      const physicalIdx = Math.round(el.scrollTop / ITEM_H);
      const count = items.length;
      const logicalIdx = loop
        ? ((physicalIdx % count) + count) % count
        : Math.max(0, Math.min(count - 1, physicalIdx));
      onChangeIndex(logicalIdx);
      return { physicalIdx, logicalIdx };
    };

    if (!frameRef.current) {
      frameRef.current = true;
      requestAnimationFrame(() => {
        frameRef.current = false;
        sync();
      });
    }

    clearTimeout(timerRef.current);
    timerRef.current = setTimeout(() => {
      const { physicalIdx, logicalIdx } = sync();
      const count = items.length;
      if (loop && (physicalIdx < count || physicalIdx >= count * 4)) {
        el.scrollTo({ top: (count * 2 + logicalIdx) * ITEM_H, behavior: 'auto' });
      } else {
        el.scrollTo({ top: (loop ? physicalIdx : logicalIdx) * ITEM_H, behavior: 'auto' });
      }
    }, 35);
  }

  return (
    <div ref={ref} className="wheel" style={flexStyle} onScroll={handleScroll}>
      <div className="wheel-pad" />
      {renderedItems.map((entry) => (
        <div
          key={entry.key}
          className={`wheel-item${entry.idx === selectedIndex ? ' selected' : ''}`}
          data-idx={entry.idx}
          onClick={() => {
            onChangeIndex(entry.idx);
            const target = loop ? items.length * 2 + entry.idx : entry.idx;
            ref.current?.scrollTo({ top: target * ITEM_H, behavior: 'smooth' });
          }}
        >
          {formatItem(entry.item)}
        </div>
      ))}
      <div className="wheel-pad" />
    </div>
  );
}

export default function DateTimeWheelModal({ mode, value, minDate, onClose, onConfirm }) {
  const dateOptions = useMemo(() => buildDateOptions(60), []);

  const initialIndexes = useMemo(() => {
    const d = value instanceof Date && !Number.isNaN(value.getTime()) ? value : new Date();
    const dayKey = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    let dateIdx = dateOptions.findIndex((o) => o.date.getTime() === dayKey);
    if (dateIdx === -1) dateIdx = 0;

    const h24 = d.getHours();
    const hour12 = h24 % 12 || 12;
    const min = Math.round(d.getMinutes() / 5) * 5 % 60;
    const periodIdx = h24 >= 12 ? 1 : 0;

    return {
      dateIdx,
      hourIdx: Math.max(0, HOUR_OPTIONS.indexOf(hour12)),
      minuteIdx: Math.max(0, MINUTE_OPTIONS.indexOf(min)),
      periodIdx,
    };
  }, [value, dateOptions]);

  const [dateIdx, setDateIdx] = useState(initialIndexes.dateIdx);
  const [hourIdx, setHourIdx] = useState(initialIndexes.hourIdx);
  const [minuteIdx, setMinuteIdx] = useState(initialIndexes.minuteIdx);
  const [periodIdx, setPeriodIdx] = useState(initialIndexes.periodIdx);
  const [inlineErr, setInlineErr] = useState('');

  useEffect(() => {
    setDateIdx(initialIndexes.dateIdx);
    setHourIdx(initialIndexes.hourIdx);
    setMinuteIdx(initialIndexes.minuteIdx);
    setPeriodIdx(initialIndexes.periodIdx);
    setInlineErr('');
  }, [initialIndexes, mode]);

  if (!mode) return null;

  const currentDate = dateOptions[dateIdx]?.date || dateOptions[0].date;
  const hour12 = HOUR_OPTIONS[hourIdx];
  const minute = MINUTE_OPTIONS[minuteIdx];
  const period = PERIOD_OPTIONS[periodIdx];

  const previewDate = new Date(currentDate);
  let h24 = hour12 % 12;
  if (period === 'PM') h24 += 12;
  previewDate.setHours(h24, minute, 0, 0);

  function handleContinue() {
    if (mode === 'start') {
      onConfirm(previewDate);
      return;
    }
    if (mode === 'endDate') {
      const base = value instanceof Date ? new Date(value) : new Date();
      const next = new Date(currentDate);
      next.setHours(base.getHours(), base.getMinutes(), 0, 0);
      onConfirm(next);
      return;
    }
    if (mode === 'endTime') {
      const base = value instanceof Date ? new Date(value) : new Date();
      const next = new Date(base);
      next.setHours(h24, minute, 0, 0);
      if (minDate && next <= minDate) {
        setInlineErr('Trip end time must be after trip start.');
        return;
      }
      onConfirm(next);
    }
  }

  return (
    <div
      className="modal-overlay show"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="modal-sheet">
        <div className="modal-header">
          <h2>
            {mode === 'start'
              ? 'Select Trip Start Date & Time'
              : mode === 'endDate'
                ? 'Select Trip End Date'
                : 'Select Trip End Time'}
          </h2>
          <button className="modal-close" type="button" onClick={onClose}>
            ✕
          </button>
        </div>

        {mode === 'start' && (
          <div className="wheel-label wheel-guide">
            <span>Date</span>
            <span>Hour</span>
            <span>Minute</span>
            <span aria-hidden="true" />
          </div>
        )}
        {mode === 'endDate' && <div className="wheel-label">Return Date</div>}

        <div className="wheel-wrap">
          <div className="wheel-highlight" />
          {mode !== 'endTime' && (
            <WheelColumn
              flexStyle={mode === 'endDate' ? { flex: 1 } : undefined}
              formatItem={(it) => it.label}
              items={dateOptions}
              selectedIndex={dateIdx}
              onChangeIndex={setDateIdx}
            />
          )}
          {mode !== 'endDate' && (
            <>
              <WheelColumn
                loop
                formatItem={(it) => String(it)}
                items={HOUR_OPTIONS}
                selectedIndex={hourIdx}
                onChangeIndex={setHourIdx}
              />
              <WheelColumn
                loop
                formatItem={(it) => String(it).padStart(2, '0')}
                items={MINUTE_OPTIONS}
                selectedIndex={minuteIdx}
                onChangeIndex={setMinuteIdx}
              />
              <WheelColumn
                formatItem={(it) => it}
                items={PERIOD_OPTIONS}
                selectedIndex={periodIdx}
                onChangeIndex={setPeriodIdx}
              />
            </>
          )}
        </div>

        <div className="modal-divider" />
        <div className="modal-summary">
          <label>{mode === 'start' ? 'Trip Start' : 'Trip End'}</label>
          <div className="ms-dt">
            {mode === 'start'
              ? `${formatDateDisplay(currentDate)}, ${hour12}:${String(minute).padStart(2, '0')} ${period}`
              : mode === 'endDate'
                ? formatDateDisplay(currentDate)
                : formatTimeDisplay(previewDate)}
          </div>
          <div className="ms-day">{mode === 'endTime' ? 'Return time' : DAY_NAMES_FULL[currentDate.getDay()]}</div>
        </div>

        {inlineErr && <div className="error show">{inlineErr}</div>}

        <button className="modal-continue" type="button" onClick={handleContinue}>
          Continue
        </button>
      </div>
    </div>
  );
}
