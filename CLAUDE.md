# CLAUDE.md: Upakatha (public repo)

This repo is public, and so is this file. Never write business plans, private prompts, API keys, or links
to unreleased Sarvam documentation here or anywhere else in the repo.

## What we're building

The user types **any** tech or AI topic. Sarvam writes a short new story about it, set among characters of the
Mahabharata, and it plays like an animated film: characters walk in, face each other, talk aloud, and the camera
moves with them. At any point the user can pause and ask a question.

Two layers, and they never mix:

1. **The film.** Planned, then written once by 105B, then **locked**. Every topic gets its own story, and the story
   directs the camera. Nothing the user asks changes a line of it.
2. **The pop-up.** Pausing freezes and dims the scene. One of five gurus pops up in front, facing the user, and
   answers live. Resuming closes the pop-up, and the film carries on.

"Pause the film and talk to its characters" is what makes this different. Protect it above every other feature.

### Example
Topic: *Why do AI chats forget things?*
Abhimanyu sulks in the palace garden. Krishna strolls in. Subhadra enters and admits she fell asleep while the
chakravyuha was being explained. Krishna: the message was cut off halfway, and AI has the same trouble. The user
pauses: "Can't it just have a bigger memory?" Drona pops up and answers. Resume. Balarama walks in, plough on shoulder.

## What exists, and what's new

| Path | State |
|---|---|
| `web/engine/ink.js` | Done. Hand-inked drawing kit (`Pen`): seeded, deterministic |
| `web/engine/rig.js` | Done. `draw(look, pose, { turn })` returns an SVG string. Front view and both turned views |
| `web/engine/player.js` | Done. `Actor`: snaps between poses, blinks, breathes, `speak(buffer)`, `mime(text)`. Used by both layers |
| `web/engine/moods.js` | Done. mood -> pose |
| `web/engine/hall.js`, `web/engine/places/garden.js` | Done. Two places. Riverbank and war camp needed |
| `web/engine/stage.js` | Done. `Reel`: turns beats into who is where, facing whom, at any moment. Pure |
| `web/engine/camera.js` | Done. `focus` in, framing and movement out. Pure |
| `web/engine/film.js`, `web/film.html` | Done for saved scripts: draws the reel, plays voices, pauses and resumes. Needs live scripts |
| `scripts/film.mjs` | `npm run film -- half-told` records the voices for a saved script |
| `web/casts/mahabharata/` | Ten characters and a narrator |
| `web/preview.*` | Pose sheet and guru row. Keep as a test page, and reuse the guru row in the pop-up |
| `server/sarvam.mjs` | Written, tested only against a mock: `route` (Prism), `answer` (105B), `speak` (Bulbul) |
| `server/prompt.mjs`, `server/index.mjs` | Written for the old question-only design. Need the story endpoint |
| `web/engine/script.js`, `web/popup.js`, `web/index.html` | **To build** |

Commands: `npm run dev` (port 5173), `npm test`, `npm run check` (real API calls), `npm run voices -- drona,shakuni ta`,
`npm run bundle`. Node 22.9+. No dependencies and no build step: keep it that way unless there is a strong reason.

## The script contract

105B writes one JSON object per line, so playback can start before the script is finished. A line is never changed
after it arrives.

```
{"title":"The Half-Told Secret","place":"garden","cast":["abhimanyu","krishna","subhadra","balarama"],"open":["abhimanyu"]}
{"do":"narrate","reacts":"sad","text":"In the palace garden, one boy has been sulking since breakfast."}
{"do":"enter","who":"krishna"}
{"do":"say","who":"abhimanyu","to":"krishna","mood":"sad","focus":"speaker","reacts":"curious","text":"Uncle, why do I know only half the chakravyuha?"}
{"do":"enter","who":"subhadra"}
{"do":"say","who":"subhadra","to":"abhimanyu","mood":"confused","focus":"listener","reacts":"angry","text":"Because... I fell asleep while your father was explaining it!"}
{"do":"say","who":"krishna","to":"abhimanyu","mood":"happy","focus":"both","reacts":"confused","text":"So the message was cut off halfway. An AI chat has the same trouble."}
{"do":"say","who":"abhimanyu","to":"krishna","mood":"curious","focus":"both","reacts":"happy","text":"It falls asleep?"}
{"do":"say","who":"krishna","to":"abhimanyu","mood":"explain","focus":"idea","reacts":"curious","text":"It can hold only so many words at once. When new ones come in, the oldest fall out."}
{"do":"enter","who":"balarama"}
{"do":"say","who":"balarama","to":"krishna","mood":"angry","focus":"all","reacts":"neutral","text":"Then why not just tell it everything again?"}
{"do":"say","who":"krishna","to":"balarama","mood":"sly","focus":"both","reacts":"confused","text":"That is exactly what people do, brother. They write it a short summary."}
{"do":"exit","who":"balarama"}
```

- `mood`: how the line is said. It sets the speaker's face and the voice.
- `focus`: whose face the audience should be watching. See Camera.
- `reacts`: the listener's mood while they hear it. It sets the listener's face, partway through the line. On a
  `narrate`, it is the mood of whoever is already on stage.
- `narrate`: one opening line, over the empty or opening scene. The characters get the last word, never the narrator.

Save that as `web/samples/half-told.json` (an array) and build the whole film engine against it. No API needed.

The model decides **who, where, what, mood and whose face matters**. It never writes animation, framing or code.

`script.js` repairs bad scripts instead of failing. A film must always play:
- Ids in any case. Unknown character: drop the beat. Unknown place: use the hall. Unknown mood: `explain`.
- Unknown `focus`: `both`. A second `idea`: `speaker`. No `reacts`: `neutral`. A `narrate` after the first line: drop it.
- Someone speaks while off stage: insert an `enter` first.
- No `to`: aim at the last other speaker.
- More than three on stage: the one silent longest exits.
- Over 200 characters: split at a sentence. More than 16 spoken lines: stop there.

## The film engine

**Head turns (`rig.js`).** Add `draw(look, pose, { turn })` with -1 left, 0 front, 1 right. Turned is a three-quarter
view: slide the features and beard about 18 units towards the turn, narrow the far eye, hide the far ear, shift the
crown slightly. Draw both directions. Don't mirror the finished picture, or sashes, feathers and quivers will jump
sides. The gesturing hand should be on the side of the person being addressed. Front view must stay as it is now,
because the pop-up uses it.

**Faces.** Six original poses plus `sad`, `afraid` and `angry`, so strong feelings don't share the thinking pose.

**Stage (`stage.js`).** Up to three characters, spread evenly. Speakers turn to `to`, and everyone else turns to the
speaker. Nobody faces front in the film. Walking is a slide with a bobbing step, about one second, facing the way
they walk. Poses still snap. Don't tween between them.

**Camera (`camera.js`).** The story directs it, and code films it. The model's `focus` says whose face matters, and
code turns that into framing, movement and timing. Pure function: beat in, framing out, so it can be tested.

| `focus` | On screen |
|---|---|
| `both` | The speaker and the person addressed |
| `speaker` | Close on the speaker, for strong feeling |
| `listener` | Close on the silent listener as the words land |
| `all` | The whole place, for arrivals, loneliness or everyone together |
| `idea` | A slow push in on the speaker. Once per film, on the line where the idea becomes clear |

- Opening, `narrate`, `enter` and `exit`: wide.
- Never cut in the middle of a line. Hold each framing for at least two seconds.
- Every held shot drifts very slightly, so nothing looks frozen. A short silence before the `idea` line and the last line.
- With reduced motion on, cut instead of moving, and don't drift.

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

**A story takes two calls.** `sarvam-105b` plans it, then `sarvam-105b-conversations` writes the script from the plan.
In tests, one call was fast but gave muddled ideas and the same cast every time. The plan says: how the tech really
works, what beginners get wrong, an everyday situation in the epic's world that works by the same steps, who is in it
and what they want, how each feeling changes, how the wrong idea fails, the plain sentence that makes it clear, and the
twist. Planning takes 11 to 16 seconds, so the title card must make the wait pleasant and honest.

The story prompt must ask for: someone who wants something, the idea turning up through what happens and not
through a lecture, one plain statement of the idea in the second half, humour from character, and an ending with a
turn. 12 to 15 spoken lines, each under 160 characters, two to four characters, one or two entrances.

## The cast

Add `story` notes to `cast.js` so the model gets relationships right.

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
   *Done when `half-told.json` plays from title to end and feels like a scene.*
5. **Written stories:** `/api/story`, `script.js`, and `npm run stories`, which writes scripts for ten topics to
   `tmp/stories/` as readable text. Read them and fix the prompt before touching the interface. Endings are the
   weakest part so far.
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
