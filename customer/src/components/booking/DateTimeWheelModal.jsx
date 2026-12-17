import { useEffect, useMemo, useRef, useState } from 'react';
import {
  DAY_NAMES_FULL,
  DAY_NAMES_SHORT,
  MONTH_NAMES_SHORT,
  formatDateDisplay,
  formatTimeDisplay,
} from '../../utils/bookingDates';

// Matches .d2-home-page .wheel-item { height: 52px } in styles/home.css
const ITEM_H = 52;
const HOUR_OPTIONS = Array.from({ length: 12 }, (_, i) => (i === 0 ? 12 : i));
const MINUTE_OPTIONS = Array.from({ length: 12 }, (_, i) => i * 5);
const PERIOD_OPTIONS = ['AM', 'PM'];
const MONTH_NAMES_FULL = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

function startOfDay(d) {
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

function sameDay(a, b) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

function WheelColumn({ items, formatItem, loop = false, selectedIndex, onChangeIndex, label }) {
  const ref = useRef(null);
  const timerRef = useRef(null);
  const frameRef = useRef(false);
  const ignoreScrollRef = useRef(false);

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
    const targetTop = targetIdx * ITEM_H;
    if (Math.abs(el.scrollTop - targetTop) < 2) return;
    ignoreScrollRef.current = true;
    el.scrollTo({ top: targetTop, behavior: 'auto' });
    const id = requestAnimationFrame(() => {
      ignoreScrollRef.current = false;
    });
    return () => cancelAnimationFrame(id);
  }, [loop, items.length, selectedIndex]);

  useEffect(() => () => clearTimeout(timerRef.current), []);

  function stepBy(delta) {
    const count = items.length;
    if (loop) {
      onChangeIndex(((selectedIndex + delta) % count + count) % count);
    } else {
      onChangeIndex(Math.max(0, Math.min(count - 1, selectedIndex + delta)));
    }
  }

  function handleScroll() {
    if (ignoreScrollRef.current) return;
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
      const snapTop = (loop && (physicalIdx < count || physicalIdx >= count * 4)
        ? count * 2 + logicalIdx
        : loop
          ? physicalIdx
          : logicalIdx) * ITEM_H;
      if (Math.abs(el.scrollTop - snapTop) >= 1) {
        ignoreScrollRef.current = true;
        el.scrollTo({ top: snapTop, behavior: 'auto' });
        requestAnimationFrame(() => {
          ignoreScrollRef.current = false;
        });
      }
    }, 60);
  }

  return (
    <div className="wheel-col">
      <button
        aria-label={`Previous ${label}`}
        className="wheel-step-btn"
        type="button"
        onClick={() => stepBy(-1)}
      >
        ▲
      </button>
      <div ref={ref} className="wheel" onScroll={handleScroll}>
        <div className="wheel-pad" />
        {renderedItems.map((entry) => (
          <div
            key={entry.key}
            className={`wheel-item${entry.idx === selectedIndex ? ' selected' : ''}`}
            data-idx={entry.idx}
            onClick={() => onChangeIndex(entry.idx)}
          >
            {formatItem(entry.item)}
          </div>
        ))}
        <div className="wheel-pad" />
      </div>
      <button
        aria-label={`Next ${label}`}
        className="wheel-step-btn"
        type="button"
        onClick={() => stepBy(1)}
      >
        ▼
      </button>
    </div>
  );
}

function DateCalendarBody({ selectedDate, minSelectableDate, maxSelectableDate, onSelectDate }) {
  const [viewMonth, setViewMonth] = useState(
    () => new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1)
  );

  useEffect(() => {
    setViewMonth(new Date(selectedDate.getFullYear(), selectedDate.getMonth(), 1));
  }, [selectedDate]);

  const minMonth = new Date(minSelectableDate.getFullYear(), minSelectableDate.getMonth(), 1);
  const maxMonth = new Date(maxSelectableDate.getFullYear(), maxSelectableDate.getMonth(), 1);
  const canPrev = viewMonth > minMonth;
  const canNext = viewMonth < maxMonth;

  const today = startOfDay(new Date());
  const tomorrow = new Date(today);
  tomorrow.setDate(tomorrow.getDate() + 1);

  const cells = useMemo(() => {
    const year = viewMonth.getFullYear();
    const month = viewMonth.getMonth();
    const firstWeekday = new Date(year, month, 1).getDay();
    const daysInMonth = new Date(year, month + 1, 0).getDate();
    const list = [];
    for (let i = 0; i < firstWeekday; i += 1) list.push(null);
    for (let day = 1; day <= daysInMonth; day += 1) {
      list.push(new Date(year, month, day));
    }
    return list;
  }, [viewMonth]);

  const shiftMonth = (delta) => {
    setViewMonth((prev) => new Date(prev.getFullYear(), prev.getMonth() + delta, 1));
  };

  return (
    <div className="d2-cal-wrap">
      <div className="d2-cal-shortcuts">
        {[
          { label: 'Today', date: today },
          { label: 'Tomorrow', date: tomorrow },
        ].map((item) => {
          const disabled = item.date < minSelectableDate || item.date > maxSelectableDate;
          const active = sameDay(item.date, selectedDate);
          return (
            <button
              key={item.label}
              className={`d2-cal-chip${active ? ' active' : ''}`}
              disabled={disabled}
              type="button"
              onClick={() => onSelectDate(item.date)}
            >
              {item.label} · {item.date.getDate()} {MONTH_NAMES_SHORT[item.date.getMonth()]}
            </button>
          );
        })}
      </div>

      <div className="d2-cal-nav">
        <button
          aria-label="Previous month"
          className="d2-cal-nav-btn"
          disabled={!canPrev}
          type="button"
          onClick={() => shiftMonth(-1)}
        >
          ‹
        </button>
        <div className="d2-cal-month">
          {MONTH_NAMES_FULL[viewMonth.getMonth()]} {viewMonth.getFullYear()}
        </div>
        <button
          aria-label="Next month"
          className="d2-cal-nav-btn"
          disabled={!canNext}
          type="button"
          onClick={() => shiftMonth(1)}
        >
          ›
        </button>
      </div>

      <div className="d2-cal-weekdays">
        {DAY_NAMES_SHORT.map((d) => (
          <span key={d}>{d}</span>
        ))}
      </div>

      <div className="d2-cal-grid">
        {cells.map((cellDate, idx) => {
          if (!cellDate) return <span key={`empty-${idx}`} className="d2-cal-empty" />;
          const disabled = cellDate < minSelectableDate || cellDate > maxSelectableDate;
          const isSelected = sameDay(cellDate, selectedDate);
          const isToday = sameDay(cellDate, today);
          return (
            <button
              key={cellDate.getTime()}
              aria-label={formatDateDisplay(cellDate)}
              className={`d2-cal-day${isSelected ? ' selected' : ''}${isToday ? ' today' : ''}`}
              disabled={disabled}
              type="button"
              onClick={() => onSelectDate(cellDate)}
            >
              {cellDate.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

const MODAL_TITLES = {
  startDate: 'Select Pickup Date',
  startTime: 'Select Pickup Time',
  endDate: 'Select Return Date',
  endTime: 'Select Return Time',
};

export default function DateTimeWheelModal({ mode, value, minDate, onClose, onConfirm }) {
  const isDateMode = mode === 'startDate' || mode === 'endDate';
  const isEnd = mode === 'endDate' || mode === 'endTime';

  const today = useMemo(() => startOfDay(new Date()), []);
  const maxDate = useMemo(() => {
    const d = new Date(today);
    d.setDate(d.getDate() + 89);
    return d;
  }, [today]);

  const minSelectableDay = useMemo(() => {
    if (mode === 'endDate' && minDate instanceof Date && !Number.isNaN(minDate.getTime())) {
      const m = startOfDay(minDate);
      return m > today ? m : today;
    }
    return today;
  }, [mode, minDate, today]);

  const baseDate = useMemo(() => {
    const d = value instanceof Date && !Number.isNaN(value.getTime()) ? new Date(value) : new Date();
    return d;
  }, [value]);

  const [pickedDay, setPickedDay] = useState(() => {
    const day = startOfDay(baseDate);
    return day < minSelectableDay ? minSelectableDay : day;
  });

  const initialTime = useMemo(() => {
    const h24 = baseDate.getHours();
    const hour12 = h24 % 12 || 12;
    const min = (Math.round(baseDate.getMinutes() / 5) * 5) % 60;
    const periodIdx = h24 >= 12 ? 1 : 0;
    return {
      hourIdx: Math.max(0, HOUR_OPTIONS.indexOf(hour12)),
      minuteIdx: Math.max(0, MINUTE_OPTIONS.indexOf(min)),
      periodIdx,
    };
  }, [baseDate]);

  const [hourIdx, setHourIdx] = useState(initialTime.hourIdx);
  const [minuteIdx, setMinuteIdx] = useState(initialTime.minuteIdx);
  const [periodIdx, setPeriodIdx] = useState(initialTime.periodIdx);
  const [inlineErr, setInlineErr] = useState('');

  useEffect(() => {
    const day = startOfDay(baseDate);
    setPickedDay(day < minSelectableDay ? minSelectableDay : day);
    setHourIdx(initialTime.hourIdx);
    setMinuteIdx(initialTime.minuteIdx);
    setPeriodIdx(initialTime.periodIdx);
    setInlineErr('');
  }, [baseDate, minSelectableDay, initialTime, mode]);

  if (!mode) return null;

  const hour12 = HOUR_OPTIONS[hourIdx];
  const minute = MINUTE_OPTIONS[minuteIdx];
  const period = PERIOD_OPTIONS[periodIdx];

  const previewDate = new Date(isDateMode ? pickedDay : baseDate);
  if (isDateMode) {
    previewDate.setHours(baseDate.getHours(), baseDate.getMinutes(), 0, 0);
  } else {
    let h24 = hour12 % 12;
    if (period === 'PM') h24 += 12;
    previewDate.setHours(h24, minute, 0, 0);
  }

  function handleContinue() {
    if (mode === 'startDate') {
      const next = new Date(pickedDay);
      next.setHours(baseDate.getHours(), baseDate.getMinutes(), 0, 0);
      // If switching back to Today leaves the previous time in the past, move ahead 90m.
      if (next < new Date()) {
        const soon = new Date(Date.now() + 90 * 60 * 1000);
        const roundedMin = Math.ceil(soon.getMinutes() / 5) * 5;
        soon.setMinutes(roundedMin, 0, 0);
        onConfirm(soon);
        return;
      }
      onConfirm(next);
      return;
    }

    if (mode === 'startTime') {
      if (previewDate < new Date()) {
        setInlineErr("Pickup time can't be in the past.");
        return;
      }
      onConfirm(previewDate);
      return;
    }

    if (mode === 'endDate') {
      const next = new Date(pickedDay);
      next.setHours(baseDate.getHours(), baseDate.getMinutes(), 0, 0);
      if (minDate && next <= minDate) {
        const shifted = new Date(minDate);
        shifted.setHours(shifted.getHours() + 1);
        if (sameDay(shifted, pickedDay)) {
          onConfirm(shifted);
          return;
        }
        setInlineErr('Return date & time must be after pickup.');
        return;
      }
      onConfirm(next);
      return;
    }

    if (mode === 'endTime') {
      if (minDate && previewDate <= minDate) {
        setInlineErr('Return time must be after pickup time.');
        return;
      }
      onConfirm(previewDate);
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
          <h2>{MODAL_TITLES[mode] || 'Select Date & Time'}</h2>
          <button aria-label="Close" className="modal-close" type="button" onClick={onClose}>
            ✕
          </button>
        </div>

        {isDateMode ? (
          <DateCalendarBody
            maxSelectableDate={maxDate}
            minSelectableDate={minSelectableDay}
            selectedDate={pickedDay}
            onSelectDate={(d) => {
              setPickedDay(d);
              setInlineErr('');
            }}
          />
        ) : (
          <>
            <div className="wheel-label wheel-guide is-time">
              <span>Hour</span>
              <span>Minute</span>
              <span>AM / PM</span>
            </div>

            <div className="wheel-wrap is-time">
              <div className="wheel-highlight" />
              <WheelColumn
                loop
                formatItem={(it) => String(it)}
                items={HOUR_OPTIONS}
                label="hour"
                selectedIndex={hourIdx}
                onChangeIndex={(i) => {
                  setHourIdx(i);
                  setInlineErr('');
                }}
              />
              <WheelColumn
                loop
                formatItem={(it) => String(it).padStart(2, '0')}
                items={MINUTE_OPTIONS}
                label="minute"
                selectedIndex={minuteIdx}
                onChangeIndex={(i) => {
                  setMinuteIdx(i);
                  setInlineErr('');
                }}
              />
              <WheelColumn
                formatItem={(it) => it}
                items={PERIOD_OPTIONS}
                label="period"
                selectedIndex={periodIdx}
                onChangeIndex={(i) => {
                  setPeriodIdx(i);
                  setInlineErr('');
                }}
              />
            </div>
          </>
        )}

        <div className="modal-divider" />
        <div className="modal-summary">
          <label>{isEnd ? 'Trip End' : 'Trip Start'}</label>
          <div className="ms-dt">
            {isDateMode ? formatDateDisplay(previewDate) : formatTimeDisplay(previewDate)}
          </div>
          <div className="ms-day">
            {isDateMode
              ? `${DAY_NAMES_FULL[previewDate.getDay()]} · ${formatTimeDisplay(previewDate)}`
              : `${formatDateDisplay(previewDate)} · ${DAY_NAMES_FULL[previewDate.getDay()]}`}
          </div>
        </div>

        {inlineErr && <div className="error show">{inlineErr}</div>}

        <button className="modal-continue" type="button" onClick={handleContinue}>
          {isDateMode ? 'Confirm Date' : 'Confirm Time'}
        </button>
      </div>
    </div>
  );
}
