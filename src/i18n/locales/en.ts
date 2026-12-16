// All user-facing text lives in locale files, never in components or game logic.
export const en = {
  'app.title': 'Project Kaaba',
  'app.tagline': 'Explore the courtyard of Masjid al-Haram and learn as you walk.',
  'loading.message': 'Preparing the courtyard…',
  'menu.start': 'Start exploring',
  'menu.settings': 'Settings',
  'settings.title': 'Settings',
  'settings.language': 'Language',
  'settings.close': 'Close settings',
  'world.back': 'Back to menu',
  'world.settings': 'Open settings',
  'world.zoomIn': 'Explore closer',
  'world.zoomOut': 'View whole courtyard',
  'world.hint': 'Tap the ground to walk there.',
  'world.provisional': 'Provisional layout: measurements are still being verified.',
  'orientation.title': 'Please rotate your phone',
  'orientation.body': 'Project Kaaba works in portrait mode. Turn your phone upright to continue.',
};

export type Messages = typeof en;
export type MessageKey = keyof Messages;
