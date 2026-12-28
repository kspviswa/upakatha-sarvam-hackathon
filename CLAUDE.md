# CLAUDE.md: Upakatha (public repo)

This repo is public, and so is this file. Never write business plans, private prompts, API keys, or links
to unreleased Sarvam documentation here or anywhere else in the repo.

## What we're building

The user types **any** tech or AI topic. Sarvam writes a short new story about it, set among characters of the
Mahabharata, and it plays like an animated film: characters walk in, face each other, talk aloud, and the camera
moves with them. At any point the user can pause and ask a question.

Two layers, and they never mix:

1. **The film.** Written once (question, story, direction, pictures), then **locked**. Every question gets its own story, and the story
   directs the camera. Nothing the user asks changes a line of it.
2. **The pop-up.** Pausing freezes and dims the scene. One of five gurus pops up in front, facing the user, and
   answers live. Resuming closes the pop-up, and the film carries on.

"Pause the film and talk to its characters" is what makes this different. Protect it above every other feature.

## What the visitor sees

1. **Front page** (`web/index.html`): one quiet screen with the title and two ways in. Below it the form (topic, language, key), the library, and the family. The painted playhouse stands behind it with its lights down.
2. **Backstage** (`web/making.js`): the film being made. Everything shown is real work as it arrives: what the question is
   really after, the writer's plan and lines, the shots, the drawings, the recorded voices, the set, and a camera rehearsal. Every page names
   the model at work. Never fake a step.
3. **The theatre** (`web/theatre.js`): we sit in the audience. Three bells, the lights go down, the curtain opens, and the
   camera flies over the heads and through the arch until the film fills the screen. Afterwards it comes back out.
4. **Titles** (`web/titles.js`): like an evening serial. Dhoom, dhoom, DHOOM for each of the cast, then the crew.
5. **The film**, about a minute and a half, with small touches of music (`web/score.js`, all made in the browser).
   Whenever somebody explains, the camera looks up into a cloud, and hand-drawn things appear there on the words that name them.
6. **Afterwards:** watch again, or download it as an MP4. Every film a visitor makes is kept in their own browser.

## What exists, and what's new

| Path | State |
|---|---|
| `web/engine/ink.js` | Done. Hand-inked drawing kit (`Pen`): seeded, deterministic |
| `web/engine/rig.js` | Done. `draw(look, pose, { turn })` returns an SVG string. Front view and both turned views |
| `web/engine/player.js` | Done. `Actor`: snaps between poses, blinks, breathes, `speak(buffer)`, `mime(text)`. Used by both layers |
| `web/engine/moods.js` | Done. mood -> pose |
| `web/engine/hall.js`, `web/engine/places/garden.js` | Done. Palace hall and garden |
| `web/engine/script.js` | Done. `repair`: puts a badly written screenplay right, so that a film always plays |
| `web/engine/stage.js` | Done. `Reel`: turns beats into who is where, facing whom, at any moment. Pure |
| `web/engine/camera.js` | Done. `Camera`: follows, settles and cuts like a person would. Pure |
| `web/engine/film.js`, `web/film.html` | Done for saved scripts: draws the reel, plays voices, pauses and resumes. Needs live scripts |
| `web/engine/things.js` | Done. Everything that can appear in the cloud, drawn with `Pen`: containers, keys, servers, and a plain box for the rest |
| `web/engine/board.js` | Done. `sketch()` turns "who does what to what" into drawings. `Board` places and times them. Pure |
| `web/engine/sky.js` | Done. The cloud, and the storyteller's golden light |
| `web/engine/props.js` | Done. The story's own objects, on a bench between the people. Drawn so far: pot, fire, scroll, grain, chest, basket, letter, seal, key, lock, lamp. It knows no story: a new object is one entry in `PROPS` |
| `web/engine/paint.js`, `web/video.js` | Done. The same film on a canvas, then an MP4, made entirely in the browser (WebCodecs, no dependencies) |
| `web/library.js`, `web/samples/` | Done. Posters, the ready-made films, and the visitor's own (IndexedDB) |
| `web/engine/places/kitchen.js`, `camp.js`, `river.js` | Done. Kitchen, war camp, riverbank |
| `web/main.js`, `making.js`, `theatre.js`, `titles.js`, `score.js` | Done. The whole way from the front page to the end of the film. `?play=name` shows a film saved in `web/samples/` |
| `web/story.js` | Done. `tell()`: any question to a script, reporting each piece of work |
| `scripts/stories.mjs` | `npm run stories` writes a script for each of the ten topics to `tmp/stories/`. Or name your own. A topic given twice gets two takes. `--keep` redoes only the direction and the drawings |
| `scripts/film.mjs` | `npm run film -- docker pki` takes scripts from `tmp/stories/`, records the voices, listens to each line (Saaras) and has a wrong one said again by Bulbul v4 Flash, and puts the films in the library. `--in=ta` for another language |
| `scripts/demo.mjs` | `npm run demo -- "How does an LLM work?"` records the real website, with sound, from typing the question to the end of the film. Saves the recording and the film in `tmp/demo/` |
| `scripts/videos.mjs` | `npm run videos` makes the MP4s of library films in `videos/`, which is not in the repo. They are uploaded to the GitHub release `films`, and the Download links point there. Run it after `npm run film`. Phones play library films as ordinary videos, from GitHub Pages: after changing the release, run the `Videos` workflow, which copies them there. A visitor's own film is made into an MP4 in their browser |
| `web/casts/mahabharata/` | Ten characters and a narrator |
| `web/preview.*` | Pose sheet and guru row. Keep as a test page, and reuse the guru row in the pop-up |
| `web/sarvam.js` | Done: `decide` and `route` (Prism), `compose` (GLM 5.3 Flash on Sarvam Token Factory), `write` and `answer` (105B), `translate` (Mayura), `speak` (text to speech). Waits and retries when rate limited |
| `server/index.mjs` | `npm run dev`: shows `web/` on this computer, and nothing else |
| `scripts/studio.mjs` | Settings from `.env`, for the scripts only |
| `web/prompt.js` | Written for the old question-only design |
| `web/popup.js` | **To build** |

Commands: `npm run dev` (port 5173), `npm test`, `npm run check` (real API calls), `npm run voices -- drona,shakuni ta`,
`npm run bundle`. Node 22.9+. No dependencies and no build step: keep it that way unless there is a strong reason.

## The script contract

105B writes one JSON object per line, so playback can start before the script is finished. A line is never changed
after it arrives.

```
{"title":"Blue Bead Gate","place":"hall","open":["subhadra","abhimanyu"],"billing":{"subhadra":"The Mother of the Chakravyuha Archive","abhimanyu":"The Literal-Minded Scroll Apprentice","drona":"The Bead-Tying Philosopher"},"cast":["subhadra","abhimanyu","drona"],"topic":"Vector embeddings and search by meaning"}
{"mood":"angry","step":"trouble","shot":"close","do":"say","who":"subhadra","to":"abhimanyu","text":"I told you the entry scroll, not just any scroll with entry."}
{"mood":"confused","step":"try","shot":"two","do":"say","who":"abhimanyu","to":"subhadra","text":"I checked every title, Ma, and only the middle one has the word entry in it."}
{"mood":"warning","step":"try","shot":"two","do":"say","who":"subhadra","to":"abhimanyu","text":"I said the first gate, my son, not the middle one."}
{"mood":"curious","step":"try","shot":"wide","do":"say","who":"abhimanyu","to":"subhadra","text":"Then we should line the scrolls up from first page to last and just count them."}
{"mood":"sad","step":"trouble","shot":"two","do":"say","who":"subhadra","to":"abhimanyu","text":"We tried that yesterday, and you still opened the middle one because you searched for formation instead of listening."}
{"mood":"neutral","do":"enter","who":"drona","near":"subhadra"}
{"mood":"explain","step":"name","shot":"idea","do":"say","who":"drona","to":"subhadra","text":"First, match a color to what each scroll is about. Second, hold a sample color matching your words. Third, pick the scroll whose color sits closest, even if the words do not match."}
{"mood":"curious","step":"match","shot":"two","do":"say","who":"abhimanyu","to":"drona","text":"Acharya, what if I need the middle part instead of the entry scroll?"}
```

- `mood`: how the line is said. It sets the speaker's face and the voice.
- `shot`: `two`, `close`, `idea` or `wide`. See Camera. **Whoever speaks is always in the picture.**
- There are no silent reactions. Every beat moves or speaks, listeners just listen, and a feeling shows only on whoever says it.
- `step`: what the line does: trouble, try, idea, name, match, doubt, catch, smile.
- `narrate`: one opening line. The characters get the last word, never the narrator.
- `tell`: the Storyteller, Krishna, speaks to the viewer from the clouds. He need not be on stage. The cloud is for teaching only: in a film with a Storyteller, nobody else speaks up there, and nothing from the story is drawn there.
- `prop`: objects on the bench do something: `{"do":"prop","acts":[{"id":"pot","kind":"pot","act":"appear","on":"fire"}]}`. Acts: appear, disappear (`into` a chest), open, close, break, glow. `set` in the first line: what is there from the start. The model says what happens; `props.js` decides where and how, and puts mistakes right.
- `draw` and `sky`: what appears in the cloud during this line, and that the camera is up there. Worked out from what the model says.
- `near` is worked out by `repair`: who somebody walks up to.

The model decides **who, where, what, mood and whose face matters**. It never writes animation, framing or code.

`script.js` repairs bad scripts instead of failing. A film must always play:
- Nobody speaks, or is spoken to before we have watched them walk in. Missing entrances are added, late ones moved up.
- Unknown character: drop the beat. Unknown place: the hall. Unknown mood: `neutral`. Unknown shot: `two`.
- `idea` is used once, on the `name` line. A `narrate` after the first line is dropped.
- More than 19 spoken lines: stop there.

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
| `idea` | A slow move in on the speaker. Once per film, on the line where the idea becomes clear |
| `wide` | Everyone on stage |

- It follows its subject on a spring, so it speeds up and settles instead of sliding from frame to frame.
- Cuts happen only between lines, and never within a second of each other.
- It is never perfectly still, and scenery further away moves less (`layers()` in each place).
- With reduced motion on, it only cuts.

**Music.** `Band.under()` plays quietly under the whole film, makes way for every line, and ends on the finale. All in code.

**Strong feelings are rare.** At most three lines in a film, and only where Prism agrees that the words say it (`temper()`).

**Voice follows mood.** Bulbul v4 Flash takes pace and loudness, so sad is slower and softer, anger louder and faster.

**Places.** Hall, garden, kitchen, war camp, riverbank. Drawn with `Pen`, same floor line, one file each in `web/engine/places/`.

**The cloud (`board.js`).** The model picks parts from `things.js` and names them once for the whole film, then says for each
explaining line who does what to what: `["authority","signs","certificate"]`, `["image","holds","code"]`, `["server","is","crash"]`.
It never gives positions or times. The engine puts at most four things in the cloud, in the order they are named, each on the
word that names it. Only roomy things can hold others. A thing keeps its name and its place. An unknown part becomes a plain box.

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

## No server

Everything runs in the browser, which calls Sarvam directly with the visitor's key: `tell()` in `web/story.js` writes the film,
`speak()` in `web/sarvam.js` voices it. The pop-up will use `route()` and `answer()` the same way. Anything in `web/` is public, so the
name of Sarvam's latest TTS model can't be there: visitors' films use Bulbul v4 Flash, and only the scripts use the latest.

`web/prompt.js` should export two builders, `story()` and `answer()`. Update the tests and `scripts/check.mjs` to match.

**A story takes four steps**, all in `web/story.js`, and the models write every word. Never hand-write or hand-fix a script:
if a film is weak, fix the instructions, or run it again and choose.
1. **Question** (Prism, about 1 second). One of six kinds: how it works, what it is for, why it exists, how two things differ,
   what goes wrong, should I use it. The kind decides what the story must show.
2. **Story** (`glm5.3-flash`, 20 to 60 seconds, one call). First a plan: the answer, what the viewer must see, the place, what happens, who
   is in it and why them. Then every line. People act out one small trouble with things that can be drawn (`PROPS`), and only then does the
   Storyteller say what each thing stands for. It is told what each character is for. If it comes back empty it is asked again to
   think less, and after that 105B writes instead.
3. **Direction** (`sarvam-105b-conversations`, about 3 seconds). Notes on every numbered line: step, mood, shot, and a credit for each of the
   cast. Neutral unless the words themselves show a feeling. `direct()` puts the notes on the writer's lines, so nothing the writer
   wrote can get lost. Rows such as `[scroll2 goes into chest]` are read by `actsIn()`. Then `repair`.
4. **Pictures** (`sarvam-105b-conversations`, about 3 seconds). See The cloud. Three attempts at once, and the one that shows most is used.

For other languages, Mayura then translates each line.

**Never give the thinking model numbers to keep to** (words per line, lines per film): it spends all its
room counting them, and returns nothing.

**The film must teach.** After it, a stranger can say what problem the technology solves, how, and what the catch is.
The scene is one comparison, carried through, and the Storyteller names the real thing. Never put an example line in an
instruction: the model copies it into every film.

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
- Visitors bring their own key, on the form: `sessionStorage`, sent to Sarvam and nowhere else.
- The newest voice model is only ever called "Sarvam's latest TTS model". Its name goes in `SARVAM_TTS_MODEL` in `.env`, never in this repo.
- The workflow screen and the credits name the model that did each job (`web/models.js`), and only those that really did.
- Don't add fact-checking or caution to answers. This is a fun project, and 105B's answer is the answer.
- Hindi, Tamil and Telugu by Mayura, in their own script, with technical words in English letters. No romanised text to the voices.
- Licence: CC BY-NC 4.0 for everything (`LICENSE`). Commercial use goes through contact@bytebanyan.com. Call the project "source-available", never "open source".
- Plain words in the interface. It should feel like a film, not a chat window.
- Look at the result: screenshot new drawings and camera framings before calling them done.
- Run `npm test` before every commit.

## Where it will live

A static site on Cloudflare Pages: no framework, no build command, output directory `web`. Keep everything in `web/` free of
Node-only modules (a test checks this), and keep the film deterministic (`render(t)`): that is what lets a film be saved as an MP4
in the browser. Sound for it comes from an `OfflineAudioContext`.

## Verified, and not

- Verified: front-view drawing, preview page, server and stream parsing. `npm run check` passes against the real
  Sarvam API, and the voices in `cast.js` were chosen by ear in English.
- **Not verified:** the voices in Hindi, Tamil and Telugu.

## Build order

1. **Real key.** `npm run check` passes. Fix `web/sarvam.js` if a real response differs from the mock.
2. **Voices.** `npm run voices`, listen, update `cast.js`. Include voices for Subhadra and Balarama.
3. **Head turns and new faces**, then Subhadra and Balarama. Add turned views to the pose sheet.
4. **Film from the sample file:** stage, walking, camera, pause and resume, with real voices.
   *Done when a saved script plays from title to end and feels like a scene.*
5. **Written stories:** `npm run stories`, which writes scripts for ten topics to `tmp/stories/` as
   readable text. Read them and fix the prompts before touching the interface. Done.
   Topics: why AI chats forget, one-time passwords, APIs, the cloud, encryption, caching, AI making things up,
   AI agents, how search finds things, why apps need updates.
6. **`web/index.html`:** topic, language, optional line about you, then the film. Done, except the language and the line about you.
7. **The pop-up**, as specified above.
8. **Garden, riverbank, war camp,** and a kitchen. Done.
9. **Hindi, Tamil and Telugu,** chosen on the form. Done.
10. **Saved films** in `web/samples/`, with script and audio, playable without a key. Done, and downloadable as MP4.
11. **"That was slop" button:** saves the topic, script or answer, and language, for product feedback to Sarvam.
12. **README:** describes the film and every step. Done.

**Not now:** memory between visits, switching language mid-film, letting users edit scripts.

Done means: a stranger opens the link, plays a saved film with no key, adds a key, types their own topic, watches it
play, pauses to ask something, gets an answer from a guru, and resumes where they left off.
