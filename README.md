# Blacktide

[Play in the browser](https://blacktide-ochre-sigma.vercel.app)

Blacktide is an original multiplayer first-person shooter for desktop and touch browsers. Select a mode and map, then **Deploy** for bots or **Private Match** for a room with up to 12 players. Everyone should use the same build.

| Mode | Win condition | Equipment |
| --- | --- | --- |
| Sabotage | Plant or defuse at A or B, first to four rounds | Buy gear and defender kits before each round |
| Strike | Two teams, first to three round wins | Buy for 18 seconds or press Ready to start when everyone is ready |
| Battle Royale | Survive the shrinking zone | Set your loadout in the lobby and buy during play |
| Free For All | Reach 10 kills or lead after three minutes | Set your loadout in the lobby and buy during play |

## Sabotage

Select **Sabotage**, then **Dry Dock** (156 × 156 m) or **Alcazar** (168 × 168 m). Selecting either map also switches the lobby to Sabotage. The other modes use Port Kestrel, Sunfall and Frostline (104 × 104 m). Bot fill brings each side to six players.

Start with $1,800. Buy for up to 18 seconds, or choose **Ready** to begin when both teams are ready. You get one life per round. Teams change sides and reset their equipment and cash after round three.

- **Attack** has 105 seconds to reach a marked circle. The carrier stands still inside A or B and holds **E** for 3.2 seconds. **J** drops the device. A teammate can pick it up by walking over it. The carrier also drops it on death.
- **Defend** wins by preventing the plant or defusing the device before the 40-second countdown ends. Stand within 2.1 m and hold **E** for 10 seconds, or 5 seconds with a $400 kit. Releasing the key or moving cancels progress.
- **After planting**, eliminating the attackers leaves the countdown running. Eliminating all defenders wins the round for the attackers. The round winner earns $2,300 per player. Each player on the other team gets $1,650. A successful plant or defuse adds $300 for the player who completes it.
- **Touch controls** show a contextual Plant or Defuse button in range. Hold it until the bar fills. Tap Drop to pass the device. The north-up radar marks the sites, your squad and the planted device.

## Strike

You start with $1,200, a Walther PPQ and an Edge knife. A Carl Gustaf m/45 costs $1,150. Alternatively, an M1911 pistol and body armor use the whole starting budget. Winning earns $2,300 and other rounds pay $1,650. Eliminations add $300, $500 with the SMG or shotgun, and $1,000 with the knife. The balance caps at $12,000. Survivors keep their weapons, unspent grenades and remaining armor. Magazines refill between rounds. Defeated players keep cash and restart with the basic pistol and knife.

A blue diamond marks a teammate. Friendly fire is disabled. Eliminate the other team or have more players alive after 85 seconds. Remaining health plus armor breaks ties, with equal totals drawing the round. A nine-round limit handles repeated draws.

## Weapons and movement

The first-person models are original, lightweight interpretations of the AR-15, Carl Gustaf m/45, SKS, AK-47, Mossberg 500, Tikka T3, Walther PPQ, M1911, MP5SD, FAL and AUG A3. The SKS, Tikka T3 and AUG have dedicated scope views with separate reticles. They use the existing arcade balance and magazine capacities. Other players carry simpler versions of each model.

The reticle selects a point to aim toward. The host sweeps the space occupied by the gun to catch point-blank obstructions, then starts the projectile at the resting muzzle. The local flash and initial streak follow the animated barrel in the separate first-person camera. Aiming through a sight hides your own near tracer and flash. Impacts and other players’ rounds remain visible.

Sound effects use a single preloaded MP3 with 44 clips. After a user gesture the browser decodes the bank once. Gunfire, steps, equipment, surface hits and ambience use recorded samples. The mix applies stereo position and distance filtering. See [audio credits](AUDIO.md) for the full list of recordings and substitutions.

- Press 1 for your primary, 2 for a pistol and 3 for the knife. The mouse wheel cycles equipped slots. V inspects the current weapon. Switching cancels a reload and preserves each magazine. Drawing a firearm plays a short magazine and action check. The knife has a wrist flick. Fire or aim to interrupt the animation. Press R for a full reload.
- B opens the shop. In Strike and Sabotage, shopping ends when the round goes live. In the other modes the match continues while you shop.
- Left click slashes and right click thrusts. A thrust reaches farther and recovers more slowly. Equipping the knife increases movement speed.
- Projectiles have travel time, gravity, distance falloff and separate body and head contacts. The host tests every trajectory segment for the earliest collision. The shotgun fires eight pellets. A brief streak follows each visible round. Spent casings tumble away from the weapon. A shot can kick up dust, leave a mark or strike sparks. The crosshair expands with the circular spread of your weapon. Movement, jumping and sustained bursts open up the spread. Aim, crouch or pause between bursts to tighten it. Weapon values are fictional game balance settings.
- On mobile, tap the cash button to buy or a weapon name to switch. Drag on the right or on FIRE to aim. Tap ADS to toggle sights. Select Edge for SLASH and STAB. The outer edge of the movement stick activates sprint. You can also enable touch controls manually in Settings.

## Play and customize

Open Controls from the lobby or pause menu. Select an action, then press a keyboard key or mouse button. Using an assigned button swaps the two actions. Esc cancels the change. Settings and bindings save in this browser when storage is available. Restore defaults returns all controls to their original assignments.

- WASD moves. Shift sprints. Space jumps. Tap Ctrl or C to crouch and again to stand. Choose Hold in Controls for momentary crouch. Some browsers intercept Ctrl + W to close a tab. Tap Ctrl before moving or use C.
- Aim with the mouse. Left click or T fires. Hold E to plant or defuse, and press J to drop the device. Hold right click to use the sight. R reloads. Arrow keys turn the view without mouse capture.
- G throws a frag. Q throws a flashbang. X throws smoke.
- Tab shows scores. F toggles fullscreen. Esc opens the menu.
- On touch screens, use the stick to move and drag to aim. Tap LOW for crouch and ADS for the sight.
- Operator lets you preview standing, running, crouching and ragdoll physics. Drag to rotate.
- Settings offers dimmer flashes and reduced camera motion. Adaptive graphics adjusts resolution automatically.

### High refresh displays

In Settings, select **Competitive · 120 FPS target** under Graphics before deploying. This preset shows a live frame counter, adapts the render resolution, simplifies lighting, lowers distant detail and refreshes the HUD separately. The software renderer also skips decorative skyline models.

120 FPS requires a frame every 8.33 ms. Your display, browser, graphics hardware and power settings affect the result. A 60 Hz display can show at most 60 distinct frames per second. Movement and collisions stay on a fixed 60 Hz simulation. Camera movement interpolates between ticks on faster displays.

## Build

Install Node.js 20 or newer. From this directory run the following commands.

```sh
npm ci
node --test test.mjs
node build.mjs
```

Open `output/Blacktide.html` for the portable build or serve the contents of `dist/` from a static web server. The LAN build and its instructions are in `output/LAN/`. The included burst texture is ready to use. No C++ compiler is needed to build or play the game.

Online rooms use PeerJS signaling, WebRTC game data and a BroadcastChannel fallback for two tabs in one browser. Network restrictions may prevent peer connections. One player hosts the simulation and sends snapshots to guests. Keep the host tab active. The LAN package offers a local WebSocket relay for a trusted home network. See `lan/README.txt`.

## Modules

| Source | What to edit |
| --- | --- |
| `src/maps.js` and `src/paint.js` | Collision layouts, spawns, pickups and procedural materials |
| `src/materials.js` | WebP texture sheets, surface mapping, material detail and loading |
| `src/district.js` and `src/ground.js` | Facades, street fixtures and ground textures with baked lighting |
| `src/finish.js` | Grip contact shading, reflection map and weapon lighting presets |
| `src/handling.js` | Draw and reload animation timing, support hand, magazines and slides |
| `src/arsenal.js` and `src/shop.js` | Weapon handling, costs, magazine state and purchasing interface |
| `src/muzzle.js`, `src/flight.js` and `src/spread.js` | Projectile paths, circular dispersion, pellet patterns, cover and hit testing |
| `src/roundfx.js` and `src/casings.js` | Streaks, contact marks, dust, sparks, muzzle flash and ejected cases |
| `src/craft.js` | Curved glove panels, grip geometry and blade facets |
| `src/pacing.js` | Resolution bounds, frame timing and refresh targets |
| `src/rounds.js` and `src/sabotage.js` | Team rounds, device ownership, timers, bot goals, wins and payouts |
| `src/operations.js` and `src/objectiveHud.js` | Objective arenas, site radar and action prompts |
| `src/armory.js` and `src/optic.js` | Additional first-person models and magnified reticles |
| `src/motion.js` | Acceleration, braking, gait, crouch, view height, landing and camera motion |
| `src/body.js` and `src/operator.js` | Moving joints, knee bends, boot planting, body mesh and ragdoll solver |
| `src/scene.js` and `src/studio.js` | First-person weapon movement and the operator viewer |
| `src/ordnance.js` and `src/sim.js` | Throw trajectory, cover, sight lines, blast damage, flash strength and crouching hit volumes |
| `src/blast.js` and `src/effects.js` | Pooled blast sprites, ground dust, scorch marks, debris, sparks and smoke |
| `src/flash.js`, `src/sound.js` and `src/samples.js` | Flash recovery, afterimage, muffled audio, impact layers and footsteps |
| `src/controls.js`, `src/app.js` and `src/hud.js` | Bindings, remapping UI, storage, input and on-screen prompts |
| `src/software.js` | CPU fallback for systems without WebGL 2 |

Run `npm run previews` after editing the scenery to rebuild the five lobby thumbnails. The first-person model uses the map's sunlight direction and samples cover while moving. The renderer builds contact shadows when preparing each weapon and reuses them across frames. The software renderer uses a lower-detail version of the same models and baked pavement.

The modules use ES imports. Edit them in place and run the build again. The WebGL renderer shares textures, caps active explosion instances at six and batches fragments. In software mode, projected screen size controls character detail and the renderer clips transparent effects against the depth buffer. Adaptive mode can reduce internal resolution to keep movement smooth.

Run `npm run previews` after editing the arenas to render five map thumbnails. Run `npm run build` again to include them. The optional `npm run bench` measures a fixed CPU-rendered scene without vsync. Frame rates depend on the device, renderer and scene.

## Optional effect generation

The bundled `assets/burst.webp` contains 30 frames of an original volumetric render. The game reads the texture directly. To modify the density field and regenerate it, use a compiler with OpenMP and run from the project root after the normal build.

```sh
g++ -O3 -ffast-math -fopenmp tools/plume.cpp -o output/bake
./output/bake
node tools/encode.mjs
node build.mjs
```

## Measure rendering cost

```sh
node bench.mjs current 240
node bench.mjs burst 240
node bench.mjs stress 240
node bench.mjs competitive 240
node bench.mjs competitive-combat 240
```

The headless software benchmark uses a fixed camera path and eleven opponents. It skips 20 warm-up frames. The burst run repeats a nearby frag every 48 frames. The stress run adds smoke and three ragdolls. Competitive locks the initial render scale for a repeatable workload. The combat case adds eight simultaneous streaks and recurring muzzle and surface effects. This measures scene rendering and excludes the HUD, networking, game simulation, browser compositing and hardware graphics. It cannot predict a particular device’s frame rate.

For historical comparisons, place a copy of the previous build’s source folder in `output/v2/src` before running the v2 or v2burst benchmark. Historical versions are not required for the three commands above. The build writes dependency notices to `dist/licenses.txt`.
