# Working on junaidirf.github.io

Notes for Junaid, and for any AI agent he points at this repository. This file is public, like the rest of the repository, so keep private details out of it.

## What this is

Junaid Irfan's portfolio. Plain HTML, CSS and JavaScript with no framework and no build step. GitHub Pages serves the `main` branch, so **anything merged or pushed to `main` goes live**, usually within a few minutes. Work on a branch and open a pull request.

| File | What it is |
| --- | --- |
| `index.html` | The whole main site, one page |
| `upwork.html` | The version to link from Upwork. Read its rules below before editing |
| `404.html` | Shown for wrong addresses |
| `assets/site.css` | All styles, for all three pages |
| `assets/site.js` | Menu, clips, download order, animation |
| `assets/media/` | Clips, their still frames, large screenshots |
| `assets/img/` | Screenshots for "Mods and tools" |
| `assets/og.jpg`, `assets/og-upwork.jpg` | Pictures shown when a link is shared, 1200 × 630 |
| `llms.txt` | A plain summary for AI search tools |
| `tools/stamp.py`, `tools/clip.py` | The two helper scripts explained below |

## See it on your computer

Links start with `/`, so opening the file directly does not work. From this folder:

    python3 -m http.server 8000

Then open http://localhost:8000. On Windows the command may be `python` or `py` instead of `python3`.

## The one rule: stamp after changing assets

Every link to a file in `assets/` ends in `?v=` and a code made from the file's contents. Browsers keep old files for a while, so without a new code, visitors can get the new page with the old styles, which looks broken. After changing anything in `assets/`, run:

    python3 tools/stamp.py

Commit the HTML files it changes. Never write the codes by hand.

## Swap in sharper clips

The current clips came from compressed copies. The large ones are 1280 wide and the three ExecuDunk ones only 854, so they look soft on big screens. Original recordings fix that.

1. Get the original recording: 1920 × 1080 or larger, not downloaded from X, Discord or YouTube, which compress it again.
2. Install [ffmpeg](https://ffmpeg.org/download.html) if needed.
3. Run this with the name from the table. `--start` and `--length` are in seconds.

       python3 tools/clip.py recording.mp4 unchained --start 12 --length 12

4. Run `python3 tools/stamp.py`, look at the page, and commit.

| Name | Shows | Where |
| --- | --- | --- |
| `unchained` | 20v20 Breach match | First screen, and the wide clip in Unchained |
| `custom-arcade` | Custom Arcade fight | Unchained |
| `execudunk-dunk` | Dunking an enemy | ExecuDunk, and its menu backdrop |
| `execudunk-parry` | Parrying | ExecuDunk |
| `execudunk-gamble` | Slot machine | ExecuDunk |
| `die-to-possess` | Forest fight | Die to Possess, and its menu backdrop |

- Keep clips 10 to 15 seconds and under about 8 MB. Pick a start and end that loop well. Sound is removed.
- The script always writes a small `-sm` version. The ExecuDunk clips do not use one yet. To turn it on, add `data-src-sm="/assets/media/execudunk-dunk-sm.mp4"` to the `<video>` in both `index.html` and `upwork.html`, and `data-video-sm="…"` to the menu's `<li>`.
- If the clip shows something different, update its `aria-label`, the `alt` in the `<noscript>` beside it, and the caption.

Still screenshots in Unchained are `4v4v4.webp`, `arcade-versus.webp`, `brawl-10v10.webp` and `main-menu.webp`: 16:9, 1280 wide or more, WebP, about 150 KB.

## Common edits

- **Text:** edit the HTML. Menu descriptions are the `<p>` inside each `<li>` of `.menu`.
- **A new tool:** copy an `<li>` in `<ul class="tools">`. The image is written twice, once with `data-src` and once inside `<noscript>`. Change both. Do the same in `upwork.html`.
- **A new section:** add the `<section class="sec">`, then a link in both the `.menu` list and the `.dock` list, in the same order.
- **Support link:** the "Support the project" button in the Unchained section, plus one line in `llms.txt`. It goes to https://junaidirf.gumroad.com/l/kpstkb.
- **When Unchained is released:** update the "In development" line, "When can I play it?", the page description and `og:description` in the `<head>`, and `llms.txt`.
- **WhatsApp number:** stored in base64 in `data-wa` so simple scrapers miss it. This hides it from bots, not from people.
- **After any content change:** update `<lastmod>` in `sitemap.xml`, and `llms.txt` if the facts changed.

## Rules for the Upwork page

`upwork.html` is meant for Upwork clients, and Upwork restricts sharing contact details before a contract. Keep these off it, including the `<head>`:

- Email, WhatsApp, Discord, X, LinkedIn, Instagram
- The Gumroad link, and For Honor: Unchained (left off on purpose)
- Links to `/` or `llms.txt`, because both show the email

Its name link goes to `/upwork.html`, not to the main page. It does not update itself: a change to a shared project has to be made in both files.

## Design

The idea is a game's main menu. The first screen is a list over a moving backdrop, and the selected item gets a white bar. That bar comes back for section headings, buttons, hovers and the side menu. Keep it as the only accent.

- One typeface, Host Grotesk, stored in the repository. Colours and sizes are variables at the top of `site.css`.
- Clips and screenshots do the talking. Keep text to a sentence or two, plain and specific.
- Left-aligned everywhere except the Unchained intro, which is centred like its logo.
- On screens wider than 1180px the section menu sits on the left. Below that it is a strip along the top.

## How the script behaves

- **Menu:** hover, Tab, arrow keys or W/S select. Enter or click scrolls down. P pauses the backdrop.
- **Download order:** first screen, then its clip, then everything else just before it is needed. Do not add `autoplay` or a plain `src` to clips, because that breaks the order.
- **Clips:** play when visible, pause when not. Click, Enter or Space toggles.
- **Animation:** headings wipe in and cards rise once, on first view. The rules are under "Motion" in `site.css`.
- **Reduced motion:** visitors who ask for it get no animation, and clips wait for a click.
- **Slow connections:** clips wait for a click.
- **No JavaScript:** the page still works, with still images instead of clips.

## Check before merging

- [ ] Both pages at about 390, 820 and 1440 wide, with nothing scrolling sideways
- [ ] Menu clicks, arrow keys, and the side menu marking the right section
- [ ] Clips play, pause and resume, and the browser console shows no errors
- [ ] `tools/stamp.py` was run if `assets/` changed
- [ ] `upwork.html` still follows its rules

## Still open

- [ ] Junaid reads all the text for accuracy, especially the Unchained features and questions
- [ ] Every outside link clicked once, and the Gumroad page complete
- [ ] A look in Safari on an iPhone, and in Firefox. Testing so far was in Chromium
- [ ] Sharper clips, using the steps above
