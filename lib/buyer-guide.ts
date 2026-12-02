import { comparisonsFor, formatDate, products, productLabel, type Comparison, type Product, type Source } from "./catalog";
import { gearBriefs } from "./editorial";

/**
 * Turns the sourced specs on each shoe and racquet into the questions buyers
 * actually ask ("Will it fit my foot?", "How forgiving is it?") with a plain
 * answer under each one.
 *
 * Two rules keep this honest:
 * - A reading only exists when a recorded, sourced fact backs it. Nothing here
 *   fills a gap by guessing. A missing fact stays missing and the UI says so.
 * - The plain sentences explain what a kind of number generally means for a
 *   player (a bigger head is more forgiving). Where a product sits is worked out
 *   only against other products measured the same way in this catalog.
 */

export type ShoeFeature = "fit" | "cushion" | "weight" | "court" | "price";
export type RacquetFeature = "head" | "weight" | "pattern" | "balance" | "price";
export type FeatureKey = ShoeFeature | RacquetFeature;

export type FeatureDef = {
  key: FeatureKey;
  /** Short name buyers use, e.g. "Fit and room". */
  title: string;
  /** The question a buyer asks, e.g. "Will it fit my foot?". */
  question: string;
  /** One sentence on why this matters on court. */
  why: string;
  /** What to check yourself, shown when the fact is missing or worth confirming. */
  tip: string;
  /** Leave the feature off a product page when nothing is recorded, instead of listing a gap. */
  hideWhenMissing?: boolean;
};

export type Reading = {
  /** The recorded value, e.g. "93.2 mm". */
  value: string;
  /** How or where it was measured, e.g. "Inside width at the ball of the foot, lab test shoe". */
  basis: string | null;
  /** One plain sentence on what this means for a player. */
  plain: string;
  /** A two-to-four word label for at-a-glance lists, e.g. "Roomy forefoot". */
  tag: string | null;
  /** Further recorded details, e.g. toe height. */
  extras: string[];
  source: Source | null;
};

export type FeatureRow = { feature: FeatureDef; reading: Reading | null };

/* Feature definitions ------------------------------------------------------ */

const SHOE_FEATURES: FeatureDef[] = [
  {
    key: "fit",
    title: "Fit and room",
    question: "Will it fit my foot?",
    why: "Most fit problems start at the ball of the foot, the widest part of your foot.",
    tip: "Try it on later in the day, in your tennis socks. Check the width at the ball of your foot and leave about a thumb's width at the toe.",
  },
  {
    key: "cushion",
    title: "Cushioning",
    question: "Where will it feel soft?",
    why: "Where the cushioning sits changes how stops and push-offs feel.",
    tip: "Do a few split-steps and hard stops in the store, and notice whether the heel or the front of the foot feels softer.",
  },
  {
    key: "weight",
    title: "Weight",
    question: "Will it feel quick?",
    why: "Lighter shoes tend to feel quicker. Heavier ones usually add structure and support.",
    tip: "Shuffle side to side for a minute. If your legs feel heavy, a lighter model may suit you better.",
  },
  {
    key: "court",
    title: "Court type",
    question: "Is it right for my court?",
    why: "Hard and clay courts need different soles. The wrong one grips badly or wears out fast.",
    tip: "Check the listing for the court type, and match it to the surface you play on most.",
  },
  {
    key: "price",
    title: "Price",
    question: "What does it cost?",
    why: "Prices move often, so every price here carries the date we checked it.",
    tip: "Check the retailer for today's price and your size.",
  },
];

const RACQUET_FEATURES: FeatureDef[] = [
  {
    key: "head",
    title: "Forgiveness",
    question: "How forgiving is it?",
    why: "Head size sets the sweet spot. Bigger heads forgive off-center hits; smaller ones give more precision.",
    tip: "Demo it and notice how often off-center hits still go deep.",
  },
  {
    key: "weight",
    title: "Weight",
    question: "Will it be easy to swing?",
    why: "Heavier frames feel steadier against hard hitters. Lighter frames are easier to swing fast and move quickly.",
    tip: "Play a full set with a demo. A frame that feels easy for ten minutes can feel different late in a match.",
  },
  {
    key: "pattern",
    title: "Spin and control",
    question: "Will it help my spin?",
    why: "The string pattern matters. Fewer, wider-spaced strings grip the ball for spin. Denser patterns give a flatter, more controlled ball.",
    tip: "Demo with the same strings and tension you play now, so the frame is the only thing that changes.",
  },
  {
    key: "balance",
    title: "Balance",
    question: "Will it feel quick in my hand?",
    why: "Weight toward the handle feels quicker. Weight toward the head adds power and stability.",
    tip: "Hold it at the grip and wave it gently. A head-heavy frame pulls toward the tip.",
    hideWhenMissing: true,
  },
  {
    key: "price",
    title: "Price",
    question: "What does it cost?",
    why: "Prices move often, so every price here carries the date we checked it.",
    tip: "Check the retailer for today's price, and whether it comes strung.",
  },
];

export function featureDefs(category: Product["category"]): FeatureDef[] {
  return category === "shoe" ? SHOE_FEATURES : category === "racquet" ? RACQUET_FEATURES : [];
}

/* Facts parsed from the catalog ------------------------------------------- */

type Measure = { n: number; basis: string; label: string; source: Source };

export type BuyerFacts = {
  price: { usd: number; checkedOn: string | null; source: Source | null } | null;
  /** Inside width at the ball of the foot, measured in a lab's test shoe. Comparable across shoes measured this way. */
  forefootWidth: Measure | null;
  /** A width taken a different way, kept as a note because it cannot be ranked against the others. */
  otherWidth: { value: string; label: string; source: Source } | null;
  toeWidth: Measure | null;
  toeHeight: Measure | null;
  cushioning: { where: "heel" | "forefoot"; source: Source | null } | null;
  /** "lab" for shoes, "unstrung" or "strung" for racquets. Weights are only compared on the same basis. */
  weight: Measure | null;
  head: Measure | null;
  pattern: { mains: number; crosses: number; source: Source } | null;
  balance: Measure | null;
};

const firstNumber = (text: string): number | null => {
  const match = text.replace(/,/g, "").match(/\d+(?:\.\d+)?/);
  return match ? Number(match[0]) : null;
};

function weightBasis(label: string, category: Product["category"]): string | null {
  const l = label.toLowerCase();
  if (category === "shoe") return /lab/.test(l) ? "lab" : null;
  if (/unstrung/.test(l)) return "unstrung";
  if (/strung/.test(l)) return "strung";
  return null;
}

export function buyerFacts(product: Product): BuyerFacts {
  const facts: BuyerFacts = {
    price: null,
    forefootWidth: null,
    otherWidth: null,
    toeWidth: null,
    toeHeight: null,
    cushioning: null,
    weight: null,
    head: null,
    pattern: null,
    balance: null,
  };
  let priceSource: Source | null = null;
  for (const spec of product.specs) {
    const label = spec.label;
    const l = label.toLowerCase();
    const n = firstNumber(spec.value);
    const measure = (basis: string): Measure | null => (n === null ? null : { n, basis, label, source: spec.source });
    if (/price/.test(l)) priceSource = spec.source;
    else if (/^interior width at ball of foot/.test(l) && /lab/.test(l)) facts.forefootWidth ??= measure("lab");
    else if (/^interior width/.test(l)) facts.otherWidth ??= { value: spec.value, label, source: spec.source };
    else if (/^width near big toe/.test(l)) facts.toeWidth ??= measure("lab");
    else if (/^toe height/.test(l)) facts.toeHeight ??= measure("lab");
    else if (/^air zoom location/.test(l)) {
      const where = /heel/i.test(spec.value) ? "heel" : /forefoot/i.test(spec.value) ? "forefoot" : null;
      if (where) facts.cushioning = { where, source: spec.source };
    } else if (/^weight/.test(l)) {
      const basis = weightBasis(label, product.category);
      if (basis) facts.weight ??= measure(basis);
    } else if (/^head size/.test(l)) facts.head ??= measure("head");
    else if (/^balance/.test(l)) facts.balance ??= measure(/unstrung/.test(l) ? "unstrung" : "unspecified");
    else if (/^string pattern/.test(l)) {
      const match = spec.value.match(/(\d+)\s*[x×]\s*(\d+)/i);
      if (match) facts.pattern = { mains: Number(match[1]), crosses: Number(match[2]), source: spec.source };
    }
  }
  if (product.priceUsd !== null) {
    facts.price = { usd: product.priceUsd, checkedOn: product.priceCheckedOn, source: priceSource };
  }
  if (!facts.cushioning && product.cushioning) facts.cushioning = { where: product.cushioning, source: null };
  return facts;
}

/* Where a product sits among products measured the same way --------------- */

/**
 * Gaps at or below these read as "about the same", both on product pages and
 * side by side, so the two never disagree. A 97 vs 98 sq in head or a 5 g
 * weight gap is too small to feel reliably; 98 vs 100 sq in is not.
 */
const NOISE = {
  shoeFit: 1,
  shoeWeight: 10,
  racquetWeight: 8,
  racquetHead: 1,
} as const;

type Peers = (facts: BuyerFacts) => number | null;

const comparableShoes = () => products.filter((p) => p.category === "shoe");
const comparableRacquets = () => products.filter((p) => p.category === "racquet");

function peerValues(category: "shoe" | "racquet", pick: Peers): number[] {
  const pool = category === "shoe" ? comparableShoes() : comparableRacquets();
  return pool.map((p) => pick(buyerFacts(p))).filter((n): n is number => n !== null);
}

/**
 * Describes where a value sits among the other recorded values, in words.
 * Returns null with fewer than three values, where a ranking would mean little.
 */
/** `near` is the gap from the middle value that still reads as "in the middle". */
type Words = { most: string; more: string; least: string; less: string; noun: string; near: number };

function standing(value: number, values: number[], words: Words) {
  if (values.length < 3) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const max = sorted[sorted.length - 1];
  const min = sorted[0];
  const mid = (sorted.length - 1) / 2;
  const median = (sorted[Math.floor(mid)] + sorted[Math.ceil(mid)]) / 2;
  const of = `of the ${values.length} ${words.noun}`;
  // A gap no bigger than `near` is noise, so it never earns a "most" or a "least".
  const above = value - median > words.near;
  const below = median - value > words.near;
  if (above && value === max) return { text: `The ${words.most} ${of}`, side: "high" as const };
  if (below && value === min) return { text: `The ${words.least} ${of}`, side: "low" as const };
  if (above) return { text: `${words.more} than most ${of}`, side: "high" as const };
  if (below) return { text: `${words.less} than most ${of}`, side: "low" as const };
  return { text: `In the middle ${of}`, side: "mid" as const };
}
const oz = (grams: number) => (grams / 28.3495).toFixed(1);
const trim = (n: number) => (Number.isInteger(n) ? String(n) : n.toFixed(1));

/* Readings ----------------------------------------------------------------- */

function fitReading(product: Product, facts: BuyerFacts): Reading | null {
  const extras: string[] = [];
  if (facts.toeWidth) extras.push(`Width near the big toe: ${trim(facts.toeWidth.n)} mm (lab test shoe)`);
  if (facts.toeHeight) extras.push(`Toe height: ${trim(facts.toeHeight.n)} mm (lab test shoe)`);
  if (facts.forefootWidth) {
    const place = standing(
      facts.forefootWidth.n,
      peerValues("shoe", (f) => f.forefootWidth?.n ?? null),
      { most: "roomiest", more: "Roomier", least: "snuggest", less: "Snugger", noun: "shoes measured the same way", near: NOISE.shoeFit },
    );
    const tag = place?.side === "high" ? "Roomier forefoot" : place?.side === "low" ? "Snugger forefoot" : null;
    if (product.wideVariant) extras.unshift("This listing is the wide version.");
    return {
      value: `${trim(facts.forefootWidth.n)} mm`,
      basis: "Inside width at the ball of the foot, in the lab's test shoe",
      plain: `${place ? `${place.text}. ` : ""}More width here means more room for the widest part of your foot. It describes one test size, so your size may differ a little.`,
      tag: product.wideVariant ? "Wide version" : tag,
      extras,
      source: facts.forefootWidth.source,
    };
  }
  if (facts.otherWidth) {
    return {
      value: facts.otherWidth.value.split(";")[0].trim(),
      basis: facts.otherWidth.label,
      plain: "This was measured in a different test shoe, so it can't be ranked against the lab widths on other shoes. Use it as a rough guide and try it on.",
      tag: product.wideVariant ? "Wide version" : null,
      extras: [...(product.wideVariant ? ["This listing is the wide version."] : []), ...extras],
      source: facts.otherWidth.source,
    };
  }
  if (product.wideVariant) {
    return {
      value: "Wide version",
      basis: null,
      plain: "This listing is the wide version, cut with extra room for wider feet. Its exact inside width isn't measured here.",
      tag: "Wide version",
      extras,
      source: null,
    };
  }
  return null;
}

function cushionReading(facts: BuyerFacts): Reading | null {
  if (!facts.cushioning) return null;
  const heel = facts.cushioning.where === "heel";
  return {
    value: heel ? "Heel" : "Forefoot",
    basis: "Where the extra cushioning unit sits, per the brand",
    plain: heel
      ? "The extra cushioning sits under your heel, so landings and stops feel softer at the back of the foot."
      : "The extra cushioning sits under the ball of your foot, where you push off, so it can feel springier when you move forward and split-step.",
    tag: heel ? "Heel cushioning" : "Forefoot cushioning",
    extras: [],
    source: facts.cushioning.source,
  };
}

function shoeWeightReading(facts: BuyerFacts): Reading | null {
  if (!facts.weight) return null;
  const place = standing(
    facts.weight.n,
    peerValues("shoe", (f) => f.weight?.n ?? null),
    { most: "heaviest", more: "Heavier", least: "lightest", less: "Lighter", noun: "shoes weighed in the lab", near: NOISE.shoeWeight },
  );
  return {
    value: `${trim(facts.weight.n)} g (${oz(facts.weight.n)} oz)`,
    basis: "One shoe in the lab's test size",
    plain: `${place ? `${place.text}. ` : ""}Weighed as one shoe in a single test size, so yours will be a little lighter or heavier by size.`,
    tag: place?.side === "low" ? "Lighter shoe" : place?.side === "high" ? "Heavier shoe" : null,
    extras: [],
    source: facts.weight.source,
  };
}

function courtReading(product: Product): Reading | null {
  if (!product.surface) return null;
  const clay = product.surface === "clay";
  const courtRe = clay ? /clay/i : /hard[- ]?court/i;
  const source =
    product.specs.find((sp) => courtRe.test(`${sp.label} ${sp.value}`))?.source ??
    product.sources.find((src) => courtRe.test(`${src.label} ${src.url}`)) ??
    null;
  return {
    value: clay ? "Clay court" : "Hard court",
    basis: source ? "The court type this version is listed for" : "Court type in our catalog",
    plain: clay
      ? "Made for clay. Clay soles are meant to grip and slide on loose clay, and they wear faster on hard courts."
      : "Made for hard courts, the most common surface in the U.S. Hard-court soles are built to grip and hold up on rough concrete and acrylic.",
    tag: clay ? "Clay court" : "Hard court",
    extras: [],
    source,
  };
}

function headReading(facts: BuyerFacts): Reading | null {
  if (!facts.head) return null;
  const n = facts.head.n;
  const [tag, plain] =
    n <= 95
      ? ["Small head, precise", "A small head gives precise control, but the sweet spot is smaller, so off-center hits are punished more."]
      : n < 100
        ? ["Compact head, more control", "Slightly smaller than the 100 sq in standard. It's a bit more precise and controlled, with a slightly smaller sweet spot."]
        : n <= 101
          ? ["Standard head, forgiving", "The most common size for club players. It has a generous sweet spot and gives easy depth without feeling oversized."]
          : n <= 107
            ? ["Bigger head, more forgiving", "Bigger than the 100 sq in standard. It gives more forgiveness and free power on off-center hits."]
            : ["Oversize head", "An oversize head gives the most forgiveness and easy power, at the cost of some precision."];
  return {
    value: `${trim(n)} sq in`,
    basis: `Head size (${Math.round(n * 6.4516)} cm²)`,
    plain,
    tag,
    extras: [],
    source: facts.head.source,
  };
}

/** Unstrung adult frames under this read as light, over the heavy mark as heavy. */
const LIGHT_FRAME_G = 285;
const HEAVY_FRAME_G = 312;

function racquetWeightReading(facts: BuyerFacts): Reading | null {
  if (!facts.weight) return null;
  const { n, basis } = facts.weight;
  const value = `${trim(n)} g (${oz(n)} oz)`;
  if (basis === "strung") {
    return {
      value,
      basis: "Weighed strung, in a retailer's test",
      plain: "Strings add weight, so compare this only with other strung weights, not with the unstrung weights brands list.",
      tag: null,
      extras: [],
      source: facts.weight.source,
    };
  }
  const place = standing(
    n,
    peerValues("racquet", (f) => (f.weight?.basis === "unstrung" ? f.weight.n : null)),
    {
      most: "heaviest",
      more: "Heavier",
      least: "lightest",
      less: "Lighter",
      noun: "racquets with a listed unstrung weight",
      near: NOISE.racquetWeight,
    },
  );
  // Tags use fixed bands, not this catalog's spread, so "light" means light for any adult frame.
  const tag = n < LIGHT_FRAME_G ? "Light frame" : n > HEAVY_FRAME_G ? "Heavy frame" : null;
  return {
    value,
    basis: "Unstrung weight, as listed",
    plain: `${place ? `${place.text}. ` : ""}This is the frame without strings. Strings add roughly 15 to 20 g, so it will play a little heavier.`,
    tag,
    extras: [],
    source: facts.weight.source,
  };
}

/**
 * open: 16×18 and other open patterns. standard: 16×19, the most common.
 * tighter: 16×20. dense: 18 or more main strings.
 */
export type PatternStyle = "open" | "standard" | "tighter" | "dense";

export function patternStyle(mains: number, crosses: number): PatternStyle {
  if (mains >= 18) return "dense";
  if (crosses <= 18) return "open";
  if (crosses === 19) return "standard";
  return "tighter";
}

const PATTERN_RANK: Record<PatternStyle, number> = { open: 0, standard: 1, tighter: 2, dense: 3 };

function patternReading(facts: BuyerFacts): Reading | null {
  if (!facts.pattern) return null;
  const { mains, crosses } = facts.pattern;
  const style = patternStyle(mains, crosses);
  const [tag, plain]: [string | null, string] =
    style === "open"
      ? ["Spin-friendly pattern", `${mains}×${crosses} is more open than the common 16×19. The strings move and grip the ball more, so spin and easy power come more naturally.`]
      : style === "standard"
        ? [null, `${mains}×${crosses} is the most common pattern: a middle ground between spin and control.`]
        : style === "tighter"
          ? ["A touch more control", `${mains}×${crosses} is slightly denser than the common 16×19. That gives a touch more control and a flatter launch, and it's still fine for spin.`]
          : ["Control pattern", `${mains}×${crosses} is a dense pattern. It gives a flatter, more controlled ball, and strings tend to last longer. Spin takes more effort.`];
  return {
    value: `${mains}×${crosses}`,
    basis: "String pattern (main strings × cross strings)",
    plain,
    tag,
    extras: [],
    source: facts.pattern.source,
  };
}

/** Even balance on a standard 27 in (686 mm) frame. One balance point is 1/8 in, 3.175 mm. */
const EVEN_BALANCE_MM = 343;

function balanceReading(facts: BuyerFacts): Reading | null {
  if (!facts.balance) return null;
  const n = facts.balance.n;
  const points = Math.round((EVEN_BALANCE_MM - n) / 3.175);
  const headLight = points > 0;
  const caveat =
    facts.balance.basis === "unstrung"
      ? " That's measured without strings. Strings add weight in the head, so strung it usually plays about 2 to 3 points less head-light."
      : " The source doesn't say if this is strung or unstrung. An unstrung figure plays a little more head-heavy once strung.";
  const plain =
    (points === 0
      ? "That's close to even balance on a standard-length frame. It's a middle ground between quick handling and power."
      : headLight
        ? `On a standard 27 in frame, that's about ${points} points head-light. The weight sits toward your hand, so it feels quicker to swing and move at the net.`
        : `On a standard 27 in frame, that's about ${-points} points head-heavy. More weight in the head adds power and stability but feels slower to swing.`) + caveat;
  return {
    value: `${trim(n)} mm`,
    basis: `Balance point from the butt${facts.balance.basis === "unstrung" ? ", unstrung" : ""}`,
    plain,
    tag: points === 0 ? "Even balance" : headLight ? "Head-light" : "Head-heavy",
    extras: [],
    source: facts.balance.source,
  };
}

function priceReading(product: Product, facts: BuyerFacts): Reading | null {
  if (!facts.price) return null;
  const pool = product.category === "shoe" ? comparableShoes() : comparableRacquets();
  const place = standing(
    facts.price.usd,
    pool.map((p) => p.priceUsd).filter((n): n is number => n !== null),
    {
      most: "priciest",
      more: "Pricier",
      least: "least expensive",
      less: "Less expensive",
      noun: `${product.category === "shoe" ? "shoes" : "racquets"} with a recorded price`,
      near: 5,
    },
  );
  return {
    value: `$${facts.price.usd}`,
    basis: facts.price.checkedOn ? `U.S. price, checked ${formatDate(facts.price.checkedOn)}` : "U.S. price, date not recorded",
    plain: `${place ? `${place.text}. ` : ""}Check the retailer for today's price.`,
    tag: null,
    extras: [],
    source: facts.price.source,
  };
}

export function reading(product: Product, key: FeatureKey, facts = buyerFacts(product)): Reading | null {
  if (product.category === "shoe") {
    switch (key) {
      case "fit":
        return fitReading(product, facts);
      case "cushion":
        return cushionReading(facts);
      case "weight":
        return shoeWeightReading(facts);
      case "court":
        return courtReading(product);
      case "price":
        return priceReading(product, facts);
      default:
        return null;
    }
  }
  if (product.category === "racquet") {
    switch (key) {
      case "head":
        return headReading(facts);
      case "weight":
        return racquetWeightReading(facts);
      case "pattern":
        return patternReading(facts);
      case "balance":
        return balanceReading(facts);
      case "price":
        return priceReading(product, facts);
      default:
        return null;
    }
  }
  return null;
}

/** Every buyer question for this product, answered or marked as not recorded yet. */
export function featureGuide(product: Product): FeatureRow[] {
  const facts = buyerFacts(product);
  return featureDefs(product.category)
    .map((feature) => ({ feature, reading: reading(product, feature.key, facts) }))
    .filter((row) => row.reading || !row.feature.hideWhenMissing);
}

/** Short labels for the top of a product page or a catalogue card. */
export function glanceTags(product: Product, limit = 4): string[] {
  return featureGuide(product)
    .map((row) => row.reading?.tag)
    .filter((tag): tag is string => Boolean(tag))
    .slice(0, limit);
}

/* Side by side ----------------------------------------------------------- */

/** "Same", a real difference, measured too differently to compare, or missing for at least one model. */
export type VerdictKind = "same" | "different" | "apart" | "unknown";

export type CompareRow = {
  feature: FeatureDef;
  readings: (Reading | null)[];
  kind: VerdictKind;
  /** One plain sentence on the difference, or why it can't be called. */
  verdict: string;
  /** A short label per model where it stands out, e.g. "More room". Null when it doesn't. */
  badges: (string | null)[];
};

type NumericSpec = {
  pick: (f: BuyerFacts) => { n: number; basis: string } | null;
  /** Differences at or below this read as "about the same". */
  same: number;
  unit: (n: number) => string;
  high: string;
  low: string;
  /** "The X is 3.3 mm roomier" */
  sentence: (leader: string, other: string, diff: string) => string;
};

const NUMERIC: Partial<Record<`${"shoe" | "racquet"}:${FeatureKey}`, NumericSpec>> = {
  "shoe:fit": {
    pick: (f) => (f.forefootWidth ? { n: f.forefootWidth.n, basis: "lab" } : null),
    same: NOISE.shoeFit,
    unit: (n) => `${trim(n)} mm`,
    high: "More room",
    low: "Snugger",
    sentence: (leader, other, diff) => `The ${leader} is ${diff} roomier at the ball of the foot than the ${other} in the lab's test shoes.`,
  },
  "shoe:weight": {
    pick: (f) => f.weight,
    same: NOISE.shoeWeight,
    unit: (n) => `${trim(n)} g`,
    high: "Heavier",
    low: "Lighter",
    sentence: (leader, other, diff) => `The ${leader} is ${diff} lighter than the ${other} in the lab's test size.`,
  },
  "racquet:head": {
    pick: (f) => (f.head ? { n: f.head.n, basis: "head" } : null),
    same: NOISE.racquetHead,
    unit: (n) => `${trim(n)} sq in`,
    high: "More forgiving",
    low: "More precise",
    sentence: (leader, other, diff) => `The ${leader} has ${diff} more hitting area than the ${other}, so it's a little more forgiving. The ${other} is a little more precise.`,
  },
  "racquet:weight": {
    pick: (f) => f.weight,
    same: NOISE.racquetWeight,
    unit: (n) => `${trim(n)} g`,
    high: "Heavier",
    low: "Lighter",
    sentence: (leader, other, diff) =>
      `The ${leader} is ${diff} lighter than the ${other}, as listed. Weight alone doesn't settle how a frame swings; balance and swingweight matter too, so demo both.`,
  },
  "racquet:balance": {
    pick: (f) => (f.balance ? { n: f.balance.n, basis: f.balance.basis } : null),
    same: 3,
    unit: (n) => `${trim(n)} mm`,
    high: "More head weight",
    low: "Quicker in hand",
    sentence: (leader, other, diff) => `The ${leader}'s balance sits ${diff} closer to the handle, so it should feel quicker in the hand than the ${other}.`,
  },
  "shoe:price": {
    pick: (f) => (f.price ? { n: f.price.usd, basis: "usd" } : null),
    same: 1,
    unit: (n) => `$${trim(n)}`,
    high: "Pricier",
    low: "Cheaper",
    sentence: (leader, other, diff) => `The ${leader} costs ${diff} less than the ${other} at the prices we checked.`,
  },
  "racquet:price": {
    pick: (f) => (f.price ? { n: f.price.usd, basis: "usd" } : null),
    same: 1,
    unit: (n) => `$${trim(n)}`,
    high: "Pricier",
    low: "Cheaper",
    sentence: (leader, other, diff) => `The ${leader} costs ${diff} less than the ${other} at the prices we checked.`,
  },
};

/** A model's name in a comparison: the name, plus the line when two models share a name. */
export function columnName(product: Product, models: Product[]): string {
  return models.filter((m) => m.name === product.name).length > 1 && product.line
    ? `${product.name} (${product.line})`
    : product.name;
}

const shortNames = (models: Product[]) => models.map((p) => columnName(p, models));

function missingVerdict(missing: string[], total: number): string {
  return missing.length === total
    ? `Not recorded for ${total === 2 ? "either" : "any"} of these yet.`
    : `Not recorded for the ${listJoin(missing)} yet.`;
}

const listJoin = (items: string[]) =>
  items.length <= 1 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;

function numericRow(
  feature: FeatureDef,
  spec: NumericSpec,
  models: Product[],
  facts: BuyerFacts[],
  readings: (Reading | null)[],
): CompareRow {
  const names = shortNames(models);
  const picked = facts.map(spec.pick);
  const blank = models.map(() => null);
  // Missing means nothing is shown for that model. A shown value that can't be
  // ranked (a width from a different test shoe) is "measured differently" instead.
  const missing = names.filter((_, i) => !readings[i]);
  if (missing.length) {
    return {
      feature,
      readings,
      kind: "unknown",
      verdict: missingVerdict(missing, models.length),
      badges: blank,
    };
  }
  if (picked.some((v) => !v)) {
    const unmeasured = feature.key === "fit" ? names.filter((_, i) => !picked[i] && !facts[i].otherWidth) : [];
    return {
      feature,
      readings,
      kind: "apart",
      verdict: unmeasured.length
        ? `No measured width for the ${listJoin(unmeasured)} yet, so these can't be compared directly.`
        : "These were measured in different ways, so the numbers can't be compared directly.",
      badges: blank,
    };
  }
  const values = picked as { n: number; basis: string }[];
  if (new Set(values.map((v) => v.basis)).size > 1) {
    return {
      feature,
      readings,
      kind: "apart",
      verdict:
        feature.key === "weight" && models[0].category === "racquet"
          ? models.length > 2
            ? "Some of these weights are strung and some are unstrung. Strings add weight, so these numbers can't be compared directly."
            : "One weight is strung and one is unstrung. Strings add weight, so these numbers can't be compared directly."
          : "These were measured in different ways, so the numbers can't be compared directly.",
      badges: blank,
    };
  }
  const nums = values.map((v) => v.n);
  const max = Math.max(...nums);
  const min = Math.min(...nums);
  if (max - min <= spec.same) {
    return {
      feature,
      readings,
      kind: "same",
      verdict:
        max === min
          ? `${models.length > 2 ? "All are" : "Both are"} ${spec.unit(max)}.`
          : `About the same: only ${spec.unit(max - min)} apart.`,
      badges: blank,
    };
  }
  const badges = nums.map((n) => (n === max ? spec.high : n === min ? spec.low : null));
  const dates = new Set(facts.map((f) => f.price?.checkedOn ?? "unknown"));
  const dateNote = feature.key === "price" && dates.size > 1 ? " The prices were checked on different days." : "";
  if (models.length === 2) {
    // The sentence names the model that leads in the direction buyers usually want.
    const wantsLow = ["shoe:weight", "racquet:weight", "racquet:balance", "shoe:price", "racquet:price"].includes(
      `${models[0].category}:${feature.key}`,
    );
    const lead = wantsLow ? (nums[0] < nums[1] ? 0 : 1) : nums[0] > nums[1] ? 0 : 1;
    return {
      feature,
      readings,
      kind: "different",
      verdict: spec.sentence(names[lead], names[1 - lead], spec.unit(max - min)) + dateNote,
      badges,
    };
  }
  const top = names.filter((_, i) => nums[i] === max);
  const bottom = names.filter((_, i) => nums[i] === min);
  return {
    feature,
    readings,
    kind: "different",
    verdict: `${spec.high}: the ${listJoin(top)} (${spec.unit(max)}). ${spec.low}: the ${listJoin(bottom)} (${spec.unit(min)}).${dateNote}`,
    badges,
  };
}

function categoricalRow(feature: FeatureDef, models: Product[], readings: (Reading | null)[]): CompareRow {
  const names = shortNames(models);
  const blank = models.map(() => null);
  const missing = names.filter((_, i) => !readings[i]);
  if (missing.length) {
    return {
      feature,
      readings,
      kind: "unknown",
      verdict: missingVerdict(missing, models.length),
      badges: blank,
    };
  }
  const values = readings.map((r) => r!.value);
  if (new Set(values).size === 1) {
    return {
      feature,
      readings,
      kind: "same",
      verdict: `${models.length > 2 ? "All" : "Both"}: ${values[0].toLowerCase()}.`,
      badges: blank,
    };
  }
  if (feature.key === "pattern") {
    const styles = models.map((p) => {
      const pattern = buyerFacts(p).pattern!;
      return patternStyle(pattern.mains, pattern.crosses);
    });
    const ranks = styles.map((style) => PATTERN_RANK[style]);
    const least = Math.min(...ranks);
    const most = Math.max(...ranks);
    const all = models.length > 2 ? "all" : "both";
    if (least === most) {
      return {
        feature,
        readings,
        kind: "same",
        verdict: `Different numbers, but ${all} are the same style of pattern.`,
        badges: blank,
      };
    }
    const opener = names.filter((_, i) => ranks[i] === least);
    const denser = names.filter((_, i) => ranks[i] === most);
    const verb = (list: string[], one: string, many: string) => (list.length > 1 ? many : one);
    if (most - least < 2) {
      // One step apart, like 16×19 against 16×20: real, but too small to call spin against control.
      return {
        feature,
        readings,
        kind: "different",
        verdict: `Close. The ${listJoin(denser)} ${verb(denser, "has", "have")} a slightly denser pattern than the ${listJoin(opener)}, for a touch more control. It's a small difference.`,
        badges: blank,
      };
    }
    const badges = ranks.map((r) => (r === least ? "More spin" : r === most ? "More control" : null));
    return {
      feature,
      readings,
      kind: "different",
      verdict: `The ${listJoin(opener)} ${verb(opener, "has", "have")} the more open pattern, for easier spin. The ${listJoin(denser)} ${verb(denser, "is", "are")} denser, for a flatter, more controlled ball.`,
      badges,
    };
  }
  if (feature.key === "cushion") {
    const badges = readings.map((r) => (r!.value === "Heel" ? "Softer landings" : "Springier push-off"));
    return {
      feature,
      readings,
      kind: "different",
      verdict: "Neither is better. It depends on where you want the softness: under the heel for landings, or under the ball of the foot for push-offs.",
      badges,
    };
  }
  if (feature.key === "court") {
    return {
      feature,
      readings,
      kind: "different",
      verdict: "These are made for different courts. Pick the one that matches the surface you play on most.",
      badges: readings.map((r) => r!.value),
    };
  }
  return { feature, readings, kind: "different", verdict: "These differ.", badges: blank };
}

/** The side-by-side rows for two or three models of the same category. */
export function compareFeatures(models: Product[]): CompareRow[] {
  if (models.length < 2) return [];
  const category = models[0].category;
  if (category !== "shoe" && category !== "racquet") return [];
  const facts = models.map(buyerFacts);
  return featureDefs(category)
    .map((feature) => {
      const readings = models.map((p, i) => reading(p, feature.key, facts[i]));
      if (feature.hideWhenMissing && readings.every((r) => !r)) return null;
      const spec = NUMERIC[`${category}:${feature.key}`];
      return spec ? numericRow(feature, spec, models, facts, readings) : categoricalRow(feature, models, readings);
    })
    .filter((row): row is CompareRow => row !== null);
}

/** Reasons a buyer might pick each model, from where it stands out. */
const REASONS: Record<string, string> = {
  "More room": "more room at the ball of the foot",
  Snugger: "a narrower fit at the ball of the foot (suits narrower feet)",
  "Softer landings": "softer heel landings",
  "Springier push-off": "a springier push-off",
  "More forgiving": "a bigger sweet spot",
  "More precise": "more precision",
  "Quicker in hand": "quicker handling",
  "More head weight": "more power from the head",
  "More spin": "easier spin",
  "More control": "a flatter, more controlled ball",
  Cheaper: "a lower price",
  "Hard court": "a hard-court sole",
  "Clay court": "a clay-court sole",
};

export type Choice = {
  product: Product;
  /** e.g. ["more room at the ball of the foot", "a lower price"]. */
  reasons: string[];
  /** The editorial "worth a try for" line, when one has been reviewed. */
  suits: string | null;
};

/** Badges whose reason depends on what is being compared. */
const CATEGORY_REASONS: Partial<Record<Product["category"], Record<string, string>>> = {
  shoe: { Lighter: "a lighter shoe" },
  // Static weight alone doesn't settle swing feel, so the reason stays a plain fact.
  racquet: { Lighter: "a lighter listed weight", Heavier: "a heavier listed weight" },
};

export function chooseIf(models: Product[], rows = compareFeatures(models)): Choice[] {
  const reasons = { ...REASONS, ...CATEGORY_REASONS[models[0]?.category] };
  return models.map((product, i) => ({
    product,
    reasons: rows
      .map((row) => row.badges[i])
      .filter((badge): badge is string => Boolean(badge && reasons[badge]))
      .map((badge) => reasons[badge]),
    suits: gearBriefs[product.slug]?.suits ?? null,
  }));
}

/** Which side-by-side feature answers a guide row, by the row's label. */
const FEATURE_FOR_LABEL: [RegExp, FeatureKey][] = [
  [/price/i, "price"],
  [/weight|mass/i, "weight"],
  [/head size/i, "head"],
  [/string pattern/i, "pattern"],
  [/interior width at ball of foot/i, "fit"],
  [/air zoom|cushion/i, "cushion"],
];

/**
 * The guide's rows the side-by-side table doesn't already show. A row is
 * dropped only when the table has a value for every model on that feature,
 * so a gap in a product's own specs never hides the guide's measurement.
 */
export function guideRowFeature(label: string): FeatureKey | null {
  return FEATURE_FOR_LABEL.find(([re]) => re.test(label))?.[1] ?? null;
}

export function guideOnlyRows(comparison: Comparison, models: Product[]) {
  const table = compareFeatures(models);
  return comparison.rows.filter((row) => {
    const key = guideRowFeature(row.label);
    const shown = key && table.find((r) => r.feature.key === key);
    return !(shown && shown.readings.every(Boolean));
  });
}

/* Matchups ------------------------------------------------------------------ */

/**
 * Good models to compare this one with: the same category, ranked by how much
 * can be compared side by side and how close they are (same head size, same
 * court, same brand family).
 */
export function suggestedMatchups(product: Product, limit = 3): Product[] {
  if (product.category !== "shoe" && product.category !== "racquet") return [];
  const mine = buyerFacts(product);
  const curated = new Set(comparisonsFor(product.slug).flatMap((c) => c.productSlugs));
  const known = (f: BuyerFacts) =>
    [f.forefootWidth, f.weight, f.cushioning, f.head, f.pattern, f.price].filter(Boolean).length;
  return products
    .filter((p) => p.category === product.category && p.slug !== product.slug)
    .map((p) => {
      const f = buyerFacts(p);
      let score = known(f) * 2;
      if (curated.has(p.slug)) score += 6;
      if (gearBriefs[p.slug]) score += 3;
      if (p.brand === product.brand) score += 1;
      if (mine.head && f.head && mine.head.n === f.head.n) score += 2;
      if (product.surface && p.surface === product.surface) score += 1;
      if (product.line && p.line === product.line) score += 1;
      return { p, score };
    })
    .sort((a, b) => b.score - a.score || productLabel(a.p).localeCompare(productLabel(b.p)))
    .slice(0, limit)
    .map(({ p }) => p);
}
