# Upakatha

*Upakatha: a story within a story.*

Ask any tech or AI question. A guru from the Mahabharata answers it aloud, and at any moment you can
turn to another guru, who cuts in with a different angle on the same question.

| Guru | Angle |
|---|---|
| Krishna | Why it matters |
| Bhishma | The first rules |
| Drona | How it works |
| Shakuni | How it breaks |
| Yudhishthira | When not to use it |

Built for the Sarvam Year-End Hackathon, in the *Learn a New Skill* track.

**Status:** type a topic and it becomes a short animated film, which you can watch and download. Asking a guru during the film is being built.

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

| Product | Job |
|---|---|
| **Sarvam Prism** | Decides how to tell the topic: as a tale with a villain, or as a straight talk |
| **Sarvam 105B** | Writes the story, the screenplay and the dialogue, and chooses the drawings |
| **Mayura** | Puts every line into Hindi, Tamil or Telugu, with technical words left in English |
| **Text to speech** | Voices every line, with Sarvam's latest TTS model if the key has access to it, and Bulbul v4 Flash otherwise |

Every film's credits name the models that worked on it. All the calls live in [`server/sarvam.mjs`](server/sarvam.mjs).

## How the animation works

There are no image files. `web/engine/rig.js` draws every character from plain data, in one of nine fixed
poses, facing left, right or the viewer, with a hand-inked line. The same input always gives the same picture. Each spoken line carries a
mood, and that mood picks the pose, so the face matches the voice.

A cast is a swappable pack (`web/casts/`). The engine doesn't know who the characters are.

## Your key

Visitors bring their own Sarvam key. It stays in their browser tab, is sent with each request, and is never stored or logged.
The server has no key of its own.

## Licence

[Creative Commons BY-NC 4.0](LICENSE), for everything in this repo: code, characters, stories and audio.

- **Personal and other non-commercial use:** free. Fork it, run it, change it. Just credit
  "Upakatha by Viswa Kumar / ByteBanyan" with a link to https://bytebanyan.com.
- **Commercial use:** contact contact@bytebanyan.com first.

Hackathon organisers and judges may run and copy this project to judge it.

Voices are AI-generated.

Built for Sarvam Year End 2026 Hackathon. Thank you, Sarvam AI, for the hackathon credits.
