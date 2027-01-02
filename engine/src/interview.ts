/**
 * Asks back before anything is built. The questions follow from the idea: what
 * it already says is not asked again. Every suggested answer is a sentence the
 * planner understands, so each one changes the game, and own words are always
 * possible.
 *
 * This file imports nothing. The website shows the same questions.
 */
export type Language = "de" | "en";
export type Option = {
  id: string;
  label: string;
  /** How many of the compared hits do the same. */
  hits?: number;
  /** Added to the idea. Empty keeps what the plan would do anyway. */
  say: string;
};
export type Question = {
  id: string;
  ask: string;
  why: string;
  options: Option[];
  /** Several answers fit together. */
  many?: boolean;
  /** Own words are a name or a wish of their own. */
  own: string;
};
/** Option ids, or own words. */
export type Answers = Record<string, { picks?: string[]; own?: string }>;

/** What looking at real games found out. */
export type Context = {
  /** Parts the named game has, by the ids in study.ts. */
  traits?: string[];
  /** How many of the compared games offer an activity. */
  popular?: Record<string, number>;
  /** What players of the named game do. */
  acts?: string[];
  games?: number;
};

type Pair = readonly [de: string, en: string];
type Choice = readonly [id: string, label: Pair, say: Pair];
type Rule = {
  id: string;
  ask: Pair;
  why: Pair;
  own: Pair;
  many?: boolean;
  /** Undefined leaves the question out. */
  when: (idea: Idea, seen: Context) => readonly Choice[] | undefined;
};

export const languageOf = (text: string): Language =>
  /[äöüß]|\b(?:und|oder|der|die|das|den|dem|ein|eine|einen|einem|mit|ohne|im|auf|wie|soll|ich|wo|man|spiel|spieler|baue?|mach|bitte)\b/i.test(
    text,
  )
    ? "de"
    : "en";

const strikes =
  "(?:kämpf|bekämpf|besieg|erleg|vernicht|schlag|fight|battl|defeat|slay|beat|kill|punch|smash|bash)\\w*";
const enemies =
  "(?:gegner|feind(?:e|en)?\\b|monster\\w*|enem(?:y|ies)|creatures?|kreaturen|beasts?|foes?\\b|mobs?\\b|boss(?:e|es|en)?\\b|zombies?|untote|undead|skelet\\w+|schleim\\w*|slimes?|blobs?|robot\\w*|bots?\\b|drohnen?|drones?|aliens?|außerirdisch\\w*|golems?|trolls?|ogers?|ogres?|riesen\\b|giants\\b|spinnen?|spiders?|insekten|geister\\w*|gespenst\\w*|ghosts?|pilz(?:e|en|monster)|mushrooms?|dämonen?|demons?|teufel\\w*|imps?\\b|drachen?|dragons?|schnee(?:mann|männer\\w*)|snowm[ae]n|yetis?|big ?foots?|schneemonster|pirat\\w*|pirates?|goblins?|kobold\\w*|orks?|orcs?|räuber|bandit\\w*|mumien?|mumm(?:y|ies)|ritter\\w*|knights?|soldaten|soldiers?|lebkuchen\\w*|gingerbread\\w*|cookies?)";
/** Fighting against somebody the game brings, not against other players. */
export const fightsFoes = new RegExp(
  `\\b${strikes}[^.!?]{0,50}?\\b${enemies}|\\b${enemies}[^.!?]{0,24}?\\b(?:kämpf|bekämpf|besieg|erleg|vernicht)\\w*|\\b${enemies} to (?:fight|defeat|slay|beat)|\\b(?:hunt|jag[et])\\w* (?:\\p{L}+ )?${enemies}|\\bboss ?(?:fights?|battles?|kampf|kämpfe)|\\bdungeons?\\b|\\bverlies|hack (?:and|n|&) slash`,
  "u",
);

/** Somebody of the game comes after the player, who has to get away. */
export const chasesPlayers =
  /verfolg\w*|\bgejagt|\bjagt (?:dich|euch|uns|sie|alle|die spieler|spieler)|\bjag(?:t|en)\b[^.!?]{0,20}\b(?:hinterher|die spieler)|\b(?:dich|euch|uns) (?:\p{L}+ ){1,3}jag(?:t|en)\b|\b(?:lauf\w*|renn\w*) vor [^.!?]{1,30}\bweg\b|\bweglaufen\b|\bescape (?:from )?(?:your|the|an?|my) (?:\p{L}+ ){0,2}(?:dad(?:dy)?|mom|grand\p{L}+|granny|teacher|neighbou?r|principal|nanny|clown|killer|monster|zombies?|dragon|robot|golem|ghost|giant|yeti)\b|\bfliehe?n?\b|\bflücht\w*|\bentkomm\w*|\bentwisch\w*|\bchas(?:e|es|ed|ing)\b(?! (?:(?:your|their|his|her|my|our|the|an?|new|more) )*(?:dreams?|goals?|high ?scores?|records?|points|coins|fame|money|cash|success|wins|trophies|waves?|sunsets?)\b)|\bhunts? (?:you|them|players?|us|everyone|the players?)\b|\bhunted\b|\bhunting (?:you|them|players?)\b|\brun(?:s|ning)? away from|\bflee(?:s|ing)?\b|\bget away from|\bescap(?:e|es|ing) from\b|\blabyrinth\w*|\bmazes?\b|\bcatches? (?:you|them|players)\b/u;

const acts = {
  launch:
    /\b(?:throw|toss|hurl|yeet|kick|launch|shoot|fire|cast|drop)|\bw[ei]rf|\bwurf|\bschmei|\btritt|schleuder|katapult|\babschie|\bangel|fallen ?lassen|\blass\w* .*fallen/,
  stride:
    /(?:every|each|per|jede[rmn]?|pro) (?:single )?(?:step|schritt)|\+\s?1 (?:speed|tempo)|speed (?:simulator|escape)/,
  build: /tycoon|fabrik|factory/,
  gather:
    /sammel|sammle|abbau|verkauf|collect|gather|\bmine\b|mining|\bsell\b|ernte|harvest/,
  climb: /hindernis|parcours|parkour|jump and run|\bobby\b|klettern|climb/,
  drive:
    /rennen\b|rennspiel|rennstrecke|\brac(?:e|ing)\b|race ?track|kart|\bautos?\b|\bcars?\b/,
  fly: /flugzeug|flughafen|flugsimulator|\bfly\b|\bplanes?\b|airport|flight/,
  fight:
    /\barena|teamkampf|team battle|erober|capture|\bpvp\b|\bkampf|kämpf|\bbattle|\bfight|deathmatch|\bduel/,
  battle: fightsFoes,
  chase: chasesPlayers,
  survive: /überleb|survival|\bsurviv|durchhalten|\bshelter|zuflucht/,
  explore:
    /\bexplor|erkund|entdeck|schatzsuche|treasure hunt|\bsecrets\b|geheimnisse/,
  story: /\bstory\b|geschichte|kapitel|chapter|\bcutscene/,
};
type Act = keyof typeof acts;
const places =
  /weltraum|weltall|\bspace\b|\bmond\b|\bmoon\b|planet|galax|candy|süßigkeit|zucker|lava|vulkan|volcan|magi|zauber|pilz|mushroom|schnee|snow|winter|arktis|\bice\b|frozen|wüste|desert|canyon|western|ägypt|egypt|insel|island|strand|beach|pirat|karibik|ozean|ocean|\bmeer\b|dschungel|jungle|stadt|\bcity\b|neon|cyberpunk|farm|bauernhof|krankenhaus|hospital|schule|school|gefängnis|prison|burg\b|castle|haus\b|house|villa|mansion|hotel|labor|\blab\b|bunker|werkstatt|bibliothek|library|museum|wald\b|forest|u-?boot|submarine|raumschiff|spaceship/;
const moods =
  /horror|grusel|creepy|scary|haunted|spuk|lustig|funny|silly|bunt|colou?rful|cute|niedlich|cartoon|futurist|cyber|neon|sci-?fi|mittelalter|medieval|ritter|knight|wikinger|viking|gemütlich|cozy|cosy|entspann|relax|ruhig|calm|action|düster|\bdark\b|unheimlich/;

export type Idea = {
  text: string;
  acts: Act[];
  /** The game the idea names as an example, if it does. */
  like: boolean;
  fear: boolean;
};
export function readIdea(prompt: string): Idea {
  const text = prompt.normalize("NFKC").toLowerCase();
  return {
    text,
    acts: (Object.keys(acts) as Act[]).filter(
      (a) =>
        acts[a].test(text) &&
        // Against monsters is not against each other, unless both are said.
        !(
          a === "fight" &&
          fightsFoes.test(text) &&
          !/team|pvp|duel/.test(text)
        ),
    ),
    like: /\bre-?(?:create|build|make)\b|\bclone\b|\bcopy\b|kopier|nachbauen|\bso (?:etwas|was) wie\b|\b(?:game|something|spiel) (?:like|wie)\b/.test(
      text,
    ),
    fear:
      /horror|grusel|creepy|scary|haunted|spuk|unheimlich/.test(text) &&
      !/(?:ohne|kein|no|without|not)\s+(?:horror|grusel|scary|creepy)/.test(
        text,
      ),
  };
}

const c = (
  id: string,
  de: string,
  en: string,
  sayDe = "",
  sayEn = "",
): Choice => [id, [de, en], [sayDe, sayEn]];
const doings: Partial<Record<Act, Choice>> = {
  gather: c(
    "gather",
    "Dinge sammeln und verkaufen",
    "Collect things and sell them",
    "Spieler sammeln und verkaufen Dinge auf einem Feld.",
    "Players collect and sell things on a field.",
  ),
  build: c(
    "build",
    "Etwas Eigenes aufbauen (Tycoon)",
    "Build up something of their own (tycoon)",
    "Dazu ein Tycoon, in dem jeder seine Werkstatt baut.",
    "Also a tycoon where each player builds a workshop.",
  ),
  climb: c(
    "climb",
    "Über Hindernisse springen (Obby)",
    "Jump across obstacles (obby)",
    "Dazu ein Obby mit Checkpoints.",
    "Also an obby with checkpoints.",
  ),
  stride: c(
    "stride",
    "Mit jedem Schritt schneller werden",
    "Get faster with every step",
    "Jeder Schritt macht schneller, durch Etappen mit immer größeren Lücken.",
    "Every step makes players faster, through stages with wider and wider gaps.",
  ),
  drive: c(
    "drive",
    "Rennen fahren",
    "Race cars",
    "Dazu eine Rennstrecke mit 3 Runden.",
    "Also a race track with 3 laps.",
  ),
  fly: c(
    "fly",
    "Fliegen",
    "Fly planes",
    "Dazu ein Flughafen mit Flugzeug.",
    "Also an airport with a plane.",
  ),
  launch: c(
    "launch",
    "Etwas ganz weit werfen und Wesen finden",
    "Throw something far and find creatures",
    "Man wirft einen Ball hoch in den Himmel und findet dabei Tiere.",
    "Players throw a ball high into the sky and find animals.",
  ),
  fight: c(
    "fight",
    "Im Team gegen andere kämpfen",
    "Fight other teams",
    "In einer Arena kämpfen zwei Teams um Ringe.",
    "Two teams fight for rings in an arena.",
  ),
  explore: c(
    "explore",
    "Geheimnisse und versteckte Orte entdecken",
    "Discover secrets and hidden places",
    "Spieler erkunden seltsame Orte und finden versteckte Geheimnisse.",
    "Players explore strange places and find hidden secrets.",
  ),
  battle: c(
    "battle",
    "Gegen Monster und einen Boss kämpfen",
    "Fight monsters and a boss",
    "Spieler besiegen Monster und am Ende einen riesigen Boss.",
    "Players defeat monsters and a giant boss at the end.",
  ),
  chase: c(
    "chase",
    "Dinge aus einem Labyrinth holen, während ein Jäger umgeht",
    "Fetch things out of a maze while a hunter is about",
    "Ein Monster verfolgt die Spieler in einem Labyrinth, aus dem sie Münzen holen.",
    "A monster chases the players in a maze from which they fetch coins.",
  ),
  survive: c(
    "survive",
    "Gemeinsam einen Sturm überleben",
    "Survive a storm together",
    "Alle müssen gemeinsam drei Minuten Sturm überleben.",
    "Everyone has to survive three minutes of storm together.",
  ),
};
/** Suggestions without those that contradict the idea. */
const offer = (list: Choice[], not: string[]) =>
  list.filter(([id]) => !not.includes(id));
const some = (ids: Act[]) =>
  ids.flatMap((id) => (doings[id] ? [doings[id]] : []));
/** What goes well with what players already do. */
const pairs: Partial<Record<Act, Act[]>> = {
  stride: ["gather", "build", "drive"],
  gather: ["battle", "explore", "build", "climb", "drive", "survive"],
  build: ["gather", "drive", "climb", "fly"],
  climb: ["gather", "explore", "build", "drive"],
  drive: ["build", "gather", "climb"],
  fly: ["build", "gather", "drive"],
  fight: ["gather", "climb", "build"],
  survive: ["gather", "build", "climb"],
  explore: ["battle", "chase", "gather", "climb", "drive"],
  chase: ["battle", "explore", "climb"],
  battle: ["explore", "gather", "climb"],
};
const lookOf: [RegExp, Pair][] = [
  [/weltraum|weltall|space|\bmond\b|\bmoon\b/, ["Mond", "Moon"]],
  [/candy|süßigkeit|zucker/, ["Zucker", "Candy"]],
  [/lava|vulkan|volcan/, ["Lava", "Lava"]],
  [/magi|zauber|pilz|mushroom/, ["Zauber", "Magic"]],
  [/schnee|snow|winter|frozen/, ["Frost", "Frost"]],
  [/wüste|desert|ägypt|egypt/, ["Wüsten", "Desert"]],
  [/insel|island|strand|beach|pirat/, ["Insel", "Island"]],
  [/dschungel|jungle/, ["Dschungel", "Jungle"]],
  [/stadt|city|neon/, ["Neon", "Neon"]],
  [/farm|bauernhof/, ["Farm", "Farm"]],
];
/** The kind of place an idea names, in English. */
export const placeOf = (idea: Idea) =>
  lookOf.find(([w]) => w.test(idea.text))?.[1][1];
const tails: Partial<Record<Act, Pair[]>> = {
  launch: [
    ["Wurf", "Toss"],
    ["Schleuder", "Sling"],
    ["Rekord", "Record"],
  ],
  build: [
    ["Fabrik", "Factory"],
    ["Werke", "Works"],
    ["Imperium", "Empire"],
  ],
  gather: [
    ["Rausch", "Rush"],
    ["Schatz", "Hoard"],
    ["Jäger", "Hunters"],
  ],
  battle: [
    ["Jagd", "Slayers"],
    ["Legende", "Legends"],
    ["Schlacht", "Raid"],
  ],
  chase: [
    ["Flucht", "Escape"],
    ["Labyrinth", "Maze"],
    ["Jagd", "Getaway"],
  ],
  climb: [
    ["Sprung", "Leap"],
    ["Turm", "Tower"],
    ["Lauf", "Run"],
  ],
  drive: [
    ["Rallye", "Rally"],
    ["Drift", "Drift"],
    ["Runde", "Circuit"],
  ],
  fly: [
    ["Flug", "Flight"],
    ["Pilot", "Pilot"],
    ["Kurier", "Courier"],
  ],
  fight: [
    ["Arena", "Arena"],
    ["Ringe", "Rings"],
    ["Duell", "Clash"],
  ],
  explore: [
    ["Geheimnis", "Secrets"],
    ["Pfad", "Trail"],
    ["Fund", "Find"],
  ],
  survive: [
    ["Sturm", "Storm"],
    ["Nacht", "Night"],
    ["Wache", "Watch"],
  ],
};

/** Parts of a reference that can be asked for by name. */
const keeps: [string, Choice][] = [
  [
    "trade",
    c("trade", "Tauschen", "Trading", "Mit Tauschen.", "With trading."),
  ],
  ["codes", c("codes", "Codes", "Codes", "Mit Codes.", "With codes.")],
  [
    "events",
    c(
      "events",
      "Zeit-Events",
      "Timed events",
      "Mit Events.",
      "With timed events.",
    ),
  ],
  [
    "daily",
    c(
      "daily",
      "Tagesgeschenk",
      "Daily gift",
      "Mit täglichen Belohnungen.",
      "With daily rewards.",
    ),
  ],
  [
    "index",
    c(
      "goals",
      "Ziele mit Belohnung",
      "Goals with rewards",
      "Mit Zielen und Belohnungen.",
      "With goals and rewards.",
    ),
  ],
];

const rules: Rule[] = [
  {
    id: "play",
    ask: [
      "Was machen die Spieler die meiste Zeit?",
      "What do players do most of the time?",
    ],
    why: [
      "Daraus entstehen Karte und Regeln.",
      "Map and rules follow from this.",
    ],
    own: ["Beschreib es in einem Satz", "Describe it in one sentence"],
    when: (i) =>
      i.acts.length || i.like
        ? undefined
        : some([
            "gather",
            "build",
            "stride",
            "climb",
            "launch",
            "drive",
            "survive",
            "fight",
            "battle",
            "explore",
          ]),
  },
  {
    id: "world",
    ask: ["Wo spielt es?", "Where does it take place?"],
    why: [
      "Boden, Pflanzen, Licht, Figuren und Ware im Laden passen sich an.",
      "Ground, plants, light, creatures and shop goods follow.",
    ],
    own: ["Ein eigener Ort", "A place of your own"],
    when: (i) =>
      // "Into space" is where something flies, the start may be anywhere.
      places.test(
        i.text.replace(
          /\b(?:into|to|ins?|in den|zum) (?:the )?(?:space|sky|moon|weltall|weltraum|himmel|mond)\b/g,
          "",
        ),
      ) || i.acts.includes("story")
        ? undefined
        : [
            c(
              "candy",
              "Süßigkeiten-Schlucht",
              "Candy canyon",
              "Es spielt in einer Schlucht aus Süßigkeiten.",
              "It takes place in a candy canyon.",
            ),
            c(
              "island",
              "Pirateninsel",
              "Pirate island",
              "Es spielt auf einer Pirateninsel.",
              "It takes place on a pirate island.",
            ),
            c(
              "space",
              "Mond",
              "Moon",
              "Der Startplatz liegt auf einem fremden Planeten.",
              "The start is on an alien planet.",
            ),
            c(
              "snow",
              "Eistal",
              "Frozen valley",
              "Es spielt in einem Tal voller Schnee.",
              "It takes place in a valley full of snow.",
            ),
            c(
              "magic",
              "Pilzwald",
              "Mushroom forest",
              "Es spielt in einem Zauberwald mit Pilzen.",
              "It takes place in a magic mushroom forest.",
            ),
            c(
              "lava",
              "Vulkan",
              "Volcano",
              "Es spielt auf einem Vulkan mit Lava.",
              "It takes place on a volcano with lava.",
            ),
            c(
              "city",
              "Neonstadt",
              "Neon city",
              "Es spielt in einer Neonstadt.",
              "It takes place in a neon city.",
            ),
            c(
              "farm",
              "Bauernhof",
              "Farm",
              "Es spielt auf einem Bauernhof.",
              "It takes place on a farm.",
            ),
          ],
  },
  {
    id: "mood",
    ask: ["Wie soll es sich anfühlen?", "How should it feel?"],
    why: [
      "Bestimmt Farben, Schrift, Musik, Klicktöne und die Fenster.",
      "Decides colors, lettering, music, click sounds and windows.",
    ],
    own: ["Dein Stil in ein paar Wörtern", "Your style in a few words"],
    when: (i) =>
      moods.test(i.text)
        ? undefined
        : offer(
            [
              c(
                "fun",
                "Bunt und lustig",
                "Colorful and silly",
                "Alles ist bunt und lustig.",
                "Everything is colorful and silly.",
              ),
              c(
                "calm",
                "Ruhig und gemütlich",
                "Calm and cozy",
                "Die Stimmung ist ruhig und gemütlich.",
                "The mood is calm and cozy.",
              ),
              c(
                "fast",
                "Schnell, viel Action",
                "Fast, full of action",
                "Es ist schnell und voller Action.",
                "It is fast-paced and full of action.",
              ),
              c(
                "dark",
                "Düster und gruselig",
                "Dark and creepy",
                "Die Stimmung ist gruselig und unheimlich, echter Horror.",
                "The mood is creepy and scary, real horror.",
              ),
              c(
                "future",
                "Futuristisch",
                "Futuristic",
                "Der Stil ist futuristisch.",
                "The style is futuristic.",
              ),
              c(
                "old",
                "Wie im Mittelalter",
                "Medieval",
                "Der Stil ist mittelalterlich.",
                "The style is medieval.",
              ),
            ],
            i.acts.some((a) => ["drive", "fight", "battle"].includes(a))
              ? ["calm"]
              : [],
          ),
  },
  {
    id: "object",
    ask: ["Was fliegt da durch die Luft?", "What flies through the air?"],
    why: [
      "Bekommt ein eigenes Modell und steht im Mittelpunkt.",
      "Gets a model of its own and is the star.",
    ],
    own: ["Etwas anderes", "Something else"],
    when: (i) =>
      i.acts.includes("launch") &&
      (i.like ||
        !/\bei(?:er)?\b|\beggs?\b|kürbis|pumpkin|raket|rocket|latern|lantern|kiste|crate|frucht|fruit|melon|apfel|apple|schneeb|snowball|stein|rock|\bball|kugel|\bangel|\bcast|fish/.test(
          i.text,
        ))
        ? [
            c(
              "pumpkin",
              "Kürbis",
              "Pumpkin",
              "Geworfen wird ein Kürbis.",
              "Players throw a pumpkin.",
            ),
            c(
              "rocket",
              "Rakete",
              "Rocket",
              "Geworfen wird eine Rakete.",
              "Players throw a rocket.",
            ),
            c(
              "lantern",
              "Laterne",
              "Lantern",
              "Geworfen wird eine Laterne.",
              "Players throw a lantern.",
            ),
            c(
              "melon",
              "Melone",
              "Melon",
              "Geworfen wird eine Melone.",
              "Players throw a melon.",
            ),
            c(
              "snowball",
              "Schneeball",
              "Snowball",
              "Geworfen wird ein Schneeball.",
              "Players throw a snowball.",
            ),
          ]
        : undefined,
  },
  {
    id: "find",
    ask: ["Was findet man dabei?", "What do players find?"],
    why: [
      "Diese Wesen landen im Gehege und verdienen Geld.",
      "These creatures move into the pen and earn money.",
    ],
    own: ["Andere Wesen", "Other creatures"],
    when: (i) =>
      i.acts.includes("launch") &&
      !/monster|drache|dragon|dino|pinguin|penguin|vogel|vögel|bird|schmetterling|butterfl|schleim|slime|robot|krabbe|crab|alien|fisch|fish/.test(
        i.text,
      )
        ? [
            c(
              "dragon",
              "Drachen",
              "Dragons",
              "Man findet Drachen.",
              "Players find dragons.",
            ),
            c(
              "monster",
              "Monster",
              "Monsters",
              "Man findet Monster.",
              "Players find monsters.",
            ),
            c(
              "robot",
              "Roboter",
              "Robots",
              "Man findet kleine Roboter.",
              "Players find little robots.",
            ),
            c(
              "slime",
              "Schleimwesen",
              "Slimes",
              "Man findet Schleimwesen.",
              "Players find slimes.",
            ),
            c(
              "dino",
              "Dinos",
              "Dinos",
              "Man findet Dinos.",
              "Players find dinos.",
            ),
          ]
        : undefined,
  },
  {
    id: "goods",
    ask: ["Was wird gesammelt?", "What do players collect?"],
    why: [
      "Liegt überall auf dem Feld und bringt Geld.",
      "Lies all over the field and brings money.",
    ],
    own: ["Etwas anderes", "Something else"],
    when: (i) =>
      i.acts.includes("gather") &&
      !i.acts.includes("launch") &&
      !/kristall|crystal|muschel|shell|perle|pearl|edelstein|\bgems?\b|diamant|diamond|\berz|\bores?\b|\bgold|pilz|mushroom|blume|flower|kürbis|pumpkin|frucht|früchte|fruit|honig|honey|schrott|scrap|süßigkeit|candies|holz|wood|puppe|doll|münze|coin|schatz|treasure/.test(
        i.text,
      )
        ? [
            c(
              "crystal",
              "Kristalle",
              "Crystals",
              "Gesammelt werden Kristalle.",
              "Players collect crystals.",
            ),
            c(
              "honey",
              "Honigwaben",
              "Honeycombs",
              "Gesammelt wird Honig.",
              "Players collect honey.",
            ),
            c(
              "gold",
              "Goldklumpen",
              "Gold nuggets",
              "Gesammelt wird Gold.",
              "Players collect gold.",
            ),
            c(
              "fruit",
              "Früchte",
              "Fruits",
              "Gesammelt werden Früchte.",
              "Players collect fruits.",
            ),
            c(
              "scrap",
              "Schrott",
              "Scrap",
              "Gesammelt wird Schrott.",
              "Players collect scrap.",
            ),
          ]
        : undefined,
  },
  {
    id: "also",
    ask: ["Was soll man außerdem machen können?", "What else can players do?"],
    why: [
      "Zwei Tätigkeiten auf einer Karte halten Spieler länger.",
      "Two activities on one map keep players longer.",
    ],
    own: ["Eigene Idee", "Your own idea"],
    when: (i) => {
      if (
        i.fear ||
        i.like ||
        i.acts.includes("launch") ||
        i.acts.includes("story")
      )
        return;
      const main = i.acts[0];
      const next = main && i.acts.length === 1 ? pairs[main] : undefined;
      return (
        next && [
          ...some(next),
          c("none", "Nichts, das reicht", "Nothing, that is enough"),
        ]
      );
    },
  },
  {
    id: "keep",
    ask: [
      "Das hat dein Vorbild auch. Was soll auf jeden Fall rein?",
      "Your reference also has these. What do you want for sure?",
    ],
    why: [
      "Gelesen auf der Spielseite und im Laden des Vorbilds.",
      "Read on the page and in the shop of the reference.",
    ],
    own: ["Was dir daran sonst gefällt", "What else you like about it"],
    many: true,
    when: (_, seen) => {
      const list = keeps
        .filter(([trait]) => seen.traits?.includes(trait))
        .map(([, choice]) => choice);
      return list.length ? list : undefined;
    },
  },
  {
    id: "tale",
    ask: [
      "Soll es eine Geschichte geben, die man bis zum Ende durchspielt?",
      "Should there be a story people play through to the end?",
    ],
    why: [
      "Mit Geschichte bekommt das Spiel Kapitel, Aufgaben und ein Ende.",
      "A story brings chapters, tasks and an ending.",
    ],
    own: ["Worum es gehen soll", "What it is about"],
    when: (i) =>
      !i.fear || i.acts.includes("story")
        ? undefined
        : [
            c(
              "yes",
              "Ja, mit Aufgaben und einem Ende",
              "Yes, with tasks and an ending",
              "Mit einer Geschichte in Kapiteln, voller Aufgaben, die man bis zum Ende durchspielt.",
              "With a story in chapters, full of tasks, that people play through to the end.",
            ),
            c("no", "Nein, einfach losspielen", "No, just play"),
          ],
  },
  {
    id: "team",
    ask: ["Wer erlebt die Geschichte?", "Who goes through the story?"],
    why: [
      "Entscheidet über die Lobby am Anfang und ob Freunde sich helfen.",
      "Decides the lobby at the start and whether friends help one another.",
    ],
    own: ["Zum Beispiel: genau zu zweit", "For example: exactly two"],
    when: (i) =>
      !i.acts.includes("story") ||
      /lobby|freund|friend|allein|alone|solo|zu (?:zweit|dritt|viert)|co-?op/.test(
        i.text,
      )
        ? undefined
        : [
            c(
              "friends",
              "Bis zu 4 Freunde, Treffpunkt ist eine Lobby",
              "Up to 4 friends who meet in a lobby",
              "Am Anfang steht eine Lobby, in der man Freunde einlädt und zu viert startet.",
              "It begins in a lobby where players invite friends and leave in groups of four.",
            ),
            c(
              "alone",
              "Jeder für sich allein",
              "Everybody alone",
              "Jeder spielt die Geschichte allein.",
              "Everybody plays the story alone.",
            ),
          ],
  },
  {
    id: "voice",
    ask: ["Wie wird erzählt?", "How is it told?"],
    why: [
      "Eine Stimme gibt Aufgaben, Untertitel lesen auch Leute ohne Ton.",
      "A voice gives the tasks, subtitles reach people without sound.",
    ],
    own: ["Wer spricht, und wie?", "Who speaks, and how?"],
    when: (i) =>
      !i.acts.includes("story") ||
      /stimme|voice|spricht|sprech|erzähler|narrator|untertitel|subtitle/.test(
        i.text,
      )
        ? undefined
        : [
            c(
              "spoken",
              "Eine Stimme mit Untertiteln",
              "A voice with subtitles",
              "Eine Stimme spricht mit den Spielern, dazu gibt es Untertitel.",
              "A voice speaks to the players, with subtitles.",
            ),
            c(
              "read",
              "Nur Text zum Lesen",
              "Only text to read",
              "Erzählt wird nur mit Text, ohne Stimme.",
              "It is told in text only, without a voice.",
            ),
          ],
  },
  {
    id: "danger",
    ask: ["Was macht den Spielern Angst?", "What scares the players?"],
    why: [
      "Entscheidet, wer durch das Spiel läuft und was man gegen ihn tun kann.",
      "Decides who walks through the game and what helps against it.",
    ],
    own: ["Beschreibe dein Wesen", "Describe your creature"],
    when: (i) =>
      !i.acts.includes("story") ||
      !i.fear ||
      /monster|wesen|creature|killer|jäger|hunter|verfolg|jumpscare/.test(
        i.text,
      )
        ? undefined
        : [
            c(
              "hunter",
              "Ein Wesen jagt sie, sie verstecken sich",
              "A creature hunts them, they hide",
              "Ein Wesen jagt die Spieler, sie können sich verstecken, dazu ein paar Jumpscares.",
              "A creature hunts the players, they can hide, with a few jumpscares.",
            ),
            c(
              "place",
              "Der Ort selbst, niemand jagt sie",
              "The place itself, nobody hunts them",
              "Der Ort selbst ist unheimlich, niemand jagt die Spieler.",
              "The place itself is eerie, nobody hunts the players.",
            ),
          ],
  },
  {
    id: "length",
    ask: ["Wie lange dauert ein Durchlauf?", "How long is one playthrough?"],
    why: [
      "Bestimmt Zahl und Größe der Kapitel.",
      "Decides the number and size of the chapters.",
    ],
    own: ["Zum Beispiel: 30 Minuten", "For example: 30 minutes"],
    when: (i) =>
      !i.acts.includes("story") || /minut|stunde|hour/.test(i.text)
        ? undefined
        : [
            c(
              "short",
              "10 bis 15 Minuten",
              "10 to 15 minutes",
              "Ein Durchlauf dauert 10 bis 15 Minuten.",
              "One playthrough takes 10 to 15 minutes.",
            ),
            c(
              "long",
              "20 bis 30 Minuten",
              "20 to 30 minutes",
              "Ein Durchlauf dauert 20 bis 30 Minuten.",
              "One playthrough takes 20 to 30 minutes.",
            ),
          ],
  },
  {
    id: "ending",
    ask: ["Wie geht es aus?", "How does it end?"],
    why: [
      "Ein geheimes Ende gibt einen Grund, noch einmal zu spielen.",
      "A secret ending is a reason to play again.",
    ],
    own: ["Dein Ende", "Your ending"],
    when: (i) =>
      !i.acts.includes("story") ||
      /\bende\b|\bending|gewinn|\bwin\b|entkomm|escape/.test(i.text)
        ? undefined
        : [
            c(
              "secret",
              "Man gewinnt, und wer alles findet, sieht mehr",
              "People win, and who finds everything sees more",
              "Am Ende gewinnt man, wer alles gefunden hat, sieht ein geheimes Ende.",
              "People win at the end, who found everything sees a secret ending.",
            ),
            c(
              "one",
              "Man gewinnt, ein klares Ende",
              "People win, one clear ending",
              "Am Ende gewinnt man.",
              "People win at the end.",
            ),
          ],
  },
  {
    id: "rule",
    ask: [
      "Was ist das Besondere an deinem Spiel?",
      "What makes your game special?",
    ],
    why: [
      "Eine Regel, die andere Spiele nicht haben, bringt Leute zum Weitererzählen.",
      "A rule other games do not have is what people talk about.",
    ],
    own: [
      "Zum Beispiel: Wenn 3 Spieler auf der Platte stehen, öffnet sich das Tor.",
      "For example: When 3 players stand on the plate, the gate opens.",
    ],
    when: (i) =>
      i.fear ||
      i.acts.includes("launch") ||
      i.acts.includes("story") ||
      /\b(?:wenn|when|whoever|sobald|every \d|alle \d)/.test(i.text)
        ? undefined
        : [
            c(
              "scale",
              "Ein Tresor, den man nur zu dritt aufbekommt",
              "A vault that takes three players to open",
              "Wenn 3 Spieler auf der Waage stehen, öffnet sich der Tresor.",
              "When 3 players stand on the scale, the vault opens.",
            ),
            c(
              "lava",
              "Lava, die immer wieder steigt",
              "Lava that keeps rising",
              "Alle 60 Sekunden steigt die Lava. Wenn ein Spieler die Lava berührt, verliert er 25 Leben.",
              "Every 60 seconds the lava rises. When a player touches the lava, they take 25 damage.",
            ),
            c(
              "relic",
              "Ein Schatz, der eine Falle auslöst",
              "A treasure that springs a trap",
              "Wer das Relikt nimmt, bekommt 100 Münzen. Wenn ein Spieler das Relikt nimmt, schließt sich das Tor.",
              "Whoever takes the relic gets 100 coins. When a player takes the relic, the gate closes.",
            ),
            c("none", "Nichts Besonderes", "Nothing special"),
          ],
  },
  {
    id: "level",
    ask: ["Wie schwer soll es sein?", "How hard should it be?"],
    why: [
      "Ändert Abstände, Wege und Hindernisse.",
      "Changes gaps, ways and obstacles.",
    ],
    own: ["In deinen Worten", "In your words"],
    when: (i) =>
      i.acts.includes("climb") &&
      !/schwer|hard|difficult|extrem|leicht|einfach|easy/.test(i.text)
        ? [
            c(
              "easy",
              "Leicht, jeder schafft es",
              "Easy, everyone makes it",
              "Es ist leicht.",
              "It is easy.",
            ),
            c("normal", "Normal", "Normal"),
            c(
              "hard",
              "Richtig schwer",
              "Really hard",
              "Es ist schwer.",
              "It is hard.",
            ),
          ]
        : undefined,
  },
  {
    id: "time",
    ask: ["Wie lange dauert eine Runde?", "How long is one round?"],
    why: [
      "Kurze Runden werden öfter gespielt, lange sind spannender.",
      "Short rounds are played more often, long ones build tension.",
    ],
    own: ["Zum Beispiel: 4 Minuten", "For example: 4 minutes"],
    when: (i) =>
      (i.acts.includes("fight") || i.acts.includes("survive")) &&
      !/minut/.test(i.text)
        ? [
            c(
              "short",
              "2 Minuten",
              "2 minutes",
              "Eine Runde dauert 2 Minuten.",
              "A round takes 2 minutes.",
            ),
            c(
              "middle",
              "3 Minuten",
              "3 minutes",
              "Eine Runde dauert 3 Minuten.",
              "A round takes 3 minutes.",
            ),
            c(
              "long",
              "6 Minuten",
              "6 minutes",
              "Eine Runde dauert 6 Minuten.",
              "A round takes 6 minutes.",
            ),
          ]
        : undefined,
  },
  {
    id: "plots",
    ask: [
      "Wie viele Spieler bauen gleichzeitig?",
      "How many players build at once?",
    ],
    why: [
      "Jeder bekommt ein eigenes Grundstück.",
      "Everyone gets a plot of their own.",
    ],
    own: ["Zum Beispiel: 5 Grundstücke", "For example: 5 plots"],
    when: (i) =>
      i.acts.includes("build") && !/\d\s*(?:plots|grundstück)/.test(i.text)
        ? [
            c(
              "two",
              "2, schön viel Platz",
              "2, lots of space",
              "Es gibt 2 Grundstücke.",
              "There are 2 plots.",
            ),
            c("four", "4", "4", "Es gibt 4 Grundstücke.", "There are 4 plots."),
            c(
              "six",
              "6, volle Karte",
              "6, a busy map",
              "Es gibt 6 Grundstücke.",
              "There are 6 plots.",
            ),
          ]
        : undefined,
  },
  {
    id: "extras",
    ask: ["Was soll nicht rein?", "What should stay out?"],
    why: [
      "Laden, Level, Abzeichen, Bestenliste, versteckte Funde, Tagesgeschenk, Codes, Zeit-Events und Tauschen baut Risebrick von allein ein, wenn sie passen.",
      "Risebrick adds shop, levels, badges, leaderboard, hidden finds, daily gift, codes, timed events and trading on its own where they fit.",
    ],
    own: ["Was noch wegbleiben soll", "Anything else to leave out"],
    many: true,
    when: (i) =>
      i.fear || i.acts.includes("story")
        ? undefined
        : [
            c("all", "Alles darf rein", "Everything may stay"),
            c("shop", "Kein Laden", "No shop", "Ohne Shop.", "Without a shop."),
            c(
              "events",
              "Keine Zeit-Events",
              "No timed events",
              "Ohne Events.",
              "Without events.",
            ),
            c(
              "codes",
              "Keine Codes",
              "No codes",
              "Ohne Codes.",
              "Without codes.",
            ),
            c(
              "secrets",
              "Keine versteckten Funde",
              "Nothing hidden",
              "Ohne versteckte Dinge.",
              "Without hidden things.",
            ),
            c(
              "board",
              "Keine Bestenliste",
              "No leaderboard",
              "Ohne Bestenliste.",
              "Without a leaderboard.",
            ),
            c(
              "daily",
              "Kein Tagesgeschenk",
              "No daily gift",
              "Ohne tägliche Belohnungen.",
              "Without daily rewards.",
            ),
          ],
  },
  {
    id: "start",
    ask: ["Wie fängt das Spiel an?", "How does the game open?"],
    why: [
      "Die ersten Sekunden entscheiden, ob jemand bleibt.",
      "The first seconds decide who stays.",
    ],
    own: ["In deinen Worten", "In your words"],
    when: (i) =>
      /cut ?scene|\bintro|kamerafahrt|camera flight|zwischensequenz/.test(
        i.text,
      ) || i.acts.includes("story")
        ? undefined
        : [
            c(
              "flight",
              "Kamerafahrt über die Karte",
              "Camera flight over the map",
              "Das Spiel beginnt mit einer Kamerafahrt.",
              "The game opens with a camera flight.",
            ),
            c(
              "direct",
              "Sofort losspielen",
              "Play right away",
              "Ohne Kamerafahrt.",
              "Without a camera flight.",
            ),
          ],
  },
  {
    id: "screen",
    ask: [
      "Wie viel soll auf dem Bildschirm stehen?",
      "How much should be on screen?",
    ],
    why: [
      "Zähler, Ziele und Knöpfe am Rand.",
      "Counters, goals and buttons at the edge.",
    ],
    own: ["Zum Beispiel: blaue Anzeige", "For example: blue HUD"],
    when: (i) =>
      i.fear || /\bhud\b|\bui\b|interface|anzeige/.test(i.text)
        ? undefined
        : [
            c("full", "Alles gut sichtbar", "Everything visible"),
            c(
              "less",
              "So wenig wie möglich",
              "As little as possible",
              "Mit minimalem HUD.",
              "With a minimal HUD.",
            ),
          ],
  },
  {
    id: "name",
    ask: ["Wie soll es heißen?", "What is it called?"],
    why: [
      "Steht am Eingang und auf dem Startbildschirm.",
      "Shown at the entrance and on the title screen.",
    ],
    own: ["Dein Name", "Your name for it"],
    when: (i) => {
      if (
        /namens|heißt|genannt|\bcalled\b|\bnamed\b/.test(i.text) ||
        i.acts.includes("story")
      )
        return;
      const place =
        lookOf.find(([w]) => w.test(i.text))?.[1] ??
        (["Himmels", "Sky"] as const);
      const ends = tails[i.acts[0] ?? "gather"] ?? tails.gather!;
      return ends.map(([de, en], k) =>
        c(
          "n" + k,
          `${place[0]}${de.toLowerCase()}`,
          `${place[1]} ${en}`,
          `Das Spiel heißt „${place[0]}${de.toLowerCase()}“.`,
          `The game is called "${place[1]} ${en}".`,
        ),
      );
    },
  },
];

/** Questions this idea leaves open, the most important ones first. */
export function interview(
  prompt: string,
  language: Language = languageOf(prompt),
  seen: Context = {},
): Question[] {
  const idea = readIdea(prompt);
  if (seen.acts?.length)
    idea.acts = [...new Set([...idea.acts, ...(seen.acts as Act[])])].filter(
      (a) => a in acts,
    );
  const k = language === "de" ? 0 : 1;
  return rules.flatMap((r) => {
    const options = r.when(idea, seen);
    // What more of the compared hits do comes first.
    const hits = (id: string) => seen.popular?.[id] ?? 0;
    const order =
      options && (r.id === "play" || r.id === "also")
        ? [...options].sort((a, b) => hits(b[0]) - hits(a[0]))
        : options;
    return order
      ? [
          {
            id: r.id,
            ask: r.ask[k],
            why: r.why[k],
            own: r.own[k],
            ...(r.many ? { many: true } : {}),
            options: order.map(([id, label, say]) => ({
              id,
              label: label[k],
              say: say[k],
              ...(order !== options && hits(id) ? { hits: hits(id) } : {}),
            })),
          },
        ]
      : [];
  });
}
const clean = (own: string) =>
  own
    .replace(/["“”„'«»<>\n\r]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    // Own words are the best part of an answer, they are not cut in the middle.
    .slice(0, 600);
/** The idea with every answer as a sentence. This is what gets built. */
export function withAnswers(
  prompt: string,
  answers: Answers,
  language: Language = languageOf(prompt),
  seen: Context = {},
): string {
  const asked = new Map<string, Question>();
  let text = prompt.trim();
  // An answer can raise a question: whoever picks a race has no obby to ask about.
  for (const _ of [0, 1, 2]) {
    let grew = false;
    for (const q of interview(text, language, seen)) {
      if (asked.has(q.id)) continue;
      const a = answers[q.id];
      if (!a) continue;
      asked.set(q.id, q);
      const own = clean(a.own ?? "");
      const lines = [
        ...q.options.filter((o) => a.picks?.includes(o.id)).map((o) => o.say),
        own && q.id === "name"
          ? language === "de"
            ? `Das Spiel heißt „${own.slice(0, 40)}“.`
            : `The game is called "${own.slice(0, 40)}".`
          : own && (/[.!?]$/.test(own) ? own : own + "."),
      ].filter(Boolean);
      if (!lines.length) continue;
      text = (/[.!?]$/.test(text) ? text : text + ".") + " " + lines.join(" ");
      grew = true;
      // The next question may read this answer.
      break;
    }
    if (grew) return withAnswers(text, omit(answers, asked), language, seen);
  }
  return text;
}
const omit = (answers: Answers, asked: Map<string, unknown>) =>
  Object.fromEntries(Object.entries(answers).filter(([id]) => !asked.has(id)));

/** One round of a talk as the website gets it: no source, no reading, no name. */
export type Round = {
  round: number;
  questions: (Question & { changed: Record<string, string> })[];
  answers: Answers;
  /** There from the second round on: what the game becomes. */
  sentences?: string[];
  dials?: {
    id: string;
    label: string;
    more: string;
    less: string;
  }[];
  /** What we decided and the customer did not say. Each one can be refused. */
  points?: { id: string; what: string; because: string }[];
  /** After that nobody waits any longer and the engine decides. */
  minutes: number;
};
