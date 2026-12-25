# CLAUDE.md: Upakatha (public repo)

This repo is public, and so is this file. Never write business plans, private prompts, API keys, or links
to unreleased Sarvam documentation here or anywhere else in the repo.

## What we're building

The user types **any** tech or AI topic. Sarvam writes a short new story about it, set among characters of the
Mahabharata, and it plays like an animated film: characters walk in, face each other, talk aloud, and the camera
moves with them. At any point the user can pause and ask a question.

Two layers, and they never mix:

1. **The film.** Written once by 105B in three passes (story, screenplay, dialogue), then **locked**. Every topic gets its own story, and the story
   directs the camera. Nothing the user asks changes a line of it.
2. **The pop-up.** Pausing freezes and dims the scene. One of five gurus pops up in front, facing the user, and
   answers live. Resuming closes the pop-up, and the film carries on.

"Pause the film and talk to its characters" is what makes this different. Protect it above every other feature.

### Example
Topic: *Why do AI chats forget things?* Sarvam wrote this one, start to finish: `web/samples/three-finger-tray.json`.
Subhadra needs round laddoos packed in the blue basket. Drona counts instructions on three fingers, and every new
instruction pushes out the oldest, until the laddoos themselves are gone. Abhimanyu sees why. The user pauses: "Can't
it just have a bigger memory?" Krishna pops up and answers. Resume. Subhadra had packed them herself all along.

## What exists, and what's new

| Path | State |
|---|---|
| `web/engine/ink.js` | Done. Hand-inked drawing kit (`Pen`): seeded, deterministic |
| `web/engine/rig.js` | Done. `draw(look, pose, { turn })` returns an SVG string. Front view and both turned views |
| `web/engine/player.js` | Done. `Actor`: snaps between poses, blinks, breathes, `speak(buffer)`, `mime(text)`. Used by both layers |
| `web/engine/moods.js` | Done. mood -> pose |
| `web/engine/hall.js`, `web/engine/places/garden.js` | Done. Two places. Riverbank and war camp needed |
| `web/engine/script.js` | Done. `repair`: puts a badly written screenplay right, so that a film always plays |
| `web/engine/stage.js` | Done. `Reel`: turns beats into who is where, facing whom, at any moment. Pure |
| `web/engine/camera.js` | Done. `Camera`: follows, settles and cuts like a person would. Pure |
| `web/engine/film.js`, `web/film.html` | Done for saved scripts: draws the reel, plays voices, pauses and resumes. Needs live scripts |
| `server/story.mjs` | Done. `tell()`: any topic to a script, in three passes. Needs an endpoint |
| `scripts/stories.mjs` | `npm run stories` writes scripts for ten topics to `tmp/stories/`, to read |
| `scripts/film.mjs` | `npm run film -- three-finger-tray` records the voices for a saved script |
| `web/casts/mahabharata/` | Ten characters and a narrator |
| `web/preview.*` | Pose sheet and guru row. Keep as a test page, and reuse the guru row in the pop-up |
| `server/sarvam.mjs` | Done: `route` (Prism), `write` and `answer` (105B), `speak` (Bulbul). Waits and retries when rate limited |
| `server/prompt.mjs`, `server/index.mjs` | Written for the old question-only design. Need the story endpoint |
| `web/popup.js`, `web/index.html` | **To build** |

Commands: `npm run dev` (port 5173), `npm test`, `npm run check` (real API calls), `npm run voices -- drona,shakuni ta`,
`npm run bundle`. Node 22.9+. No dependencies and no build step: keep it that way unless there is a strong reason.

## The script contract

105B writes one JSON object per line, so playback can start before the script is finished. A line is never changed
after it arrives.

```
{"title":"The Three-Finger Tray","topic":"Why do AI chats forget things?","place":"hall","cast":["subhadra","abhimanyu","drona"],"open":["subhadra","abhimanyu"]}
{"do":"narrate","text":"In the palace hall, Subhadra wants Abhimanyu to pack those round laddoos before lunch."}
{"do":"say","step":"wish","who":"subhadra","to":"abhimanyu","mood":"happy","shot":"two","text":"Pack those round laddoos in the blue basket for the east gate."}
{"do":"react","who":"abhimanyu","to":"subhadra","mood":"happy"}
{"do":"say","step":"once","who":"abhimanyu","to":"subhadra","mood":"happy","shot":"two","text":"Right, I'll pack them in the blue basket since the sweets need a container."}
{"do":"enter","who":"drona","near":"abhimanyu","mood":"neutral"}
{"do":"say","step":"once","who":"drona","to":"abhimanyu","mood":"neutral","shot":"two","text":"Three fingers. Round laddoos, blue basket, east gate."}
{"do":"react","who":"abhimanyu","to":"drona","mood":"happy"}
{"do":"say","step":"twice","who":"subhadra","to":"drona","mood":"warning","shot":"two","reacts":"neutral","text":"Acharya, do it before lunch, Abhimanyu's friend is visiting."}
```

- `mood`: how the line is said. It sets the speaker's face and the voice.
- `shot`: `two`, `close`, `idea` or `wide`. See Camera. **Whoever speaks is always in the picture.**
- `react`: a silent moment on somebody's face, after a line that lands hard. This is the only way to show a listener alone.
- `step`: which part of the story the line belongs to: trouble, drawn, same, wonder, why, fix, change, smile.
- `narrate`: one opening line. The characters get the last word, never the narrator.
- `near` and `reacts` are worked out by `repair`: who somebody walks up to, and what shows on the listener's face.

The model decides **who, where, what, mood and whose face matters**. It never writes animation, framing or code.

`script.js` repairs bad scripts instead of failing. A film must always play:
- Nobody speaks, is spoken to or reacts before we have watched them walk in. Missing entrances are added, late ones moved up.
- Unknown character: drop the beat. Unknown place: the hall. Unknown mood: `neutral`. Unknown shot: `two`.
- `idea` is used once, on the first `why` line. A `narrate` after the first line is dropped. At most three `react`.
- More than 16 spoken lines: stop there.

## The film engine

**Head turns (`rig.js`).** Add `draw(look, pose, { turn })` with -1 left, 0 front, 1 right. Turned is a three-quarter
view: slide the features and beard about 18 units towards the turn, narrow the far eye, hide the far ear, shift the
crown slightly. Draw both directions. Don't mirror the finished picture, or sashes, feathers and quivers will jump
sides. The gesturing hand should be on the side of the person being addressed. Front view must stay as it is now,
because the pop-up uses it.

**Faces.** Six original poses plus `sad`, `afraid` and `angry`, so strong feelings don't share the thinking pose.

**Stage (`stage.js`).** Up to three characters (four fit), spread evenly. Speakers turn to `to`, and everyone else turns
to the speaker, one after the other. Nobody faces front in the film. Nobody talks while somebody is walking in or out.
People walk at the speed of their mood, slow down as they arrive, and stand beside whoever they came to see. The silence
before a line depends on its mood: anger answers at once, sadness takes a moment. Poses still snap. Don't tween between them.

**Camera (`camera.js`).** The story directs it, and it moves the way a person would hold it.

| When | On screen |
|---|---|
| Somebody comes in or leaves | Heads turn, then the camera pans to them and goes with them |
| `two` | The two people talking, leaning towards the speaker, a little closer as the talk goes on |
| `close` | A cut to the speaker alone, for strong feeling |
| `react` | A cut to a silent face |
| `idea` | A slow move in on the speaker. Once per film, on the line where the idea becomes clear |
| `wide` | Everyone on stage |

- It follows its subject on a spring, so it speeds up and settles instead of sliding from frame to frame.
- Cuts happen only between lines, and never within a second of each other.
- It is never perfectly still, and scenery further away moves less (`layers()` in each place).
- With reduced motion on, it only cuts.

**Voice follows mood.** Bulbul takes pace and loudness, so sad is slower and softer, anger louder and faster.

**Places.** Hall (done), garden, riverbank, war camp. Drawn with `Pen`, same floor line, one file each in `web/engine/places/`.

**Film (`film.js`).** States: loading, playing, paused, ended. Fetch the next two lines of audio while the current one
plays. If audio fails, `mime` the line and carry on. Title card first, with a small "a new story" label, which also
covers the wait. Lines appear as speech bubbles.

**Pause and resume.** Pause stops sound and all movement at once. The script keeps loading behind it. Resume replays
the interrupted line from its beginning, then carries on.

## The pop-up

- Pausing opens it: the ask field, the five gurus, and a Resume button that is always visible.
- The guru stands in front of the dimmed scene, front view, with his colour behind him. He speaks to the user.
- Five angles: Krishna = why, Bhishma = rules, Drona = how, Shakuni = breaks, Yudhishthira = cost.
- Prism picks who answers, choosing among gurus who are **not on stage at that moment**. The user can tap any guru,
  even mid-answer: he cuts in and answers the same question from his angle.
- Send the title and script **only up to the paused line**, so "why did she say that?" works without spoilers.
- Answers are 2 to 4 short lines, in the existing `{"mood","text"}` format. Several questions in a row are fine.
- Resume cuts off the answer at once.

## Server

| Endpoint | In | Out |
|---|---|---|
| `POST /api/story` | `topic`, `about` (optional line about the user), `language` | the script, one JSON object per line |
| `POST /api/route` | `question`, `exclude` (guru ids on stage) | `teacher` |
| `POST /api/ask` | `teacher`, `question`, `soFar`, `about`, `language` | `{mood,text}` lines |
| `POST /api/speak` | `who`, `text`, `mood`, `language` | mp3 |

`server/prompt.mjs` should export two builders, `story()` and `answer()`. Update the tests and `scripts/check.mjs` to match.

**A story takes three passes**, all in `server/story.mjs`, and Sarvam writes every word. Never hand-write or hand-fix a script:
if a film is weak, fix the instructions.
1. **Story** (`sarvam-105b`, which thinks first, 20 to 40 seconds). It starts from what somebody is known for in the epic
   and a trouble it gives them. Early on, someone says a technology has the very same trouble, and they talk it through.
   Three writers start together, and an editor call picks the clearest. This is where a film is won or lost.
2. **Screenplay** (`sarvam-105b-conversations`, about 4 seconds). Entrances, exits, what every line must do, what each
   person feels, moods, shots, and the story's own words for each line. Three attempts, the one that breaks the fewest
   rules is used, then `repair`.
3. **Dialogue** (`sarvam-105b-conversations`, about 0.4 seconds a line). One call per line. Each character says the story's
   words their own way, knowing only their part and what has been said aloud so far.

**A stranger must follow it at first hearing.** `stranger()` reads only the spoken lines and says who wants what, what they
learned and what confused them. `npm run stories` prints it. Never film a script before a person has read it and
understood it. No repeated routines, no lists to remember, and don't save the technology for the end.

The title card must make the wait pleasant and honest.

## The cast

`people` in `cast.js` tells the writer who they are to each other, how they talk, and what they call one another.

| Character | For the story prompt |
|---|---|
| Krishna | Brother of Subhadra and Balarama, uncle of Abhimanyu, Arjuna's friend and charioteer. Playful, sees further than he says |
| Subhadra | Krishna's sister, Arjuna's wife, Abhimanyu's mother. Warm, quick, won't be talked down to. **New** |
| Balarama | Elder brother of Krishna and Subhadra. Strong, blunt, quick to anger and quick to forgive. **New** |
| Arjuna | Abhimanyu's father, Drona's best student. Focused |
| Abhimanyu | Son of Arjuna and Subhadra. Eager, fearless, half-informed |
| Draupadi | Wife of the five Pandavas. Asks what everyone is avoiding |
| Yudhishthira | Eldest Pandava. Fair, careful, once lost everything at dice |
| Bhishma | Grandsire of both sides. Grave, exact |
| Drona | Weapons teacher of both sides. Strict |
| Shakuni | Duryodhana's uncle. Sly, always hunting the loophole |

New looks: **Balarama** has fair skin, blue clothes, one earring, a gold crown, and carries a plough.
**Subhadra** has a saree in red and yellow and tied-up hair with jasmine, so she can't be confused with Draupadi.

## Rules

- Stories are new and labelled as new. Never present one as an episode of the epic, and never invent a verse.
- Krishna is worshipped. He can be funny, but never the butt of the joke. No jokes about Draupadi's humiliation.
- The engine must not know about any character. Anything specific goes in the cast pack. Other casts will follow.
- No image files for characters. If a drawing looks wrong, fix `rig.js` or `looks.js`, then look at the pose sheet.
- Visitors bring their own key: `sessionStorage`, sent as `x-sarvam-key`, never logged or stored.
- Don't add fact-checking or caution to answers. This is a fun project, and 105B's answer is the answer.
- Hindi, Tamil and Kannada in their own script, with technical words in English. No romanised text to Bulbul.
- Licence: CC BY-NC 4.0 for everything (`LICENSE`). Commercial use goes through contact@bytebanyan.com. Call the project "source-available", never "open source".
- Plain words in the interface. It should feel like a film, not a chat window.
- Look at the result: screenshot new drawings and camera framings before calling them done.
- Run `npm test` before every commit.

## Verified, and not

- Verified: front-view drawing, preview page, server and stream parsing. `npm run check` passes against the real
  Sarvam API, and the voices in `cast.js` were chosen by ear in English.
- **Not verified:** the voices in Hindi, Tamil and Kannada.

## Build order

1. **Real key.** `npm run check` passes. Fix `server/sarvam.mjs` if a real response differs from the mock.
2. **Voices.** `npm run voices`, listen, update `cast.js`. Include voices for Subhadra and Balarama.
3. **Head turns and new faces**, then Subhadra and Balarama. Add turned views to the pose sheet.
4. **Film from the sample file:** stage, walking, camera, pause and resume, with real voices.
   *Done when `three-finger-tray.json` plays from title to end and feels like a scene.*
5. **Written stories:** `/api/story`, and `npm run stories`, which writes scripts for ten topics to `tmp/stories/` as
   readable text. Read them and fix the prompts before touching the interface. The writer works; the endpoint is to do.
   Topics: why AI chats forget, one-time passwords, APIs, the cloud, encryption, caching, AI making things up,
   AI agents, how search finds things, why apps need updates.
6. **`web/index.html`:** topic, language, optional line about you, then the film.
7. **The pop-up**, as specified above.
8. **Garden, riverbank, war camp.** Until then, every place falls back to the hall.
9. **Hindi, Tamil and Kannada,** chosen before the film starts.
10. **Saved films** in `web/samples/`, with script and audio, playable without a key.
11. **"That was slop" button:** saves the topic, script or answer, and language, for product feedback to Sarvam.
12. **README:** rewrite it for the film. It still describes the old design.

**Not now:** diagram board, memory between visits, switching language mid-film, letting users edit scripts.

Done means: a stranger opens the link, plays a saved film with no key, adds a key, types their own topic, watches it
play, pauses to ask something, gets an answer from a guru, and resumes where they left off.
