# Hollowbell

A third-person magic-school RPG for phones, in the browser. You arrive on the last ferry to a school of bell-ringing on a tidal island. Then the great bell cracks, and a silence called the Hush starts eating sound, colour and memory. Learn spells, ring the lost bells, and find out what is under the school.

An original world, story, cast, art and score.

## Run it
`npm start`, then open http://localhost:3000. Any static host works too: there is no build step and nothing to install. On a phone, open it over HTTPS and choose **Add to Home Screen** for full-screen, offline play.

## What's in it
- **Main story in two acts**: ten chapters across six islands, with a choice at the end of each act
- **28 side stories**, plus an endless supply of notice-board contracts, a ten-bout duelling league, camps, chests, lost chimes and delves that get deeper every visit
- **People who know each other.** Friendships, grudges and an old romance move along as you help. Bonds unlock scenes and travelling companions
- **Seven spells, cast by drawing.** Tap Draw, time slows, draw the glyph in one stroke. A clean stroke hits harder. Tapping a glyph casts a weaker version
- **Gear, stats and skills.** Staves, hats, coats, gloves, boots and charms in four rarities, all visible on your character. Sell loot, buy gear and temper it. Three skill branches
- **A besom of your own**, earned in act two, then the whole archipelago is open to fly
- **Physical combat.** Foes have mass: they get thrown, hit walls, bowl each other over and splash into the sea. Crates smash, loot bounces, slopes and falls matter
- **The Hush is audible and visible.** Zones it holds lose their colour, and the soundtrack loses instruments
- **All sound is synthesised live** by a step sequencer

The currency, brass, only exists in the game. Nothing here takes real money.

## Controls
| | Phone | Keyboard |
|---|---|---|
| Move / look | left thumb / right thumb | WASD / drag |
| Strike | Strike (hold to repeat) | J or click |
| Draw a spell | Draw | Q, or 1-6 for a quick cast |
| Dodge | Dodge, in the direction of the stick (just before a hit slows time) | Space |
| Sprint | hold Dodge | hold Space |
| Besom | broom icon, then Rise and Dip | F |
| Talk, use | the button that pops up | E |
| Journal, map | book icon | Tab, M |

## Code
| File | What it holds |
|---|---|
| `js/game.js` | Input, combat, enemy behaviour, quest engine, camera, HUD, saves |
| `js/world.js` | Island, buildings, interiors, lighting presets, collision |
| `js/actors.js` | People, creatures and their animation |
| `js/story.js` | Quests, dialogue, side quests. Edit this to change the writing |
| `js/quests.js` | Act two, side stories, friendships, league |
| `js/rpg.js` | Stats, gear, shops, contracts, companions, delves, loot and crates |
| `js/items.js` | Gear, materials and skill data |
| `js/islands.js` | The six islands: shape, landmarks, scatter |
| `js/textures.js` | Surface detail, generated at load |
| `js/audio.js` | Instruments, score, sound effects |
| `js/glyphs.js` | Spell list and the glyph recogniser |
| `js/gfx.js` | Materials, sky, sea, particles, post-processing |

Saves live in the browser (`localStorage`). Rendering quality steps down by itself if the frame rate drops. When you ship a change, bump `VERSION` in `sw.js`.

Three.js r188 (MIT, bundled in `vendor/`). Fonts: Grenze Gotisch and Alegreya Sans (SIL OFL).
