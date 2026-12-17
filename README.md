# Jakarta 2099

A local third-person sandbox built with Three.js, TypeScript, Vite and Web Audio. Five districts share a 2 km × 2 km playable area. The city uses seed 2099. No account or remote game assets are required.

## Play

Use a desktop browser with WebGL 2 and hardware acceleration. Install Node.js 22.12 or newer with npm. Double-click **PLAY.bat** on Windows. The launcher installs missing dependencies and opens the game. Keep its terminal open while playing.

Alternatively run `npm install`, then `npm run dev`, and open the printed URL. The first dependency install requires network access. For a production build run `npm run build` and serve `dist/` over HTTP with `npm run preview`.

**First jump** — Click **Start Game** to begin in apartment 18A. Choose **Rooftop** or press **B** when you are ready to head outside. Press **Q** without moving the camera to launch over the opposite helipad. Tap **Q** again before reaching the edge to drop onto the roof. For a longer flight, hold the right mouse button from the starting ledge. Release as you rise, then double jump or pull to the next roof. A red coupe is parked below the starting roof's right corner. Falls are safe.

**Finding enemies** — Follow hollow red markers on the minimap to nearby patrols. Filled markers track individual enemies. Triangles point up or down for enemies above or below you. Circles mean you're near the same height. Markers at the rim show the direction of more distant patrols.

## Reading enemy attacks

Hold a direction and press **C** or **Left Alt** to dodge. Watch the attack name above each enemy. A blade hit, Chain Lightning or EMP can interrupt the wind-up.

| Enemy | How to evade |
| --- | --- |
| Duelist | Sidestep the red **SLASH** lane. Backing straight away can leave you in reach. |
| Brute | Jump over the **SLAM** or leave the orange circle before it flashes. |
| Drone | The **VOLLEY** fans out in five directions. Move across its aim and dodge through the shots. |
| Artillery sentry | Leave the violet **STRIKE** circle. It stays where you stood when the sentry took aim. |

**Home and wardrobe** - Press **M** for the city map. Drag to pan, scroll to zoom, and select **Travel Home** to visit apartment 18A. You can also press **B** on the gold lift pad on the starting rooftop. Use **WASD** to walk up to the bed, coffee maker, music player or wardrobe and press **E** to interact. Sleep until 07:00 or rest until 22:00 to change the light throughout the city. *Skyward* starts automatically on your first visit after loading the game. Press **E** at the stereo on the right to pause it or play it again on later visits. The theme loops until you leave the apartment. At the coffee maker, press **E** once to brew and again to drink. At the wardrobe, press **E** to open the costume screen. Click a suit to equip it and use **A/D** to rotate the preview. Your choice is saved in this browser. Press **B** to close the wardrobe, then **B** again to return to the rooftop. **Esc** opens the pause menu, including at home and on the map.

## Controls

| Input | Action |
| --- | --- |
| WASD, mouse, wheel | Move, orbit, zoom |
| Shift | Sprint, auto-vault low obstacles, wall run while airborne alongside a wall |
| Space | Jump or jump away from a wall. Tap again in midair for extra lift. Hold WASD to steer the second jump, or release movement keys to keep your momentum. |
| Hold Space or E on the ground | Space starts charging after 125 ms. Release sooner for a normal jump. Charge for one second to reach about 60 m. E charges immediately or enters a nearby car. |
| Hold Space at a wall | Attach and climb. Release to hang. W/S climb or descend, A/D move sideways. Hold Shift to speed up. |
| Left Ctrl | Slide during a sprint, dive in the air or descend on a wall |
| Q | Pull to the cyan marker. Finish to launch over a roof or up a wall with your speed. Tap again to cancel early. |
| Hold right mouse | Swing. Use WASD to steer, Ctrl to reel in, wheel to adjust length. Release to carry speed. |
| Left mouse, R, F | Chain three strikes, heavy attack, timed parry |
| Middle mouse, C or left Alt | Toggle target lock, dodge |
| 1, 2, 3 | Phantom Dash, EMP Pulse, Temporal Focus |
| E in the air | Meteor Strike dives down and hits nearby enemies on landing. |
| Shift while stationary or airborne | Launch or fold the wings. Tap during a swing to switch directly to gliding. Glide forward automatically, turn with A/D or the mouse, speed up with W, brake with S and dive with Ctrl. |
| X | Chain Lightning strikes the nearest visible enemy within 32 m and jumps to up to three more within 14 m each. Recharges in four seconds. |
| E near a car on the ground | Enter or leave a nearby vehicle. Parked cars appear in amber on the street-level radar. |
| W/S, A/D, Space in car | Accelerate or brake into reverse, steer, handbrake |
| G, H, Esc | Dismiss first guide, hide HUD, pause or resume |
| P | Freeze and enter or leave photo mode. WASD fly, Shift boost, Space/Ctrl rise or descend, wheel adjust field of view, H hide player. |

Settings persist in browser storage. Use **Rooftop Respawn** from pause to quickly get back above the streets.

## Performance and scope

Start at 100% resolution with bloom. On integrated GPUs try 70–80% resolution, lower graphics quality and shorter view distance. Graphics quality changes prop visibility and rain. Resolution has the largest effect on pixel cost.

The player and car use fixed 120 Hz movement and spatially indexed collision against buildings, decks and major obstacles. Small decorations are mostly cosmetic. Traffic follows lanes and can overlap at crossings. The driving model omits vehicle-to-vehicle crash physics. Water, distant aircraft, the outer skyline and rail traffic are scenery. Character animation, wet reflections and contact shadows are procedural approximations.

## Verification

With Chrome installed, run `npm test` for deterministic gameplay and interface checks, `npm run screenshots` for the views in `artifacts/`, and `npm run test:production` after building for a real pointer-lock smoke test. Set the environment variable `CHANNEL=msedge` to use an installed Edge browser. The development test page disables pointer capture with `?test`. Test controls are excluded from the production build.

## Credits

Original procedural models, city artwork, shader effects and synthesized sounds. Three.js uses the MIT License. Barlow Condensed and Chakra Petch are bundled via Fontsource under the SIL Open Font License. License texts are in [public/licenses](public/licenses/).
