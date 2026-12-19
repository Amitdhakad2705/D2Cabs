import { useEffect, useMemo, useState } from 'react';
import {
  DAY_NAMES_FULL,
  DAY_NAMES_SHORT,
  MONTH_NAMES_SHORT,
  formatDateDisplay,
  formatTimeDisplay,
} from '../../utils/bookingDates';
import Icon from '../Icon';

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

const MODAL_TITLES = {
  startDate: 'Select Pickup Date',
  startTime: 'Select Pickup Time',
  endDate: 'Select Return Date',
  endTime: 'Select Return Time',
};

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

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2">
        {[
          { label: 'Today', date: today },
          { label: 'Tomorrow', date: tomorrow },
        ].map((item) => {
          const disabled = item.date < minSelectableDate || item.date > maxSelectableDate;
          const active = sameDay(item.date, selectedDate);
          return (
            <button
              key={item.label}
              disabled={disabled}
              type="button"
              onClick={() => onSelectDate(item.date)}
              className={`px-3 py-1.5 rounded-full text-label-md border transition-colors disabled:opacity-40 ${
                active
                  ? 'bg-taxi-amber-soft border-taxi-amber text-on-taxi-amber-soft'
                  : 'border-light-border dark:border-dark-border text-light-muted dark:text-dark-muted hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
              }`}
            >
              {item.label} ({item.date.getDate()} {MONTH_NAMES_SHORT[item.date.getMonth()]})
            </button>
          );
        })}
      </div>

      <div className="flex items-center justify-between">
        <button
          aria-label="Previous month"
          disabled={!canPrev}
          type="button"
          onClick={() => setViewMonth((p) => new Date(p.getFullYear(), p.getMonth() - 1, 1))}
          className="w-9 h-9 rounded flex items-center justify-center border border-light-border dark:border-dark-border disabled:opacity-40 hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
        >
          <Icon name="chevron_left" className="text-[18px]" />
        </button>
        <span className="font-semibold text-body-lg text-light-on-surface dark:text-dark-on-surface">
          {MONTH_NAMES_FULL[viewMonth.getMonth()]} {viewMonth.getFullYear()}
        </span>
        <button
          aria-label="Next month"
          disabled={!canNext}
          type="button"
          onClick={() => setViewMonth((p) => new Date(p.getFullYear(), p.getMonth() + 1, 1))}
          className="w-9 h-9 rounded flex items-center justify-center border border-light-border dark:border-dark-border disabled:opacity-40 hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant"
        >
          <Icon name="chevron_right" className="text-[18px]" />
        </button>
      </div>

      <div className="grid grid-cols-7 gap-1 text-center">
        {DAY_NAMES_SHORT.map((d) => (
          <div key={d} className="py-1 text-label-md text-light-muted dark:text-dark-muted">
            {d}
          </div>
        ))}
        {cells.map((cellDate, idx) => {
          if (!cellDate) return <div key={`empty-${idx}`} />;
          const disabled = cellDate < minSelectableDate || cellDate > maxSelectableDate;
          const isSelected = sameDay(cellDate, selectedDate);
          const isToday = sameDay(cellDate, today);
          return (
            <button
              key={cellDate.getTime()}
              aria-label={formatDateDisplay(cellDate)}
              disabled={disabled}
              type="button"
              onClick={() => onSelectDate(cellDate)}
              className={`h-9 rounded text-body-sm tabular-nums font-medium transition-colors ${
                isSelected
                  ? 'bg-taxi-amber text-on-taxi-amber font-bold shadow-sm'
                  : disabled
                    ? 'text-light-muted/40 dark:text-dark-muted/40 cursor-not-allowed'
                    : isToday
                      ? 'border border-taxi-amber text-light-on-surface dark:text-dark-on-surface hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                      : 'hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface'
              }`}
            >
              {cellDate.getDate()}
            </button>
          );
        })}
      </div>
    </div>
  );
}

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
    return value instanceof Date && !Number.isNaN(value.getTime()) ? new Date(value) : new Date();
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

  useEffect(() => {
    if (!mode) return undefined;
    function onKeyDown(e) {
      if (e.key === 'Escape') onClose();
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [mode, onClose]);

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

  function stepHour(delta) {
    setHourIdx((idx) => (idx + delta + HOUR_OPTIONS.length) % HOUR_OPTIONS.length);
    setInlineErr('');
  }

  function stepMinute(deltaSteps) {
    setMinuteIdx((idx) => (idx + deltaSteps + MINUTE_OPTIONS.length) % MINUTE_OPTIONS.length);
    setInlineErr('');
  }

  function togglePeriod() {
    setPeriodIdx((idx) => (idx === 0 ? 1 : 0));
    setInlineErr('');
  }

  function handleContinue() {
    if (mode === 'startDate') {
      const next = new Date(pickedDay);
      next.setHours(baseDate.getHours(), baseDate.getMinutes(), 0, 0);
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
      className="fixed inset-0 z-50 bg-navy-brand/60 backdrop-blur-sm flex items-end md:items-center justify-center p-0 md:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        className={`animate-modal-pop w-full ${isDateMode ? 'max-w-md' : 'max-w-sm'} rounded-t-2xl md:rounded-lg max-h-[88dvh] flex flex-col bg-light-surface dark:bg-dark-surface border border-light-border dark:border-dark-border shadow-xl overflow-hidden`}
      >
        <div className="px-5 py-4 border-b border-light-border dark:border-dark-border flex items-center justify-between shrink-0">
          <h3 className="font-headline text-headline-sm text-light-on-surface dark:text-dark-on-surface">
            {MODAL_TITLES[mode] || 'Select Date & Time'}
          </h3>
          <button
            type="button"
            aria-label="Close"
            onClick={onClose}
            className="w-11 h-11 rounded flex items-center justify-center hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant text-light-on-surface dark:text-dark-on-surface"
          >
            <Icon name="close" className="text-[20px]" />
          </button>
        </div>

        <div className="p-5 space-y-4 overflow-y-auto flex-1">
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
            <div className="space-y-4">
              <div className="grid grid-cols-3 gap-3 text-center text-label-md text-light-muted dark:text-dark-muted">
                <span>Hour</span>
                <span>Minute</span>
                <span>AM / PM</span>
              </div>
              <div className="grid grid-cols-3 gap-3 items-center text-center">
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    aria-label="Increase hour"
                    onClick={() => stepHour(1)}
                    className="w-10 h-9 rounded border border-light-border dark:border-dark-border hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center justify-center"
                  >
                    <Icon name="keyboard_arrow_up" className="text-[20px]" />
                  </button>
                  <div className="w-full py-2.5 rounded bg-taxi-amber-soft text-on-taxi-amber-soft font-headline font-bold text-headline-md tabular-nums">
                    {String(hour12).padStart(2, '0')}
                  </div>
                  <button
                    type="button"
                    aria-label="Decrease hour"
                    onClick={() => stepHour(-1)}
                    className="w-10 h-9 rounded border border-light-border dark:border-dark-border hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center justify-center"
                  >
                    <Icon name="keyboard_arrow_down" className="text-[20px]" />
                  </button>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    aria-label="Increase minutes"
                    onClick={() => stepMinute(1)}
                    className="w-10 h-9 rounded border border-light-border dark:border-dark-border hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center justify-center"
                  >
                    <Icon name="keyboard_arrow_up" className="text-[20px]" />
                  </button>
                  <div className="w-full py-2.5 rounded bg-taxi-amber-soft text-on-taxi-amber-soft font-headline font-bold text-headline-md tabular-nums">
                    {String(minute).padStart(2, '0')}
                  </div>
                  <button
                    type="button"
                    aria-label="Decrease minutes"
                    onClick={() => stepMinute(-1)}
                    className="w-10 h-9 rounded border border-light-border dark:border-dark-border hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center justify-center"
                  >
                    <Icon name="keyboard_arrow_down" className="text-[20px]" />
                  </button>
                </div>

                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    aria-label="Toggle AM PM"
                    onClick={togglePeriod}
                    className="w-10 h-9 rounded border border-light-border dark:border-dark-border hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center justify-center"
                  >
                    <Icon name="keyboard_arrow_up" className="text-[20px]" />
                  </button>
                  <div className="w-full py-2.5 rounded bg-taxi-amber-soft text-on-taxi-amber-soft font-headline font-bold text-headline-md">
                    {period}
                  </div>
                  <button
                    type="button"
                    aria-label="Toggle AM PM"
                    onClick={togglePeriod}
                    className="w-10 h-9 rounded border border-light-border dark:border-dark-border hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant flex items-center justify-center"
                  >
                    <Icon name="keyboard_arrow_down" className="text-[20px]" />
                  </button>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-1.5">
                {[0, 15, 30, 45].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => {
                      setMinuteIdx(MINUTE_OPTIONS.indexOf(m));
                      setInlineErr('');
                    }}
                    className={`py-1 rounded text-label-md border transition-colors ${
                      minute === m
                        ? 'bg-taxi-amber-soft border-taxi-amber text-on-taxi-amber-soft'
                        : 'border-light-border dark:border-dark-border text-light-muted dark:text-dark-muted hover:bg-light-surface-variant dark:hover:bg-dark-surface-variant'
                    }`}
                  >
                    :{String(m).padStart(2, '0')}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="p-3 rounded bg-light-surface-variant dark:bg-dark-surface-variant flex items-center justify-between text-body-sm gap-2">
            <span className="text-light-muted dark:text-dark-muted shrink-0">
              {isEnd ? 'Trip End' : 'Trip Start'}
            </span>
            <div className="text-right">
              <div className="font-semibold tabular-nums text-light-on-surface dark:text-dark-on-surface">
                {isDateMode ? formatDateDisplay(previewDate) : formatTimeDisplay(previewDate)}
              </div>
              <div className="text-[11px] text-light-muted dark:text-dark-muted">
                {isDateMode
                  ? `${DAY_NAMES_FULL[previewDate.getDay()]} · ${formatTimeDisplay(previewDate)}`
                  : `${formatDateDisplay(previewDate)} · ${DAY_NAMES_FULL[previewDate.getDay()]}`}
              </div>
            </div>
          </div>

          {inlineErr && (
            <div className="p-3 rounded bg-error-soft text-on-error-soft text-body-sm font-medium">
              {inlineErr}
            </div>
          )}

          <button
            type="button"
            onClick={handleContinue}
            className="w-full h-11 rounded bg-taxi-amber hover:bg-taxi-amber-hover text-on-taxi-amber font-semibold text-label-lg transition-colors"
          >
            {isDateMode ? 'Confirm Date' : 'Confirm Time'}
          </button>
        </div>
      </div>
    </div>
  );
}
