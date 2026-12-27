import { useState } from 'react';
import { eventBus } from '../core/eventBus';
import { nextTimeMode, type TimeMode } from '../game/world/timeOfDay';
import { useI18n } from '../i18n/I18nProvider';
import { loadSettings } from '../settings/storage';

const LABELS = { auto: 'time.auto', day: 'time.day', night: 'time.night' } as const;

function Icon({ mode }: { mode: TimeMode }) {
  if (mode === 'day') {
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <circle cx="12" cy="12" r="4.5" fill="currentColor" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((a) => (
          <line key={a} x1="12" y1="2.5" x2="12" y2="5.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" transform={`rotate(${a} 12 12)`} />
        ))}
      </svg>
    );
  }
  if (mode === 'night') {
    return (
      <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
        <path d="M19 14.5A8 8 0 0 1 9.5 5a8 8 0 1 0 9.5 9.5z" fill="currentColor" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 24 24" width="24" height="24" aria-hidden="true">
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 4a8 8 0 0 0 0 16z" fill="currentColor" />
    </svg>
  );
}

/** Switches the lighting between automatic (real Makkah time), always day and always night. */
export function TimeToggle() {
  const { t } = useI18n();
  const [mode, setMode] = useState<TimeMode>(() => loadSettings().timeMode);

  const cycle = () => {
    const next = nextTimeMode(mode);
    setMode(next);
    eventBus.emit('time:mode', next);
  };

  return (
    <button type="button" className="btn btn--small time-btn" aria-label={t(LABELS[mode])} title={t(LABELS[mode])} onClick={cycle}>
      <Icon mode={mode} />
    </button>
  );
}
