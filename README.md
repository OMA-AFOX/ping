# Ping

A pitch-black sea cave. You can only see by sonar, and something else can hear it.

**Try it:** https://afox.im/experiments/ping/

## How it works

Tap or press space to ping. Hold, or use the arrow keys, to swim. The way out shows up green and the creatures red. A creature that hears a ping swims to where it was sent from, so ping and move. Every cave is new.

## Files

HTML, CSS and JavaScript. There is nothing to install or build.

- `cave.js`: makes the caves and measures swimming distances.
- `main.js`: the rules, creatures and controls. Difficulty is in `TUNE`.
- `scene.js`: the 3D sonar picture. The cave is tens of thousands of dots that the graphics card lights up as each ping reaches them.
- `models.js` and `kit.js`: the fox, the creature and the diving bell, built in code.
- `sound.js`: the effects, made on the spot. Creatures are heard from the side they are on.
- `music.js` and `tune.mp3`: the background tune, made with the program behind [Tailwind](https://github.com/OMA-AFOX/tailwind)'s soundtrack (`soundtrack/games.py` there).
- `vendor/three.js`: a cut-down build of [three.js](https://threejs.org) (MIT licence).

## Run it

```bash
npx serve .
```

## Publishing

This repo has no website of its own. [arthur-fox-consulting](https://github.com/OMA-AFOX/arthur-fox-consulting) copies the `main` branch into `/experiments/ping/` when it is deployed, so changes here go live the next time that site is published. Keep links relative.

## Next

This is a first version. Ideas for making it better:

- Creatures that behave differently
- Something to collect, so the short way out is not always the best one
