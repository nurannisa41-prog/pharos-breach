# PHAROS BREACH

A storm-lighthouse arcade game for the make.fun best-arcade-game bounty.

Sweep the searchlight to reveal and burn the ghost fleet, drop crimson signal
flares to lure armored barges onto the reefs, run the keeper between the VENT,
OIL and BELL stations, and sound the foghorn to knock back boarders and
deflect mortar shells. Survive escalating waves up to the Ironclad
Dreadnought.

## Controls

- Mouse: aim the searchlight
- Hold click: focus the beam into a high-damage lance (builds lamp heat)
- Right-click or E: launch a signal flare that lures ships onto reefs
- WASD / arrows: move the keeper around the balcony stations
- Space: foghorn shockwave (knockback + shell deflection)
- P / Esc: pause, Enter / R: restart after game over

## Run

```
node serve.ts        # then open http://localhost:8080
node main.ts         # writes the submission dossier to /output
```

Static files only, no network requests, procedural Web Audio sound.
