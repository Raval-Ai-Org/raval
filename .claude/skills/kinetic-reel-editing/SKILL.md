---
name: kinetic-reel-editing
description: Make a vertical (9:16) motion-graphics reel in the style of the Mellox founder reel - one real cut-out person on a seamless backdrop, no hard cuts, huge word plus small serif italic, every element popping in on the spoken word, synthesised sound design, rendered frame by frame at 30 fps with motion blur. Use whenever someone asks for a founder video, intro reel, launch or product reel, Instagram Reel / Short / TikTok made from their photos, "same style as that video", "same editing", "edit it like my founder reel", kinetic typography synced to a voice, or wants to change, re-voice or re-render an existing reel project. For cloning a website animation use `reanimate` instead; for Studio's own video features use the video skills.
---

# Kinetic reel editing

A reel is a web page with one paused timeline. `window.seek(t)` draws any
moment, a headless browser screenshots it, and FFmpeg joins the frames. So
every edit is code, every frame can be checked, and a change re-renders exactly.

Read [references/style.md](references/style.md) before writing a script or a
scene: it holds the measured timing, the story shape and the mistakes already
paid for.

## The person stays real

Use only their real photos, cut out, then moved and scaled evenly. No face,
body or clothes changes, no stretching, and no generated video of them talking
or doing something they didn't do: a founder reel is believed because it is
them. Generated art is fine for objects and backgrounds (ask before anything
paid). State facts only from what they gave you or their own public profile,
and tell them when a voice is AI.

## Set up (once per machine)

The models, Python packages, fonts and GSAP live in a kit folder outside the
repo: `H:/tools/reel-kit` (override with `REEL_KIT`). It holds `models/`
(Kokoro voice, BiRefNet cut-out), `py/` (the espeak-ng library), `pyw/`
(faster-whisper), `fonts/`, `lib/gsap.min.js`. FFmpeg comes from
`H:/tools/ffmpeg/bin` (`FFMPEG_DIR`), Playwright from this repo (run the
scripts from the repo root), the headless shell from `CHROME_SHELL`. If the kit
is missing, say what needs downloading, from where and how big, and ask first.
Speech recognition uses faster-whisper `base.en`, which downloads about
145 MB into the Hugging Face cache the first time: ask then too. Also needed: Python with `numpy`, `onnxruntime`, `opencv-python`, `pillow`.

Projects and renders go on H: (C: and G: are nearly full). On this machine run
one heavy step at a time.

## Workflow

`S=.claude/skills/kinetic-reel-editing/scripts`, `P=H:/tmp/<name>-reel`.

1. **Gather** the photos, facts and the goal (length, platform, call to action).
   Watch any reference frame by frame before planning (`sheet.py` on its frames).
2. **New project:** `python $S/new_project.py $P`. It copies the template page,
   `reel.json`, fonts and GSAP.
3. **Script** in `$P/reel.json`: short spoken lines, one idea each, about 2.5
   words per second. `say` fixes pronunciations (misaki phonemes).
4. **Voice:** `python $S/voice.py $P` writes `out/voice.wav` and
   `web/a/timing.js` (every word's start and end). With the person's own
   recording: `python $S/voice.py $P --recording voice.m4a`.
5. **Cut-outs:** `python $S/cutout.py $P photo1.jpg photo2.jpg` writes
   `web/a/p1.png`... (about 90 s a photo). Look at each one at full size.
6. **Scenes** in `$P/web/index.html`, using the helpers in `web/engine.js`.
   Tie every entrance to `w(line, word)`, never a typed time, so a new voice
   keeps the sync.
7. **Look before rendering:** `node $S/render.mjs $P shots 0.4,2.1,5` or
   `every 0.2`, then `python $S/sheet.py $P/out/shots $P/out/sheet.jpg 6 270`
   and read the sheet. Fix, repeat.
8. **Sound:** `python $S/audio.py $P` (music bed, effects from the page's `fx`
   calls, voice ducked over them). Needs step 7 once for `out/sfx.json`.
9. **Render:** `node $S/render.mjs $P video` writes `out/reel.mp4` and
   `out/reel-no-voice.mp4`. Run it in the background; it takes minutes.
10. **Check the delivered file:** `python $S/check.py $P` (size, frames,
    loudness, what speech recognition hears). Then extract frames from the mp4,
    sheet them, and read consecutive frames around every word swap.

Deliver both videos, a cover frame and the timed script. Say what was not
checked (nobody has listened to the audio unless someone has). Posting is the
person's own action.

## Editing an existing reel

Change `reel.json` or the page, rerun only what depends on it: words -> voice,
audio, render; visuals -> shots, render (and audio if an `fx` time moved). The
founder reel's source is kept at `H:/tools/reel-kit/examples/founder-reel`
(not in the repo: it holds real photos); copy its scenes when someone wants
that exact look.
