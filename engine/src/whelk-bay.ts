export const VOCAB = {
  innocent: { one: "honest", many: "honest", label: "Honest" },
  guilty: { one: "fiddler", many: "fiddlers", label: "Fiddler" },
} as const;

const ROLE_DATA: readonly (readonly [string, string])[] = [
  ["ice-cream-seller", "🍦"],
  ["deckchair-attendant", "🏖️"],
  ["donkey-handler", "🫏"],
  ["fortune-teller", "🔮"],
  ["lifeguard", "🛟"],
  ["rock-maker", "🍭"],
  ["busker", "🎸"],
  ["shrimper", "🦐"],
];

export const ROLES: readonly { id: string; one: string; many: string; emoji: string }[] = ROLE_DATA.map(
  ([id, emoji]) => {
    const one = id.replaceAll("-", " ");
    return { id, one, many: one + "s", emoji };
  },
);

export const NAMES: readonly string[] = [
  "Aled", "Amara", "Archie", "Asha", "Barney", "Bea", "Bilal", "Bronwen",
  "Callum", "Cerys", "Connie", "Cyril", "Deepak", "Dolores", "Dot", "Effie",
  "Elsie", "Enid", "Eric", "Fatima", "Fergus", "Flo", "Gus", "Gwen",
  "Hamish", "Harriet", "Hollie", "Hugh", "Imran", "Ivy", "Jas", "Joyce",
  "Jude", "Kai", "Keisha", "Kofi", "Lil", "Lorna", "Lucas", "Mabel",
  "Maeve", "Marek", "Mo", "Nadia", "Ned", "Niamh", "Olu", "Ossie",
  "Pearl", "Pip", "Priya", "Raj", "Rhys", "Rosa", "Ruby", "Shona",
  "Stan", "Sunil", "Tariq", "Tilly", "Tomasz", "Ursula", "Vic", "Wilf",
  "Winnie", "Yasmin", "Yusuf", "Zainab", "Zak",
];

export const FLAVOUR: readonly string[] = [
  "I've had grit in my shoes since Easter.",
  "The gulls know exactly which of us has chips.",
  "Best view in Whelk Bay is from the top of the cliff path. Don't tell my mum.",
  "I'm not saying the tide's late, but it's never been this late.",
  "The price of a flake has gone up again and nobody's told me why.",
  "If you're after a deckchair, you'll want to be up early.",
  "My nan won the knobbly knees contest on this very spot.",
  "It's not raining, it's sea spray. Very good for the skin.",
  "Somebody's left a bucket on the bench. It's been there since lunch.",
  "I'd give anything for a cup of tea and a sit-down.",
  "The donkeys have the right idea. Lie down, ignore everyone.",
  "I'm on my break. I've been on my break for some time.",
  "The sea's lovely once you stop feeling your feet.",
  "Don't feed the gulls. They'll only bring their friends.",
  "I came here for a quiet day and somebody brought a kazoo.",
  "Kiss-me-quick hats are in again. Remember who told you.",
  "There's a crab under the jetty that looks at me funny.",
  "Candyfloss for breakfast is allowed on holiday. I checked.",
  "I've lost my sunglasses. They're on my head, aren't they.",
  "I was promised a tall dark stranger. It was a lamppost.",
  "Mind the seaweed. It's like glass when the tide's out.",
  "I've not sat down since breakfast.",
  "If it's windy enough for a windbreak, it's windy enough to go home.",
  "Smells like vinegar and sun cream. Perfect.",
  "Ask me about the old smugglers' caves. Go on. Nobody ever does.",
  "My sandcastle had a moat, a drawbridge and planning permission.",
  "The tide's coming in, so I'm going out. For a paddle.",
  "Whoever invented the windbreak deserves a statue.",
  "I've been coming here since I was knee-high to a whelk.",
  "There's a gull on the town hall roof who thinks he runs the place.",
  "Mustn't grumble. Well, I might, a bit.",
  "Pass the sun cream. No, the other sun cream.",
  "I'm only here for the crabbing, really.",
  "The brass band's warming up. Brace yourself.",
  "Fish and chips taste better by the sea. That's science.",
  "Have you tried the whelks? You should. Once.",
  "I'm saving this spot for my sister. She'll be here any hour now.",
  "The penny falls owe me a fortune.",
  "Nobody warned me the donkeys would have opinions.",
  "Sun's out, flask's out.",
  "I wrote a postcard, then spent the stamp money on doughnuts.",
  "You can hear the sea from here when the fruit machines pause for breath.",
  "That cloud looks like a pasty. They all do when you're peckish.",
  "If the deckchair folds up on you, stay put. Pretend you meant it.",
];

export const BANNED_EVERYWHERE: readonly string[] = [
  "murder", "police", "arrest", "prison", "death", "crime",
  "innocent", "guilty", "straight", "mistake", "wrong",
];

const MAP_WORDS: readonly string[] = [
  "dunroamin", "sea view", "limpet", "bide-a-wee", "sandy toes", "puffin", "shellsea",
  "wits' end", "nook", "low tide", "front-row", "back-row", "huts", "slipway", "café",
  "striped", "front", "back",
  // crazy-golf-12
  "lighthouse", "holes", "pirate-ship", "waterfall", "water", "course", "first", "tee", "last", "hole",
  // pier-14
  "pavilion", "bandstand", "arcade", "kiosks", "middle", "far", "shady-side", "sunny-side",
  "pier-head", "pitches", "shady", "side", "turnstile", "sunny",
  // harbour-15
  "lighthouse", "lifeboat station", "north-quay", "boats", "south-quay", "harbour-wall",
  "buoys", "harbour", "mouth", "fishing", "quay", "lifeboat", "station", "punt", "run",
  "north", "south",
  // funfair-16
  "big wheel", "waltzer", "helter-skelter", "hook-a-duck", "gate", "rides", "sideshows", "food",
  "stalls", "pitches", "big", "wheel", "midway", "bunting", "walk",
  // promenade-18
  "donkey stand", "deckchairs", "lifeguard tower", "sandcastle patch", "windbreaks", "rock pools",
  "west shelter", "clock tower", "bandstand", "east shelter", "tram stop", "chippy", "rock shop",
  "arcade", "bingo hall", "gift shop", "ice cream parlour", "b&b", "shopfronts", "spots", "prom",
  "beach", "pitches", "west-end", "east-end", "pier", "end", "lido", "sand", "donkey", "stand",
  "rock", "pools",
  // seafront-20
  "pier", "stalls", "beach", "pitches", "spots", "prom", "funfair", "rides", "tram", "stops",
  "ferry", "landings", "gate", "end", "line",
];

export const BANNED_IN_FLAVOUR: readonly string[] = [
  ...BANNED_EVERYWHERE,
  "honest", "fiddle", "fiddler", "fiddlers", "fiddled", "fiddling",
  "neighbour", "neighbours", "between", "along", "row", "rows",
  ...NAMES,
  ...ROLES.flatMap((r) => [r.one, r.many]),
  ...MAP_WORDS,
];

/** Entries of `words` (in list order, each once) that occur in `text` as whole words, ignoring case. */
export function findBanned(text: string, words: readonly string[]): string[] {
  return words.filter((w) =>
    new RegExp(`(?<![\\p{L}\\p{N}])${w.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}(?![\\p{L}\\p{N}])`, "iu").test(text),
  );
}

export const SCHEDULE = {
  Mon: "beach-huts-10",
  Tue: "crazy-golf-12",
  Wed: "pier-14",
  Thu: "harbour-15",
  Fri: "funfair-16",
  Sat: "promenade-18",
  Sun: "seafront-20",
} as const;
