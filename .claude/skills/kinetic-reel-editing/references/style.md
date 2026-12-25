# The style, measured

Taken frame by frame from a 40 s, 25 fps, 1080x1920 founder reel, then used for
Mellox's 20.5 s version.

## Picture

- One continuous shot: a single cut-out person on a seamless pale backdrop, no
  hard cuts. Scene changes are the person scaling and moving, a light flash, or
  the backdrop turning dark.
- Camera never rests: a drift of a few pixels and about 0.1 degrees.
- Type: a small serif italic lead-in ("I was making") over one huge tight sans
  word (150-470 px, letter spacing -0.05em). One accent colour (lime #cbf23c).
  Huge words can sit behind the person (`back` layer).
- Depth: soft shadows under cards, a contact shadow under feet.
- Real material only: the person's photos, the product's logo, real posts.
  Never another brand's post without permission.

## Motion

- Entrance 8-10 frames: from 45-60% scale with a slight overshoot and rotation.
- Exit 7-8 frames: fade while drifting. A word that is replaced by the next one
  is cut (`cutAt`), not faded, or the two ghost over each other.
- Opening: blow-out flash frames; the first frame already has the hook on it
  (it is the cover).
- Sub-frame motion blur (4 samples, 180 degree shutter) is done by the renderer.

## Sync and sound

- Every element lands on its spoken word; a whoosh starts about 0.36 s early.
- Effects: pop, tick, thud (big word), boom (beat change), swipe, suck (things
  pulled together), chime, click.
- Music about 117 bpm, grid locked to the biggest turn; it drops out just before
  the payoff and ducks under the voice, hardest at the start of each line.
- Master about -14 LUFS, peak under -0.5 dB.

## Story shape (about 20 s)

Hook with a number in the first second -> one more surprising fact -> "Now"
(a match cut) -> name and product -> the problem shown as things piling up, then
collapsing into one -> what it does, one word per beat -> one action the viewer
sees happen -> where it is from and the link.

## Mistakes already made

- Headlines overlapping cards: keep type and cards in separate bands, check it
  in the sheet.
- Lines or rings crossing text: mask them.
- A name on screen for under a second: give the intro line a pause after it.
- Speech recognition hearing "Lahore" as "the horror": fix with `say`.
- A screen edge in the middle of a button's colour change looks like a flash:
  finish state changes in under 0.1 s.
- Coloured wall light tinting dark hair or clothes after a cut-out: neutralise
  the tint there only, never the skin.
- Looking only at every 5th frame misses one-frame ghosts: read consecutive
  frames around swaps.
