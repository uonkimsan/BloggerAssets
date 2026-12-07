# wiresCAD sounds — how to replace them

Every file here is a plain **16-bit mono WAV at 22,050 Hz**. All of them were
synthesised by `tool/gen_sounds.py` from physical models — nothing sampled,
nothing downloaded — so the whole set is original work with no licence attached.
**Exception:** `motor_run_compressor.wav`, `motor_run_servo.wav` and
`motor_run_stepper.wav` are derived from CC0 / CC-BY 3.0 recordings; see
`SOUND_CREDITS.md` (the stepper loop requires credit to dklon). Per-motor loops
are chosen in `lib/services/motor_sound_controller.dart`, not
`sound_profiles.dart`. `gen_sounds.py` must not overwrite these three files.

They are placeholders in the sense that matters: **replace any file with your
own recording of the same name and the app uses it, with no code change.**

---

## Replacing a sound

1. Record or export your sound as WAV.
2. Give it the exact filename of the one you are replacing.
3. Drop it in this folder, overwriting the old one.
4. Rebuild (`flutter build windows`) — or, in an installed copy, replace the
   file in `data\flutter_assets\assets\audio\` and restart the app.

Nothing else. The filenames are the contract.

**Format:** WAV, mono, 16-bit. 22,050 Hz is what the set uses; 44,100 Hz works
too. MP3 also plays but WAV starts instantly, which matters for a click.

**Keep them short.** A mechanical sound longer than about 300 ms starts to
overlap the next operation and turns to mud. Suggested lengths are in the table.

---

## What each file is

### Contactor — the main mechanical sound

| File | Meaning | Target length |
|---|---|---|
| `contactor_on_01..04.wav` | Coil pulling in. A solid **CLACK** — the magnet winning against the spring. | 70–180 ms |
| `contactor_off_01..04.wav` | Dropping out. A lighter **TAK** — spring-driven, less energy. | 50–140 ms |
| `contactor_large_on_01..03.wav` | Same, for a big frame (≥40 A): more iron, lower, longer. | 120–250 ms |
| `contactor_large_off_01..03.wav` | Large frame release. | 80–160 ms |

Four takes is not decoration. One sample played over and over is the loudest
tell that a simulator is a simulator, and a star-delta panel operates the same
contactor dozens of times a minute. The app picks one at random per operation.

### Relay, timer relay

| File | Meaning | Target length |
|---|---|---|
| `relay_on_01..03.wav` | Control relay pulling in. A **tick**, not a clack. | 30–70 ms |
| `relay_off_01..03.wav` | Releasing. Lighter again. | 25–60 ms |

Timer relays use the relay samples. **The timing itself is silent** — only the
output contact changing makes a sound, which is what the solver reports.

### Breakers

| File | Meaning | Target length |
|---|---|---|
| `mcb_on_01..03.wav` | Handle thrown closed. | 60–120 ms |
| `mcb_off_01..03.wav` | Handle thrown open. | 50–100 ms |
| `mcb_trip_01..03.wav` | Tripping — the latch letting go. Loud on purpose, longer tail. | 200–350 ms |

### Operator devices

| File | Meaning | Target length |
|---|---|---|
| `button_on_01..03.wav` | Pushbutton pressed. Plastic, almost no ring. | 20–50 ms |
| `button_off_01..03.wav` | Released. Lighter than the press. | 15–40 ms |
| `toggle_01..03.wav` | Selector / isolator detent: a flick then a seat. | 60–120 ms |

### Not mechanical

| File | Meaning |
|---|---|
| `motor_start.wav` | Run-up. |
| `motor_run.wav` | **Looping** hum. Must loop seamlessly — exactly a whole number of cycles, or you will hear a click every pass. |
| `motor_stop.wav` | Run-down. |
| `buzzer.wav` | Panel buzzer / siren. |
| `fault.wav` | Short circuit or earth fault. |
| `wire_connect.wav` | A wire landing on a terminal. UI feedback, not a machine. |

---

## Adding a fifth variation

Adding `contactor_on_05.wav` needs one extra line, because a bundled Flutter
app cannot list an asset folder at runtime — the names have to be compiled in.

Open `lib/core/sound_profiles.dart` and add the filename to the list:

```dart
static const contactor = SoundProfile(
  id: 'contactor',
  on: [
    'contactor_on_01.wav',
    'contactor_on_02.wav',
    'contactor_on_03.wav',
    'contactor_on_04.wav',
    'contactor_on_05.wav',   // <- new
  ],
  ...
);
```

That is the only file with sound configuration in it. Volume and the pitch and
gain spread per family live there too.

---

## Which device uses which family

Resolved in `SoundProfiles.resolve()` from the device name, then its activation
rule. Nothing in the .wc library needs editing.

To override one device, add to its `component.json`:

```json
"simulation": { "soundProfile": "contactor_large" }
```

Valid ids: `contactor`, `contactor_large`, `relay`, `timer_relay`, `breaker`,
`pushbutton`, `selector`.

---

## Regenerating the whole set

```bash
python3 tool/gen_sounds.py
```

Overwrites everything in this folder except this README. Edit the physical
parameters in that script — mass, brightness, ring frequency, damping — rather
than EQ-ing the output; the models are what make the takes differ believably.

---

## Turning sound off

Settings → sound, or per project. The master volume applies on top of each
family's own level.
