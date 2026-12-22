# Ping

A pitch-black sea cave. You can only see by sonar, and something else can hear it.

**Try it:** https://oma-afox.github.io/arthur-fox-consulting/experiments/ping/

## How it works

Tap or press space to ping. Hold, or use the arrow keys, to swim. The way out shows up green and the creatures red. A creature that hears a ping swims to where it was sent from, so ping and move. Every cave is new.

## Files

Plain HTML, CSS and JavaScript. There is nothing to install or build.

- `cave.js`: makes the caves and measures swimming distances.
- `main.js`: sonar, creatures, sound and drawing. Difficulty is in `TUNE`.

## Run it

```bash
npx serve .
```

## Publishing

This repo has no website of its own. [arthur-fox-consulting](https://github.com/OMA-AFOX/arthur-fox-consulting) copies the `main` branch into `/experiments/ping/` when it is deployed, so changes here go live the next time that site is published. Keep links relative.

## Next

This is a first version. Ideas for making it better:

- Stereo sound, so you can hear which side they are on
- Creatures that behave differently
- Something to collect, so the short way out is not always the best one
