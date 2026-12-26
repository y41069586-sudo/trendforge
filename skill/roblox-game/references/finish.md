# Finish list

Go through it one line at a time. Fix the first "no" before you look at the next one.

## It feels good
- When the player does the small thing, something moves, something makes a sound, and a number goes up, all at the same moment.
- Rewards pop: a quick jump to about 120 % size, then back to normal in about 0.2 seconds (TweenService, Back or Elastic easing).
- Sounds are short and slightly different each time (change PlaybackSpeed between 0.95 and 1.05). Only use sounds the user may use, for example from the Creator Store.
- The surprise gets one full second: small camera move, particles, a bigger sound.

## The start is fast
- No long intro. The player sees the first thing to do right after spawning.
- First reward within 10 seconds, first upgrade within one minute.
- One arrow or one glowing object, no text walls. Nobody should have to ask where to go.
- Each upgrade costs roughly 1.5 to 2 times the one before. Play it with a stopwatch and change the numbers in `Config` if it drags.

## The name
- It says exactly what you do: a verb and a thing. "Bake a House" is better than "Cake Street".
- Short enough to read on a phone.
- Search it on Roblox first. If a game with that name exists, choose another one.

## It does not break
- Leave and rejoin: are coins and progress still there?
- Two players at once: does each have their own spot, their own coins and their own progress?
- Tap very fast: does every tap answer, and can you get coins you should not get?
- Try the phone view in Studio's device emulator.
- Output window: no red lines during five minutes of play.
