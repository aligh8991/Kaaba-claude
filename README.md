# Project Kaaba (working name)

Interactive educational encyclopedia set in a pixel-art recreation of the Masjid al-Haram inner courtyard.
Portrait-first mobile browser app: React + TypeScript + Phaser, built with Vite, deployed to GitHub Pages by GitHub Actions.

Status: **Foundation, app shell (English/Arabic + RTL), world engine and the first procedural art (the Kaaba, marble floor and the arcade ring)**. The outline, arcade depth and bay size are still provisional.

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
    camera/               Pinch-to-zoom camera: whole courtyard when zoomed out, follows the player when zoomed in
    entities/Player.ts    Placeholder player that walks along a path
    entities/KaabaView.ts Shows the Kaaba art (sorted against the player)
    entities/FloorView.ts Shows the courtyard floor art (plus sharp vector slab seams)
    entities/GalleryView.ts Draws the arcade ring (arches, columns, domes) with vector shapes; near sides fade out
    render/pixelRatio.ts  The game renders at the screen's real pixel density for sharpness
    art/                  Procedural micropixel art drawn by code (no image files)
      kaabaArt.ts           The Kaaba: kiswah, gold band, door curtain, roof, shadow
      floorArt.ts           The marble courtyard floor: slabs, tone, veins, edge band
      LodImage.ts           Shows art at the detail level that suits the zoom
      pixelUtils.ts         Seeded randomness, crisp-edge and grain helpers
    world/worldData.ts    World data in meters (Kaaba center = origin). Provisional values.
    world/NavGrid.ts      Walkable/blocked grid built from the world data
    world/pathfinding.ts  A* pathfinding with path smoothing
    world/gallery.ts      Arcade ring geometry: back wall, which sides face the camera, column positions, station doors
    stations/stations.ts  Station DATA: names, door placement, interior rooms and furniture
    interiors/            Station interiors: InteriorScene (room scene) and roomArt (vector room and furniture art)
    interaction/          InteractionTracker: finds what the player can use; the player taps a button to use it
    art/vectorShapes.ts   Shared helpers for sharp vector drawing
tests/                  Collision, pathfinding, gallery and station tests (vitest)
  i18n/                 Localization: language list, provider, locale files (en, ar)
  settings/             Device settings storage (separate from learning progress)
  styles/global.css     Design tokens and styles (logical properties for RTL)
```

## Map orientation

World data is measured on a north-up satellite view. `WORLD_ROTATION_DEG` in `src/game/world/worldData.ts` rotates the whole
layout on screen. At `92.5` the Kaaba's door and Black Stone face the player; set it to `0` for true north-up.

## Stations and interiors

Stations (library, Quran center, prayer education) are entered through gold-marked doors in the gallery's back wall
(the courtyard itself gets no invented buildings). Walk into the arcade, tap the Enter button, and a separate interior scene opens;
the courtyard sleeps, so you return exactly where you left. Add a station in `src/game/stations/stations.ts`: it gets a door and a room.
Shelves, lecterns and boards open a content panel (placeholder text until the educational platform step).

## Debugging

Open the site with `?debug=nav` at the end of the address to see blocked ground in red.
Use `?interior=library` (or `quran`, `prayer`) to jump straight into an interior after pressing Start.

## Rules this project follows

- No user-facing text in components or game code: use keys in `src/i18n/locales/`.
- No text drawn inside the Phaser canvas: all text is HTML so Arabic shapes and flows correctly.
- World measurements live in data files in real meters, so corrections never require redrawing code.
- Quranic text will never be generated or edited by AI; it will come from verified Tanzil files.

## Add a language

1. Add `src/i18n/locales/<code>.ts` typed as `Messages` (the compiler flags missing keys).
2. Register it in `src/i18n/config.ts` (`MESSAGES` and `LOCALES`).

## Next milestones

3. More procedural art ( Hijr Ismail, Maqam Ibrahim), characters, NPCs, day/night (Makkah time), audio.
4. Interactions and educational content, Quran reader, search.
5. Accounts and sync (Supabase free tier), then testing and release.
