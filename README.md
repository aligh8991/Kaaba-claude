# Project Kaaba (working name)

Interactive educational encyclopedia set in a pixel-art recreation of the Masjid al-Haram inner courtyard.
Portrait-first mobile browser app: React + TypeScript + Phaser, built with Vite, deployed to GitHub Pages by GitHub Actions.

Status: **Foundation, app shell (English/Arabic + RTL) and world engine** (collisions, tap-to-move pathfinding, two camera views). The map itself is a provisional placeholder.

## Run locally

Requires Node.js 22 or newer.

```bash
npm install
npm run dev        # http://localhost:5173 (open on your phone via the network URL)
npm run build      # typecheck + production build into dist/
npm run preview    # serve the production build locally
npm test           # run the collision and pathfinding tests
```

## Deploy to GitHub Pages

1. Create a GitHub repository and upload every file in this folder (keep `.github/` and `package-lock.json`).
2. In the repository: **Settings > Pages > Build and deployment > Source: GitHub Actions**.
3. Push to the `main` branch. The workflow in `.github/workflows/deploy.yml` builds and publishes the site.
4. Your site appears at `https://<your-username>.github.io/<repository-name>/`.

The build uses a relative base path, so no configuration is needed for any repository name.

## Project structure

```
src/
  main.tsx              Entry point
  app/App.tsx           App shell: screen flow (loading, menu, world) and settings
  ui/                   React interface only (menu, settings, loading, orientation notice)
  core/eventBus.ts      Typed events between the React UI and the Phaser world
  game/                 Phaser world, kept separate from the UI
    createGame.ts         Engine configuration
    PhaserGame.tsx        React host for the canvas
    scenes/WorldScene.ts  Courtyard scene: drawing, tap input, player, camera
    camera/               Navigation (whole courtyard) and exploration (close) views
    entities/Player.ts    Placeholder player that walks along a path
    world/worldData.ts    World data in meters (Kaaba center = origin). Provisional values.
    world/NavGrid.ts      Walkable/blocked grid built from the world data
    world/pathfinding.ts  A* pathfinding with path smoothing
tests/                  Collision and pathfinding tests (vitest)
  i18n/                 Localization: language list, provider, locale files (en, ar)
  settings/             Device settings storage (separate from learning progress)
  styles/global.css     Design tokens and styles (logical properties for RTL)
```

## Debugging

Open the site with `?debug=nav` at the end of the address to see blocked ground in red.

## Rules this project follows

- No user-facing text in components or game code: use keys in `src/i18n/locales/`.
- No text drawn inside the Phaser canvas: all text is HTML so Arabic shapes and flows correctly.
- World measurements live in data files in real meters, so corrections never require redrawing code.
- Quranic text will never be generated or edited by AI; it will come from verified Tanzil files.

## Add a language

1. Add `src/i18n/locales/<code>.ts` typed as `Messages` (the compiler flags missing keys).
2. Register it in `src/i18n/config.ts` (`MESSAGES` and `LOCALES`).

## Next milestones

3. Procedural micropixel art, characters, NPCs, day/night (Makkah time), audio.
4. Interactions and educational content, Quran reader, search.
5. Accounts and sync (Supabase free tier), then testing and release.
