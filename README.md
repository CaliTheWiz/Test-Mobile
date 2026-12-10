# Test Mobile

A soulslike action RPG prototype for phones: isometric camera, virtual joystick, MOBA-style ability buttons.
One area, one enemy type and one boss. All names and story text are placeholders.

## Play it on your phone

1. Open `https://calithewiz.github.io/Test-Mobile/` on your phone.
2. **iPhone (Safari):** Share → **Add to Home Screen**. **Android (Chrome):** menu → **Add to Home screen** or **Install app**.
3. Launch it from the home-screen icon. It opens full screen with no browser bars and works offline after the first visit.

If the link shows a 404, turn on Pages: repository **Settings → Pages → Deploy from a branch**, branch `main`, folder `/ (root)`.

Saves live in the browser on that phone. Clearing site data deletes them.

## Updating

The game's source is in `src/`. After editing it, run `npm install` once, then `npm run build` to regenerate `index.html`. Also change `VERSION` at the top of `sw.js` so phones fetch the new build.

## Controls

Left thumb moves. The gold button attacks (hold to keep swinging). Tap an ability to quick-cast, or drag it to aim and release.
Dash rolls; with the stick centred it backsteps. Jump clears the boss's shockwaves. Hold Block; tap it just before a hit to parry.
Keyboard: WASD, J attack, K block, Shift dash, Space jump, 1/2/3 abilities, Q flask, Tab lock on, F swap weapon, E interact, Esc pause.
