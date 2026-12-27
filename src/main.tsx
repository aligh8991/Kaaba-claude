import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { App } from './app/App';
import { audioEngine } from './audio/AudioEngine';
import './styles/global.css';

// Browsers only allow sound after a tap, so any tap or click starts (or resumes) the audio.
for (const type of ['pointerup', 'click', 'touchend'] as const) window.addEventListener(type, () => audioEngine.start(), { passive: true });

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
