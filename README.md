# Hollowbell

A third-person magic-school RPG for phones, in the browser. You arrive on the last ferry to a school of bell-ringing on a tidal island. Then the great bell cracks, and a silence called the Hush starts eating sound, colour and memory. Learn spells, ring the lost bells, and find out what is under the school.

An original world, story, cast, art and score.

## Run it
`npm start`, then open http://localhost:3000. Any static host works too: there is no build step and nothing to install. On a phone, open it over HTTPS and choose **Add to Home Screen** for full-screen, offline play.

## What's in it
- **Main story**: five chapters, 31 steps, four main bosses, two endings
- **Five side quests**, seven hidden sounds, six coats to wear
- **Seven spells, cast by drawing.** Tap Draw, time slows, draw the glyph in one stroke. A clean stroke hits harder. Tapping a glyph casts a weaker version, so nobody is locked out by drawing.
- **Spells work on the world**: light lamps, shift rockfalls, freeze a path over the sea, wake brass rods. They also combine: freeze then Heave shatters, fire then Tremolo doubles.
- **The Hush is audible and visible.** Zones it holds lose their colour, and the soundtrack loses instruments. Ring a bell and colour sweeps back while a layer of the music returns.
- **All sound is synthesised live**: instruments are generated at load and a step sequencer plays twelve themes. Fights change tempo and arrangement on the beat. Spell sounds are tuned to the chord that is playing.

## Controls
| | Phone | Keyboard |
|---|---|---|
| Move / look | left thumb / right thumb | WASD / drag |
| Strike | Strike (hold to repeat) | J or click |
| Draw a spell | Draw | Q, or 1-6 for a quick cast |
| Dodge | Dodge (just before a hit slows time) | Space |
| Talk, use | the button that pops up | E |
| Journal, map | book icon | Tab, M |

## Code
| File | What it holds |
|---|---|
| `js/game.js` | Input, combat, enemy behaviour, quest engine, camera, HUD, saves |
| `js/world.js` | Island, buildings, interiors, lighting presets, collision |
| `js/actors.js` | People, creatures and their animation |
| `js/story.js` | Quests, dialogue, side quests. Edit this to change the writing |
| `js/audio.js` | Instruments, score, sound effects |
| `js/glyphs.js` | Spell list and the glyph recogniser |
| `js/gfx.js` | Materials, sky, sea, particles, post-processing |

Saves live in the browser (`localStorage`). Rendering quality steps down by itself if the frame rate drops. When you ship a change, bump `VERSION` in `sw.js`.

Three.js r188 (MIT, bundled in `vendor/`). Fonts: Grenze Gotisch and Alegreya Sans (SIL OFL).
