# The helper's sounds

These are the helper's own sounds, made for it. They are all tuned to fit together: the same
loudness, the same small room. The cube has no speaker, so the Mac plays them.

Each file is one short sound. `cues.json` says which sound plays in which scene and at what
second. `tools/mix_sounds.py` then puts them together into one track per scene, in a folder
called `tracks`, which is what the Mac helper plays.

| Scene | Sounds |
|---|---|
| You asked | `1-asked` |
| Working | `2-working-clock-loop`, a tick and a tock in step with the swing |
| It needs you | `3-needs-you-knock-once` four times, then `3-needs-you-hmm` |
| Done | `4-done-kiss` |
| The big finish | `4b-big-cheer`, `4b-big-fanfare`, `4b-big-pose-hit`, the kiss, `4b-big-deflate-meh` |
| Something went wrong | `5-went-wrong-fire-loop`, then `5b-reborn-pop` and `5b-reborn-laugh` |
| The special move | `special-drum`, `special-punch`, `special-jab`, `special-jab-light`, `special-uppercut`, the cheer |
| Its own life | the files that start with `life-` |

The clock ticks for three rounds and then works on quietly. The knock sounds twice and then
waits quietly. Both numbers are in `mac-helper/settings.json`.

Format: one channel, 44,100 samples a second, 16-bit WAV.
