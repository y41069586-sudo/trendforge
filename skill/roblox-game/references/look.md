# Look

The goal: a screenshot of the first ten seconds looks like a game somebody cared about, built only from simple parts.

## The place
- Never leave the grey baseplate visible. Recolour it or cover it (grass, snow, sand, sugar, water), and let it end in something: hills, a fence, trees, water. Hide or recolour the spawn pad.
- Choose three colours for the map and one bright colour. The bright colour is only for things the player can use.
- Set the light: a clear time of day (`Lighting.ClockTime`), a little `Atmosphere`, slightly stronger colours with `ColorCorrectionEffect`. Soft shadows, nothing so dark that a phone screen shows only black.
- Fill the middle, not the edges. A small place with ten good things beats a huge empty field. About 100 by 100 studs is plenty for the first version.

## The things
- A player is about 5 studs tall. A door is 8, a small house 14, a tree 12 to 20.
- The star of the game (the oven, the fish, the snowball) is at least as big as the player, or stands on something that makes it look important. Small things disappear on a phone.
- Build each thing from at least three parts with different shapes and slightly different shades. One plain block looks like a placeholder.
- Balls, cylinders and wedges make it look made. Blocks alone look unfinished.
- Everything stands on something. Nothing floats, nothing sinks in, no two faces lie in the same plane (they flicker).

## The first view
- The player looks along the spawn's front side. Put the thing to use straight ahead, 15 to 30 studs away, with nothing in between.
- One glowing ring, arrow or beam shows where to go, and it disappears after the first use. One short line of text says what to do: "Feed the fish".

## Buttons and numbers
- Rounded corners (`UICorner`), one bold font (`FredokaOne` or `GothamBold`), white text with a dark outline (`UIStroke`).
- Sizes in Scale with a `UIAspectRatioConstraint` or `UISizeConstraint`, never only in Offset, so it fits a phone.
- At most three things on screen: the coins, the goal, the one big button. The lower left and lower right corners belong to the phone's joystick and jump button.
- Text must fit its box. Check it in a screenshot.

## Look at it
Take two pictures after every piece: one from the player's view right after spawning, one from above. Ask yourself: do I know what to do without reading? Is anything grey, tiny, floating or cut off? Fix that before you show it.
