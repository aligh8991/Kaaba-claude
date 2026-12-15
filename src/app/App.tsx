import { useEffect, useRef, useState } from 'react';
import { I18nProvider } from '../i18n/I18nProvider';
import { LoadingScreen } from '../ui/LoadingScreen';
import { MenuScreen } from '../ui/MenuScreen';
import { OrientationNotice } from '../ui/OrientationNotice';
import { SettingsPanel } from '../ui/SettingsPanel';
import { WorldScreen } from '../ui/WorldScreen';

type Screen = 'loading' | 'menu' | 'world';

const MIN_LOADING_MS = 500;
const MAX_FONT_WAIT_MS = 2500;

function useBootSequence(onReady: () => void) {
  const onReadyRef = useRef(onReady);
  onReadyRef.current = onReady;

  useEffect(() => {
    let cancelled = false;
    const started = performance.now();
    const fontsReady = Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, MAX_FONT_WAIT_MS)),
    ]);
    fontsReady.then(() => {
      const wait = Math.max(0, MIN_LOADING_MS - (performance.now() - started));
      setTimeout(() => !cancelled && onReadyRef.current(), wait);
    });
    return () => {
      cancelled = true;
    };
  }, []);
}

function Shell() {
  const [screen, setScreen] = useState<Screen>('loading');
  const [settingsOpen, setSettingsOpen] = useState(false);

  useBootSequence(() => setScreen('menu'));

  return (
    <div className="app-frame">
      {screen === 'loading' && <LoadingScreen />}
      {screen === 'menu' && (
        <MenuScreen onStart={() => setScreen('world')} onOpenSettings={() => setSettingsOpen(true)} />
      )}
      {screen === 'world' && (
        <WorldScreen onBack={() => setScreen('menu')} onOpenSettings={() => setSettingsOpen(true)} />
      )}
      {settingsOpen && <SettingsPanel onClose={() => setSettingsOpen(false)} />}
      <OrientationNotice />
    </div>
  );
}

export function App() {
  return (
    <I18nProvider>
      <Shell />
    </I18nProvider>
  );
}
