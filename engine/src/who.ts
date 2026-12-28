/**
 * Who a player is. Most games are played as a person, so nothing has to be said.
 * "Man ist eine Ameise" says something else, and then nobody runs around as a
 * Roblox figure.
 */
const creatures =
  "ameisen?|ants?|bienen?|bees?|käfer|beetles?|spinnen?|spiders?|schnecken?|snails?|würmer|wurm|worms?|raupen?|caterpillars?|schmetterlinge?|butterfly|butterflies|fliegen?|libellen?|dragonfly|mücken?|mosquito(?:e?s)?|haie?|sharks?|fische?|fish|wale?|whales?|kraken?|octopus|quallen?|jellyfish|krabben?|crabs?|robben?|seals?|schildkröten?|turtles?|frösche?|frosch|frogs?|kröten?|schlangen?|snakes?|echsen?|lizards?|krokodile?|crocodiles?|dinosaurier|dinosaurs?|dinos?|drachen?|dragons?|katzen?|katers?|cats?|kittens?|hunde?|dogs?|puppy|puppies|wölfe?|wolf|wolves|füchse?|fuchs|fox(?:es)?|bären?|bears?|löwen?|lions?|tiger|tigers|affen?|monkeys?|gorillas?|elefanten?|elephants?|pferde?|horses?|einhörner|einhorn|unicorns?|kühe?|kuh|cows?|schweine?|pigs?|schafe?|sheep|ziegen?|goats?|hühner|huhn|hens?|chickens?|küken|enten?|ducks?|gänse|gans|goose|geese|pinguine?|penguins?|vögel|vogel|birds?|eulen?|owls?|adler|eagles?|tauben?|pigeons?|möwen?|seagulls?|mäuse|maus|mouse|mice|ratten?|rats?|hamster|hamsters|igel|hedgehogs?|hasen?|kaninchen|rabbits?|bunny|bunnies|eichhörnchen|squirrels?|biber|beavers?|otter|otters|waschbären?|raccoons?|maulwürfe?|maulwurf|moles?|fledermäuse|fledermaus|bats?|geister?|geist|ghosts?|monster|monsters|slimes?|schleime?|aliens?|roboter|robots?|toaster|toasters|staubsauger";
// Between the word for a player and the creature stand at most four others.
const named = new RegExp(
  `(?:\\b(?:man|jeder(?: spieler)?|jede|alle|spieler|everybody|everyone|players?|each player)\\s+(?:ist|sind|spielt|is|are|plays?)|\\b(?:ich|i)\\s+(?:bin|will|möchte|am|want to be|spiele)|\\b(?:du|ihr|you)\\s+(?:bist|seid|spielst|spielt|are|play)|\\b(?:als|as))\\s+(?:as\\s+|be\\s+)?(?:(?:ein|eine|einen|einem|einer|a|an|the|der|die|das)\\s+)?(?:[\\p{L}-]+\\s+){0,2}?(${creatures})(?![\\p{L}-])`,
  "iu",
);
/** The creature an idea makes of its players, or nothing for people. */
export function creatureOf(texts: readonly string[]): string | undefined {
  for (const text of texts) {
    const found = named.exec(text);
    if (found) return found[1]!.toLowerCase();
  }
  return undefined;
}

const little =
  /(?<![\p{L}-])(?:ameisen?|ants?|bienen?|bees?|käfer|beetles?|spinnen?|spiders?|schnecken?|snails?|raupen?|caterpillars?|fliegen?|fly|flies|mücken?|mosquito(?:e?s)?|mäuse|maus|mouse|mice|hamsters?|winzig\p{L}*|tiny|geschrumpft\p{L}*|schrumpf\p{L}*|shrunk(?:en)?|daumengroß\p{L}*|thumb-sized)(?![\p{L}-])/iu;
/**
 * Whether players are so small that ordinary things tower over them. A chair is
 * then as high as a house and still a chair: nobody puts windows into its legs.
 */
export const isLittle = (spec: {
  meta: { pitch: string; theme: string };
  systems: readonly { id: string }[];
}) => {
  const said = `${spec.meta.pitch} ${spec.meta.theme}`;
  return (
    little.test(said) &&
    (spec.systems.some((s) => s.id === "player/creature") ||
      /winzig|tiny|schrumpf|shrunk|daumengroß|thumb-sized/i.test(said))
  );
};
