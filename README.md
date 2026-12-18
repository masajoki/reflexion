# refleXion Games

Ten reflex mini games in a flat-shaded, low-poly arcade style, built with three.js.

LIGHTS OUT · 100M START · TAKE YOUR MARKS · PENALTY SAVE · BRAKE! · RULER DROP · QUICK DRAW · SLIP!

## Play

No build step. Serve the folder and open `index.html`:

```
python3 -m http.server 8000
```

Then open http://localhost:8000/. Space, click or tap to react.

`three.min.js` is three.js r128 (MIT License, © three.js authors).
Announcer voice samples in `voice/` were generated with [Kokoro-82M](https://huggingface.co/hexgrad/Kokoro-82M) (Apache-2.0), voice `am_michael`, then crushed to 10 kHz 8-bit.

## Credits

- BALL DROP people: "Man" (https://poly.pizza/m/HMnuH5geEG) and "Animated Woman" (https://poly.pizza/m/qJ2gsTUBHL) by Quaternius, CC0 public domain, embedded in `man.js` / `woman.js`.
