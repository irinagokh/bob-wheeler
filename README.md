# Bob Wheeler, my cube helper

Bob Wheeler is a small helper on one wheel. It lives in a glass cube on my desk and shows me
what Claude is doing. It has five clear signals for work. The rest of the time it lives its own life.

Three of its five signals for work:

| Working | It needs you | Done |
|:---:|:---:|:---:|
| ![Bob swings under a ticking clock](preview/working.gif) | ![Bob comes close and knocks on the glass](preview/needs-you.gif) | ![Bob flexes its arm and kisses its bicep](preview/done.gif) |
| "I am on it" | "I have a question for you" | "Finished, come and look" |

And when there is no work, Bob lives its own life:

| Snorkelling | Being an action hero | The deep cave |
|:---:|:---:|:---:|
| ![Bob snorkelling among fish](preview/snorkel.gif) | ![Bob ties on a headband and fires a toy blaster](preview/hero.gif) | ![Bob lights up a dark cave full of eyes](preview/cave.gif) |

**[Watch every scene in the gallery, with sound](https://irinagokh.github.io/bob-wheeler/)**.
The pictures on this page move but are silent. In the gallery, tap a picture to hear it.

I'm Irina, and I teach. Bob is my own idea, and I directed the project: I designed the helper
and chose how it moves, what each movement means and how it sounds. Claude helped me with the
coding. This page explains what it does, how it works, and how you could build one.

The gallery's own files are in the `docs` folder, so it also opens on your own computer: open `docs/index.html` in a browser.

## What it shows

There are only five signals, and each one means one thing.

| You see | It means |
|---|---|
| It comes up to the glass | I heard you |
| It swings under a clock | I'm working on it |
| It knocks on the glass | I have a question for you |
| It kisses its bicep | Finished |
| Fire, and then it is reborn | Something went wrong, starting again |

Two more belong to "finished":

- **The big finish.** When something big is done, it becomes a full bodybuilder for a moment.
  This happens after five minutes of work or more, on every fourth finish, or when Claude decides.
- **The special move.** A boxing move that has to be unlocked. Claude decides when you have
  conquered something.

## Its own life

When there is nothing to report, Bob does not wait for me. It lives its own life, and
does the remarkable things you want to do but for some reason don't: snorkelling, a balloon
ride, a wish on a shooting star, being an action hero, walking on snow. There are 14 of these
scenes, and it goes through all of them before it repeats one.

Tap the glass and it changes to another scene. A tap only works while it is resting, so a tap
never hides a work signal.

Its own life is quiet unless you tap. There is also a mode where it plays one scene after
another with sound.

## One colour for each project

The same helper comes in three looks, so I can see which project it is talking about. The three
strong colours trade places everywhere: body, arms and wheel, and details.

![Bob Wheeler in its three colours: blue, pink and green](preview/three-looks.png)

| Project | Body | Arms and wheel | Details |
|---|---|---|---|
| blue | blue | pink | lime |
| pink | pink | lime | light blue |
| green | lime | blue | pink |

I tell Claude once, "this project is pink", and it is remembered. "This thread is green" does
the same for one conversation. Anything I never named stays blue, and so does its own life,
because private life is not work.

## How it works

1. **Claude Code** does something on the Mac: I send a message, it starts working, it asks me
   something, it finishes.
2. **The Mac helper** hears about it and picks one of the five signals.
3. **The cable** carries one plain word to the cube, such as `done`, and the three colours.
4. **The cube** plays that scene and says its name back, so the Mac plays the matching sound
   at the right moment.

The cube has no speaker. The sounds come from the Mac.

It was built for Claude first, but any program can send a signal. With the Mac helper running:

```
curl -d done http://127.0.0.1:47823/signal
curl -d "working pink" http://127.0.0.1:47823/signal
```

The words are `asked`, `working`, `needs-you`, `done`, `big-done`, `wrong`, `special`, `rest`
and `tap`.

## What you need

- The cube: a Waveshare / SpotPear **ESP32-S3-LCD-1.3** display with the prism. It is the same
  one Joe Bentham's Lump uses, and his page says where to get it.
- A USB-C cable that carries data, not only power.
- A Mac. The helper plays sounds with a program that only Macs have. Python 3 is already on a
  Mac, and the helper needs nothing else installed.
- [PlatformIO](https://platformio.org/), to build the cube's program.
- Claude Code, if you want it to follow Claude.

## Build one

I am a beginner, and I did every step below with Claude explaining it. I wrote down what was
tested and what was not.

**1. Build the cube's program.** In the `firmware` folder:

```
pio run
```

It should end with `SUCCESS`. The recipe in `platformio.ini` names the exact version of the
tools (espressif32 8.0.0). A newer version broke the build for me, so the version is fixed on
purpose.

**2. Write the program and the pictures to the cube.** The program goes to address `0x10000`
and the picture book `helper.bin` goes to `0x410000`. This board's USB chip can drop data when
it is written at full speed from a Mac, so I used the slower, paced writer from
[Joe's project](https://github.com/joebentham/desk-buddy) (`tools/paced_esptool.py`):

```
python paced_esptool.py --chip esp32s3 --port /dev/cu.usbmodemXXXX --no-stub --baud 921600 \
  write_flash --flash_mode dio --flash_size 16MB \
  0x10000 firmware/.pio/build/helper/firmware.bin 0x410000 helper.bin
```

It takes about six minutes. `Hash of data verified.` must appear twice, once for the program
and once for the pictures.

My cube already had Joe's Lump on it, so its memory was already divided the right way. A cube
straight from the box also needs the start-up program and the memory table written first. Joe's
`tools/flash.sh` shows how. I have not tested this on a new cube.

**Back up first.** Whatever is on your cube now will be replaced. Read it off the cube and
keep the copy before you write anything.

**3. Start the Mac helper.** Double-click `mac-helper/Start My helper.command`. A window opens
and says it is listening. Close the window to stop it. It never starts by itself.

**4. Connect Claude Code.** Copy `claude-hooks-example.json` into the project folder you want
it to watch, as `.claude/settings.json`. If that file already exists, add the hooks to it. The
helper then follows Claude Code sessions in that folder.

## What the helper on the Mac can see

You should know this before you switch it on. The settings file tells Claude Code to send a
short note to the Mac helper at eleven moments, for example when you send a message or when it
finishes. The note is written by Claude Code and includes what happened, such as the text of
the message you just typed. The helper needs that to hear "this project is pink".

The note goes to `127.0.0.1`, which means "this same computer". Nothing leaves the Mac. The
helper keeps only the colour you chose for a project or thread, in a small file beside it.

## Where everything lives

| Folder or file | What it is |
|---|---|
| `art/` | The code that draws the helper. `helper-drawing.js` draws it, `scenes.js` lists the scenes, `film.js` joins them smoothly. |
| `sounds/` | The sounds, and `cues.json`, which says what plays when. |
| `tools/` | `render.js` draws every picture, `make_book.py` packs them into the picture book, `mix_sounds.py` makes one sound track per scene. |
| `helper.bin` | The finished picture book for the cube: 22 scenes, 3,982 pictures, 24 a second. |
| `firmware/` | The cube's own program. `player.h` decides what plays next, `main.cpp` runs the screen, the tap and the cable. |
| `mac-helper/` | The program on the Mac, its settings, and the files you double-click. |
| `preview/` | The moving pictures and the three-colour drawing shown on this page. |
| `docs/` | The gallery: one page that draws every scene, live, in the blue look, with its sound. |
| `claude-hooks-example.json` | The setting that lets Claude Code tell the helper what it is doing. |

## Changing something

1. Change a scene in `art/`, or a sound in `sounds/cues.json`.
2. Make the pictures, the picture book and the sound tracks again:

```
node tools/render.js pictures
python3 tools/make_book.py pictures helper.bin
python3 tools/mix_sounds.py pictures
```

3. Test without a cube. The cube's rules can run on any computer:

```
g++ -O2 -std=c++17 firmware/test/sim.cpp -o sim -lz
python3 mac-helper/test_helper.py ./sim helper.bin 1
python3 mac-helper/test_helper.py ./sim helper.bin 2
```

`render.js` needs Node, Playwright and Google Chrome, and `make_book.py` needs the Python
packages numpy and Pillow. These tools were run on a Linux computer. `render.js` has the place
where Chrome lives written into it, and that line needs changing on a Mac.

## What is tested and what is not

- Tested on my cube: the program and pictures, every signal, the three colours, and the sounds
  through the Mac helper.
- Tested without a cube: the Mac helper against a pretend cube.
- Not tested: a cube straight from the box, any computer other than a Mac, and running the
  drawing tools on a Mac.

## Why I made it

I saw Joe Bentham's cube and wanted to make one. It showed me what was possible. Then I wanted
something that was mine, and not just AI doing it. I can't draw, so I filmed myself acting out
the movements, and made my own sounds. The helper's squat, its bicep kiss and its sounds
come from there.

The cube solved no problem. I wanted, and I could, and I did.

## Credits

This project stands on [Lump, the desk buddy by Joe Bentham](https://github.com/joebentham/desk-buddy).
The screen, motion-sensor and memory setup in the cube's program, and the line that connects
Claude Code to the Mac helper, follow his code. His code is under the MIT licence, and his
notice is in `firmware/LICENSE-joe-bentham.txt`. The character, drawings, scenes and sounds
here are my own. None of Joe's art or sounds are used.

Thank you to [Chris Simpkins](https://github.com/csimpkins22/desk-buddy), whose version of
Lump gave me the idea of a gallery. No code from his project is used here.

The cube's program uses the [LovyanGFX](https://github.com/lovyan03/LovyanGFX) screen library,
which is downloaded when you build.

Built with Claude. The ideas and the direction are mine, and Claude helped with the coding.

## Licence

Code: [MIT](LICENSE). Bob Wheeler itself (the character, its drawings, animations and sounds):
[CC BY-NC 4.0](LICENSE-ART.md). Build one, change it, share it. Just don't sell Bob.

This is the same arrangement Joe Bentham chose for Lump.
