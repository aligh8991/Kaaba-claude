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
  'world.hint': 'Tap the ground to walk there. Pinch to zoom.',
  'world.provisional': 'Provisional layout: measurements are still being verified.',
  'station.library.name': 'Library',
  'station.quran.name': 'Quran Center',
  'station.prayer.name': 'Prayer Education',
  'interaction.enter': 'Enter {name}',
  'interaction.leave': 'Leave',
  'interaction.browse': 'Browse books',
  'interaction.read': 'Read',
  'interaction.view': 'View',
  'content.close': 'Close',
  'content.sample.book.title': 'Sample book',
  'content.sample.quran.title': 'Quran reading station',
  'content.sample.prayer.title': 'Prayer guidance board',
  'content.placeholder.body':
    'This is a placeholder. Real books, articles and verified Quran text, each with its references, arrive with the educational platform.',
  'orientation.title': 'Please rotate your phone',
  'orientation.body': 'Project Kaaba works in portrait mode. Turn your phone upright to continue.',
};

export type Messages = typeof en;
export type MessageKey = keyof Messages;
