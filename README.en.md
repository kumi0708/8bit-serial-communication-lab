[日本語](README.md) | **English**

# TORIKAE — To give is to receive

An owl is stuck on the morning island, and a rooster is stuck on the night island. Trade them back through a link cable in this pixel-art game. Hold for about 5 volts, release for 0. The wave your finger makes crosses the sea as 1s and 0s. Only numbers are sent, never a picture. The rules are the synchronous serial communication behind Game Boy link trades. (*Torikae* is Japanese for “swap”, and *tori* means “bird”.)

### ▶ [Play in your browser](https://kumi0708.github.io/8bit-serial-communication-lab/?lang=en)

[![Title screen: a rooster on the morning island, an owl on the night island](docs/images/hero-en.png)](https://kumi0708.github.io/8bit-serial-communication-lab/?lang=en)

| [Play](https://kumi0708.github.io/8bit-serial-communication-lab/?lang=en) | [Birds](https://kumi0708.github.io/8bit-serial-communication-lab/?lang=en#/birds) | [Lab](https://kumi0708.github.io/8bit-serial-communication-lab/?lang=en#/lab) |
|---|---|---|
| Three stages. You only press and release | A hand-cranked exchange and all 256 birds | Wiring, electrons versus voltage, and when to read |

## Eight clocks, and the birds trade places

![Pressing along with the wave, both birds transform at every bit and have swapped after eight](docs/images/trade.gif)

Every bit you send brings one back. For seven clocks in between, each island holds a half-mixed number, so birds that should not exist appear for a moment. The sky flips over as the bits arrive.

![Both islands' birds and numbers from clock 0 to clock 8](docs/images/eight-clocks.png)

Coral bits started on your side. Green bits came from the other.

## Stages

| 1 Day and night | 2 Ice and palms | 3 In the storm |
|---|---|---|
| ![Stage 1](docs/images/stage1.png) | ![Stage 2](docs/images/stage2.png) | ![Stage 3](docs/images/stage3.png) |
| Press and release with the wave | A long cable: the voltage rises late | Follow their clock through noise and lightning |

When the rooster gets home, the sun rises. When the owl gets home, the moon comes out.

![The rooster and owl are home, and birds of all kinds fly in](docs/images/finale.gif)

![Stage 1 clear screen](docs/images/clear-en.png)

If a bit is misread, a different bird arrives. Only the wrong numbers are sent again, so there is no game over, and each resend is a little slower.

![The top bit of the level is misread and a giant owl arrives](docs/images/wrong.gif)

## Controls

| Action | Keyboard | Touch |
|---|---|---|
| Raise the voltage | Hold Space / ↑ / X | Hold anywhere on the screen |
| Lower the voltage | Release | Release |
| Restart | R | — |
| Title screen | Esc | “Title” |

![Phone screens](docs/images/mobile.png)

## How it works

### 1. Two bytes joined in a ring

![Two 8-bit registers form a ring; the bit that falls off one enters the other](docs/images/fig-ring-en.svg)

Each console has an 8-bit shift register. On every clock the contents move by one, and the first bit enters the other register at the end. The two registers form a ring, so **you cannot only send or only receive**. This is full-duplex communication.

```js
export const shift = (reg, input) => (reg << 1 & 255) | input;
export const clock = (a, b, toB = a >> 7, toA = b >> 7) => [shift(a, toA), shift(b, toB)];
```

The game, the hand-cranked exchange and the wiring lab all run on these two lines. The tests check that all 256×256 pairs swap in eight clocks.

[![The hand-cranked exchange, one clock at a time](docs/images/dex-en.png)](https://kumi0708.github.io/8bit-serial-communication-lab/?lang=en#/birds)

Code: [`link.mjs`](docs/js/link.mjs) (`shift`, `clock`, `exchange`)

### 2. No picture is sent; the bird is drawn from a number

![117 split into body, color, crest, bill and eyes](docs/images/fig-genome-en.svg)

Each trade sends three bytes: kind, level and song. The receiver draws the bird from them. Eight bits give exactly 256 birds.

![All 256 birds that fit in eight bits](docs/images/all-birds.png)

- **Kind**: two bits of body, three of color, and one each for crest, bill and eyes.
- **Level**: sets the size of the bird.
- **Song**: eight beats. 1 sings, 0 stays silent.

A real trade also sends numbers such as species, level and stats. The artwork is already in the receiver's cartridge.

Code: [`genome.mjs`](docs/js/genome.mjs) (`genome`, `nameOf`, `sizeOf`), [`birds.mjs`](docs/js/birds.mjs) (`draw`)

### 3. Not all bits weigh the same

![A level 56 rooster and eight versions with one bit flipped](docs/images/one-bit.png)

The red cell is the flipped bit. In the lowest place it changes the level by 1. In the highest it changes it by 128 and you get a giant.

### 4. The clock decides when to read

![The next bit goes out as the clock falls and is read as it rises](docs/images/fig-clock-en.svg)

Send “1, 1” and the voltage simply stays high. The data wire alone cannot tell you where the first 1 ends, so one side also sends a clock on a second wire. In the game, the yellow wave is the clock and the white center line is the instant of reading.

```js
const want = out(s, n), got = s.line > READ ? 1 : 0;   // only the voltage at this instant matters
[s.a[k], s.b[k]] = clock(s.a[k], s.b[k], got);         // whatever was read goes to the other side
```

In stage 3 the other side drives the clock. The tempo sways, but data and clock sway together, so you can still read it. On the real hardware, too, an external clock does not need regular intervals.

![In the storm the tempo sways and lightning disturbs the voltage](docs/images/storm.gif)

A lightning spike does no harm unless it lands on the instant of reading.

Code: [`core.mjs`](docs/js/core.mjs) (`run`, `sample`), [`levels.mjs`](docs/js/levels.mjs) (`frames`)

### 5. On a long cable, the voltage lags

![Your finger makes a square wave; what arrives is rounded](docs/images/fig-lag-en.svg)

A cable stores charge, so its voltage cannot change at once. While you hold, the remaining gap shrinks by a fixed ratio per frame.

```js
s.volt += ((hold ? HIGH : 0) - s.volt) * (1 - Math.exp(-1 / s.l.tau));
```

Stage 2 uses a `tau` about six times that of stage 1. Pressing when the wave arrives is late; pressing slightly early gets you there.

![A rounded wave, pressed early to be ready in time](docs/images/lag.gif)

Code: [`core.mjs`](docs/js/core.mjs) (`step`)

### 6. Six pins, four wires

![Four of six pins are used, with output and input crossed](docs/images/fig-wires-en.svg)

Your output goes to their input. In the lab you can change the wiring and see what arrives.

![Crossed wires swap the birds; straight wires deliver number 255](docs/images/lab-wires.gif)

| Wiring | What arrives |
|---|---|
| Correct | The other side's bird |
| SO and SI straight | Bird 255, “Nobody”: an input that hears nothing keeps reading 1 |
| SC cut | Nothing moves |
| GND cut | No shared zero, so random birds |

Receiving 255 from an unplugged cable matches the real hardware. The random values with GND cut are a pattern chosen for this lab.

Code: [`link.mjs`](docs/js/link.mjs) (`wired`), [`lab.mjs`](docs/js/lab.mjs) (`plug`)

### 7. Electrons walk, the change runs

![During one bit the voltage change travels about 24 km, an electron about 0.1 nm](docs/images/fig-speed-en.svg)

Electrons do not fly to the other side. A change in the electromagnetic field travels along the wire. Stretch the cable in the lab, and only at tens of kilometers can you see bits moving inside it.

| 1 m | About 45 km |
|---|---|
| ![The whole wire at one voltage](docs/images/lab-near.png) | ![The wave is partway along, and the late reply becomes another bird](docs/images/lab-far.png) |

The other side answers only after the clock reaches it. If the round trip takes more than half a clock, the answer misses the instant of reading, the bits slip, and a different bird appears.

```js
export const drift = (amp, area) => amp / (8.5e28 * area * 1.602e-19);              // mean electron speed, v = I / nAq
export const late = (meters, hz = HZ) => Math.floor(2 * meters / LIGHT * hz + .5);  // how many bits late the reply is
```

Code: [`link.mjs`](docs/js/link.mjs) (`bitLength`, `drift`, `late`)

### 8. Read where the eye is open

Stack the received bits on top of each other and an eye shape opens in the middle. Engineers use this eye diagram to judge a link. The 96 birds on the right are what you get when you read at the white line.

| Inside the eye | Too early | Eye closed |
|---|---|---|
| ![All roosters](docs/images/eye-open.png) | ![Mostly other birds](docs/images/eye-edge.png) | ![A mix of birds](docs/images/eye-closed.png) |
| All 96 are roosters | Reads the previous bit: mostly penguin shapes | Noise and rounding cause scattered errors |

Reading data from a scientific instrument raises the same questions: when to read, how much noise there is, and how to notice a mistake.

Code: [`eye.mjs`](docs/js/eye.mjs) (`waveform`, `receive`), [`lab.mjs`](docs/js/lab.mjs) (`scan`)

### 9. Rules, screen and sound kept apart

![Finger, rules, link, events, then screen and sound](docs/images/fig-loop-en.svg)

`core.mjs` knows nothing about drawing or sound. Each `step()` advances one frame and lists events such as “a bit was read” or “a byte arrived”. An autopilot that only decides whether to press can finish all three stages, so the game is tested without a browser. The trade on the title screen is the same autopilot.

The sound comes from the numbers too. A 1 plays a note and a 0 rests, so the same byte always sings the same phrase.

Code: [`core.mjs`](docs/js/core.mjs) (`step`), [`bot.mjs`](docs/js/bot.mjs), [`audio.mjs`](docs/js/audio.mjs), [`test/`](test)

### 10. Pixel art drawn by code

![Islands, birds, then waves and labels; the last panel has the whole sky flipped](docs/images/layers.png)

- **Birds**: tilted ellipses, tapered strokes and triangles are layered back to front and outlined at the end. A bird is redrawn at each size, never scaled, so its pixels always match the scene.
- **Dither**: a 4×4 dot pattern blends a small palette. Skies and birds share one function.
- **Skies**: each of the six islands has a sky for before and after its bird comes home. They flip from the center in 24 strips.
- **Waves**: the coral wave moving right is the actual recording of the voltage you made.

The game loads no image or audio files. Only letter shapes are read from a font (DotGothic16).

Code: [`pix.mjs`](docs/js/pix.mjs), [`birds.mjs`](docs/js/birds.mjs), [`scene.mjs`](docs/js/scene.mjs), [`view.mjs`](docs/js/view.mjs)

## How it differs from the real thing

| | Original Game Boy | This game |
|---|---|---|
| Clock | 8,192 Hz | About 1.5–2.6 Hz (roughly 3,000–5,000 times slower) |
| One byte | About 0.98 ms | About 3–5 s |
| Data | Species, level, stats, names and more | Three bytes: kind, level, song |
| Error checking | Not part of the link; left to software | Compares with the original and resends wrong bytes |

The pinout, sending the highest bit first, reading 255 when unplugged, and the free timing of an external clock were checked against Pan Docs: [Serial Data Transfer](https://gbdev.io/pandocs/Serial_Data_Transfer_(Link_Cable).html) and [External Connectors](https://gbdev.io/pandocs/External_Connectors.html).

## Files

| Location | Role |
|---|---|
| `docs/js/link.mjs`, `eye.mjs` | The link, wiring, speeds and eye diagram |
| `docs/js/genome.mjs`, `birds.mjs` | Reading numbers and drawing birds |
| `docs/js/core.mjs`, `levels.mjs`, `bot.mjs` | Game rules, stages, autopilot |
| `docs/js/view.mjs`, `scene.mjs`, `pix.mjs`, `logo.mjs`, `audio.mjs` | Screen, scenery, pixel tools, logo, sound |
| `docs/js/game.mjs`, `app.mjs`, `i18n.mjs` | Flow, page switching, Japanese and English |
| `docs/js/dex.mjs`, `dexdata.mjs`, `lab.mjs` | Birds page and lab |
| `tools/` | Exports diagrams, images and GIFs |

## Run it locally

```bash
python3 -m http.server 8000 --directory docs
```

Open <http://localhost:8000>. There is no build step and no dependency.

```bash
npm test
```

`node tools/diagrams.mjs` exports the diagrams and `node tools/capture.mjs` the screenshots (they need `playwright-core` and Chrome; GIFs also need Pillow).

---

The subject is the original Game Boy link cable and the Pokémon trades made with it. All birds, islands, art and sound are original. This project is not affiliated with Nintendo or The Pokémon Company.
