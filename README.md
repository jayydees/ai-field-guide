# AI Field Guide

A single HTML file that explains 100 AI terms with a short definition and a small animation for each one. You open it in a browser, search a term, and watch a few seconds of motion that shows what the term means. It works offline, so it can be sent over WhatsApp or email and opened on a phone.

**Download:** [`dist/AI-Field-Guide-v3.1.html`](dist/AI-Field-Guide-v3.1.html) (about 700 KB). Save the file and open it. Nothing needs installing and nothing is fetched from the internet.

## Preview

Captured on a 390 x 844 phone screen. Search a term, open it, and the animation plays.

<p align="center"><img src="screenshots/demo.gif" alt="Phone screen recording: searching for hallucination, then the hallucination, RAG and token term pages playing their animations" width="300"></p>

A sharper version of the same recording is in [`screenshots/demo.mp4`](screenshots/demo.mp4).

<table>
  <tr>
    <td align="center"><img src="screenshots/1-home.png" width="190"><br>Home: search, topics, one animated card per term</td>
    <td align="center"><img src="screenshots/2-search.png" width="190"><br>Search for "hallucination"</td>
    <td align="center"><img src="screenshots/3-term-hallucination.png" width="190"><br>Term page: animation, explanation, why you would care</td>
  </tr>
  <tr>
    <td align="center"><img src="screenshots/4-demo-rag.png" width="190"><br>Interactive demo: RAG with retrieval on or off</td>
    <td align="center"><img src="screenshots/5-term-token.png" width="190"><br>Token: how a word gets split</td>
    <td></td>
  </tr>
</table>

## Who it is for

Beginners and non-technical teams who keep hearing words like RAG, token, hallucination or agent and want a plain explanation. I use it in AI training sessions. The examples avoid industry, currency and country specifics so the same file works for any audience.

## What is inside

- 100 terms, from "Artificial Intelligence" to agent protocols, each with a one-line definition.
- Three levels: terms 1 to 24 are Beginner, 25 to 55 Intermediate, 56 to 100 Advanced.
- A search box that also understands aliases and plain phrases, so typing "ai lies" finds hallucination.
- Topic chips to filter the list.
- A term page for each entry with a longer explanation, related terms and comparisons.
- One animation per term, drawn as SVG and timed with GSAP. It plays once and stops on a frame that explains the idea by itself.
- Respects the "reduce motion" setting on the device.

## Repo layout

```
dist/AI-Field-Guide-v3.1.html   the finished file, ready to share
build.py                        builds the file from the sources below
data/
  ..._REWORKED.csv              the 100 terms and definitions
  fonts.css                     Roboto, latin subset, inlined as base64
  icons.json                    icon paths used by the animations
src/
  template.html                 page, styles and app logic
  viz.js                        animation primitives (flows, scenes)
  scenes/{a,b,c}.js             the animations, in three groups
  scenes/{a,b,c}.text.js        on-screen text for each group
  content.js                    acronyms, aliases, related terms, comparisons
vendor/gsap.min.js              GSAP 3.12.5
```

## Rebuilding

You need Python 3.

```
python build.py
```

This writes `dist/AI-Field-Guide-v3.1.html` (and a `dist/review.html` used for checking animations). The script inlines the CSV, fonts, GSAP, icons and scenes into one file, then fails if any external URL is left in the output other than a few allowed link targets.

The shipped file shows a small author photo. If `data/author.jpg` (or `.png`) is missing, the build shows a "JD" monogram instead. Pillow is only needed when a photo is present.

## Editing terms

Change a definition in the CSV and rebuild. Keep exactly 100 rows, because the build asserts that count. The CSV also holds an "Animation idea" column, which is the brief each animation was made from. That column stays out of the shipped page.

## Licenses

- My code and the term content: MIT, see [LICENSE](LICENSE).
- GSAP is by GreenSock and is used under its own [standard license](https://gsap.com/standard-license). It is not covered by the MIT license here.
- Roboto is under the Apache License 2.0. The icon paths come from Material Symbols, also Apache 2.0.

Made by [Jatin Dinesh](https://www.linkedin.com/in/jatindinesh).
