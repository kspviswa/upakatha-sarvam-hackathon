# Upakatha

*Upakatha: a story within a story.*

Ask any tech or AI question. The family from the Mahabharata acts out the answer in an animated film of one to two minutes.
First the scene: a small trouble in a palace, and somebody who finds the way out. Then Krishna, the storyteller, looks down
from the clouds and says what each part of it stands for in the real technology. It takes about a minute to make.

Watch one now: **https://upakatha.viswakumar.com**. Ten films play without a key.

**[Watch the demo](https://kspviswa.github.io/upakatha-sarvam-hackathon/upakatha-demo.mp4)** (3 minutes, with sound): a question is typed, every model does its step, and the whole film plays. Nothing is cut or sped up. The file is in [`demo/`](demo/).

Built for the Sarvam Year-End Hackathon, in the *Learn a New Skill* track.

**Status:** ask a question and it becomes a short animated film, which you can watch and download.

## Run it

You need Node 22.9 or newer. There is nothing to install.

```bash
npm run dev              # http://localhost:5173, and type your own Sarvam key on the page
cp .env.example .env     # only for the scripts: add your Sarvam key
npm run check            # one small call to each Sarvam product
npm test
```

Ten films in the library play without a key: a mix of English, Hindi, Tamil and Telugu.

## How it uses Sarvam

| Step | Model | Job |
|---|---|---|
| 1. Understand | **Sarvam Prism** | Decides what the question is really after: how it works, what it is for, why it exists, how two things differ, what goes wrong, or whether to use it |
| 2. Story | **GLM 5.3 Flash**, on **Sarvam Token Factory** | Plans the answer, then writes every line, in one call. If it can't, **Sarvam 105B** does |
| 3. Direction | **Sarvam 105B Conversations**, then **Prism** | A mood and a shot for every line. Prism then checks every strong feeling against the words |
| 4. Cloud drawings | **Sarvam 105B Conversations** | Chooses what Krishna draws while he explains |
| 5. Translation | **Mayura** | Puts every line into Hindi, Tamil or Telugu, with technical words left in English |
| 6. Voices | **Bulbul v4 Flash** | Every character has their own voice. The library films use Sarvam's latest TTS model as well |
| 7. Check | **Saaras v4** | Library films only: listens to every recorded line, and has it said again if a word came out wrong |
| 8. Film | Your browser | Draws, films, scores, and saves an MP4 |

Every film's credits name the models that worked on it. All the calls live in [`web/sarvam.js`](web/sarvam.js), except listening, which is in [`scripts/film.mjs`](scripts/film.mjs). The steps that write a film are in [`web/story.js`](web/story.js).

## How the animation works

There are no image files. `web/engine/rig.js` draws every character from plain data, in one of nine fixed
poses, facing left, right or the viewer, with a hand-inked line. The same input always gives the same picture. Each spoken line carries a
mood, and that mood picks the pose, so the face matches the voice.

A cast is a swappable pack (`web/casts/`). The engine doesn't know who the characters are.

## Your key

Everything happens in your browser, which calls Sarvam directly. Your key goes to Sarvam and nowhere else, and is forgotten
when you close the tab. There is no server behind the site.

## Put it online

The site is the `web/` folder, as it is: plain files, no build. On Cloudflare Pages choose no framework, leave the build command
empty, and set the output directory to `web`.

## Licence

[Creative Commons BY-NC 4.0](LICENSE), for everything in this repo: code, characters, stories and audio.

The Mahabharata belongs to everyone. The characters as they are drawn here are original designs, devised with great care by
Viswa Kumar.

- **Personal and other non-commercial use:** free. Fork it, run it, change it. Just credit
  "Upakatha by Viswa Kumar / ByteBanyan" with a link to https://bytebanyan.com.
- **Commercial use:** contact contact@bytebanyan.com first.

Hackathon organisers and judges may run and copy this project to judge it.

Voices are AI-generated.

Built for Sarvam Year End 2026 Hackathon. Thank you, Sarvam AI, for the hackathon credits.
