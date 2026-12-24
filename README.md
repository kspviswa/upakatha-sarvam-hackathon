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

**Status:** the characters, animation engine and Sarvam layer are in place. The live question page is being built.

## Run it

You need Node 22.9 or newer. There is nothing to install.

```bash
cp .env.example .env     # add your Sarvam key
npm run check            # one small call to each Sarvam product
npm run dev              # http://localhost:5173
npm test
```

The preview page at `/` plays a scripted scene and needs no key.

## How it uses Sarvam

| Product | Job |
|---|---|
| **Sarvam Prism** | Reads the question and picks which angle should answer first |
| **Sarvam 105B** | Writes the answer in character, streamed one spoken line at a time |
| **Bulbul** | Voices each line in English, Hindi, Tamil or Kannada |

All three calls live in [`server/sarvam.mjs`](server/sarvam.mjs).

## How the animation works

There are no image files. `web/engine/rig.js` draws every character from plain data, in one of six fixed
poses, with a hand-inked line. The same input always gives the same picture. Each spoken line carries a
mood, and that mood picks the pose, so the face matches the voice.

A cast is a swappable pack (`web/casts/`). The engine doesn't know who the characters are.

## Your key

Visitors bring their own Sarvam key. It is sent with each request, used once, and never stored or logged.

## Prompt pack

This repo runs on the basic prompt in `server/prompt.mjs`. The hosted demo may load a separate, private
prompt pack through `PROMPT_PACK`. Everything else is the code you see here.

## Licence

[Creative Commons BY-NC 4.0](LICENSE), for everything in this repo: code, characters, stories and audio.

- **Personal and other non-commercial use:** free. Fork it, run it, change it. Just credit
  "Upakatha by Viswa Kumar / ByteBanyan" with a link to https://bytebanyan.com.
- **Commercial use:** contact contact@bytebanyan.com first.

Hackathon organisers and judges may run and copy this project to judge it.

Voices are AI-generated.
