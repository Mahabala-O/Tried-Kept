import { describe, expect, it } from "vitest";
import { comparisons, getProduct, products, type Product } from "@/lib/catalog";
import {
  buyerFacts,
  chooseIf,
  compareFeatures,
  featureGuide,
  glanceTags,
  guideOnlyRows,
  guideRowFeature,
  patternStyle,
  reading,
  suggestedMatchups,
} from "@/lib/buyer-guide";

const p = (slug: string): Product => {
  const product = getProduct(slug);
  if (!product) throw new Error(`missing ${slug}`);
  return product;
};
const row = (models: Product[], key: string) => compareFeatures(models).find((r) => r.feature.key === key)!;

describe("buyer facts", () => {
  it("reads lab widths, weights and cushioning from the sourced specs", () => {
    const facts = buyerFacts(p("nike-vapor-pro-3"));
    expect(facts.forefootWidth?.n).toBe(93.2);
    expect(facts.weight).toMatchObject({ n: 383, basis: "lab" });
    expect(facts.cushioning?.where).toBe("forefoot");
    expect(facts.price).toMatchObject({ usd: 135, checkedOn: "2026-11-18" });
  });

  it("keeps the strung or unstrung basis of every racquet weight", () => {
    expect(buyerFacts(p("wilson-blade-98-16x19-v10")).weight?.basis).toBe("strung");
    expect(buyerFacts(p("babolat-pure-drive-2025")).weight?.basis).toBe("unstrung");
    expect(buyerFacts(p("head-speed-sinner-2026")).weight?.basis).toBe("unstrung");
  });

  it("parses both string pattern spellings", () => {
    expect(buyerFacts(p("head-speed-sinner-2026")).pattern).toMatchObject({ mains: 16, crosses: 19 });
    expect(buyerFacts(p("tecnifibre-tfight-305s")).pattern).toMatchObject({ mains: 18, crosses: 19 });
  });

  it("does not rank a width taken in a different test shoe", () => {
    const facts = buyerFacts(p("new-balance-coco-cg2"));
    expect(facts.forefootWidth).toBeNull();
    expect(facts.otherWidth).not.toBeNull();
    expect(reading(p("new-balance-coco-cg2"), "fit")?.plain).toMatch(/can't be ranked/);
  });
});

describe("plain readings", () => {
  it("never invents a reading for a fact that is not recorded", () => {
    for (const product of products.filter((x) => x.category === "shoe" || x.category === "racquet")) {
      const facts = buyerFacts(product);
      for (const { feature, reading: r } of featureGuide(product)) {
        if (feature.key === "price") expect(Boolean(r)).toBe(product.priceUsd !== null);
        if (feature.key === "head") expect(Boolean(r)).toBe(Boolean(facts.head));
        if (feature.key === "pattern") expect(Boolean(r)).toBe(Boolean(facts.pattern));
        if (feature.key === "weight") expect(Boolean(r)).toBe(Boolean(facts.weight));
        if (feature.key === "cushion") expect(Boolean(r)).toBe(Boolean(facts.cushioning));
        if (r?.source) expect(r.source.url).toMatch(/^https:\/\//);
      }
    }
  });

  it("asks every shoe question, and hides racquet balance unless it is recorded", () => {
    expect(featureGuide(p("nike-zoom-nxt")).map((r) => r.feature.key)).toEqual(["fit", "cushion", "weight", "court", "price"]);
    expect(featureGuide(p("yonex-ezone-100")).map((r) => r.feature.key)).not.toContain("balance");
    expect(featureGuide(p("head-speed-sinner-2026")).map((r) => r.feature.key)).toContain("balance");
  });

  it("ranks a shoe only against shoes measured the same way", () => {
    expect(reading(p("asics-solution-speed-ff-4"), "fit")?.plain).toMatch(/^The roomiest of the \d+ shoes measured the same way/);
    expect(reading(p("nike-vapor-12"), "fit")?.plain).toMatch(/^The snuggest of the \d+ shoes/);
  });

  it("explains head sizes and patterns in buyer terms", () => {
    expect(reading(p("babolat-pure-drive-2025"), "head")?.tag).toBe("Standard head, forgiving");
    expect(reading(p("yonex-percept-97"), "head")?.tag).toBe("Compact head, more control");
    expect(patternStyle(16, 18)).toBe("open");
    expect(patternStyle(16, 19)).toBe("standard");
    expect(patternStyle(16, 20)).toBe("tighter");
    expect(patternStyle(18, 20)).toBe("dense");
    // 16×19 is the common middle ground, so it makes no spin claim.
    expect(reading(p("head-speed-mp-2026"), "pattern")?.tag).toBeNull();
  });

  it("turns the Speed Sinner's 324 mm balance into head-light points", () => {
    const plain = reading(p("head-speed-sinner-2026"), "balance")?.plain;
    expect(plain).toMatch(/about 6 points head-light/);
    expect(plain).toMatch(/without strings|strung or unstrung/);
  });

  it("does not rank a strung racquet weight against unstrung ones", () => {
    const r = reading(p("wilson-blade-98-16x19-v10"), "weight");
    expect(r?.tag).toBeNull();
    expect(r?.plain).toMatch(/only with other strung weights/);
  });

  it("gives at-a-glance tags only from recorded facts", () => {
    // 93.2 mm sits within 1 mm of the middle of the measured shoes, so it gets no fit tag.
    expect(glanceTags(p("nike-vapor-pro-3"))).toEqual(["Forefoot cushioning", "Hard court"]);
    expect(glanceTags(p("nike-vapor-12"))[0]).toBe("Snugger forefoot");
    expect(reading(p("nike-vapor-pro-3"), "fit")?.plain).toMatch(/^In the middle of the 4 shoes/);
    expect(glanceTags(p("nike-vapor-pro-2"))).toEqual([]);
  });

  it("tags racquet weight by fixed bands, not by small gaps in this catalog", () => {
    for (const slug of ["yonex-percept-97", "head-gravity-mp-2025", "babolat-pure-drive-2025"]) {
      expect(reading(p(slug), "weight")?.tag).toBeNull();
      expect(reading(p(slug), "weight")?.plain).not.toMatch(/heaviest|lightest/);
    }
  });

  it("gives the EZONE 98 (2025) its sourced frame specs", () => {
    const facts = buyerFacts(p("yonex-ezone-98-2025"));
    expect(facts.head?.n).toBe(98);
    expect(facts.weight).toMatchObject({ n: 305, basis: "unstrung" });
    expect(facts.pattern).toMatchObject({ mains: 16, crosses: 19 });
  });
});

describe("side by side", () => {
  const vapors = [p("nike-vapor-12"), p("nike-vapor-pro-3")];

  it("states the measured difference and labels both sides of each tradeoff", () => {
    const fit = row(vapors, "fit");
    expect(fit.kind).toBe("different");
    expect(fit.verdict).toBe("The Vapor Pro 3 is 3.3 mm roomier at the ball of the foot than the Vapor 12 in the lab's test shoes.");
    expect(fit.badges).toEqual(["Snugger", "More room"]);
    expect(row(vapors, "cushion").badges).toEqual(["Softer landings", "Springier push-off"]);
    expect(row(vapors, "price").verdict).toBe("The Vapor Pro 3 costs $45 less than the Vapor 12 at the prices we checked.");
  });

  it("calls a 7 g gap about the same", () => {
    const weight = row(vapors, "weight");
    expect(weight.kind).toBe("same");
    expect(weight.verdict).toBe("About the same: only 7 g apart.");
  });

  it("refuses to compare strung with unstrung weights", () => {
    const weight = row([p("tecnifibre-tfight-305s"), p("wilson-blade-98-16x19-v10")], "weight");
    expect(weight.kind).toBe("apart");
    expect(weight.badges).toEqual([null, null]);
  });

  it("marks a gap instead of comparing when one model has no value", () => {
    const fit = row([p("nike-vapor-12"), p("nike-zoom-nxt")], "fit");
    expect(fit.kind).toBe("unknown");
    expect(fit.verdict).toMatch(/Not recorded for the Zoom NXT yet\./);
  });

  it("explains spin against control between pattern styles", () => {
    const pattern = row([p("tecnifibre-tfight-305s"), p("head-radical-mp-2025")], "pattern");
    expect(pattern.badges).toEqual(["More control", "More spin"]);
  });

  it("calls one step of pattern density close, without a spin or control badge", () => {
    const pattern = row([p("yonex-ezone-98-2025"), p("babolat-pure-aero-98-gen9")], "pattern");
    expect(pattern.kind).toBe("different");
    expect(pattern.badges).toEqual([null, null]);
    expect(pattern.verdict).toMatch(/^Close\./);
  });

  it("treats small racquet gaps as the same and keeps weight claims factual", () => {
    const weight = row([p("babolat-pure-drive-2025"), p("babolat-pure-aero-98-gen9")], "weight");
    expect(weight.kind).toBe("same");
    expect(weight.badges).toEqual([null, null]);
    expect(row([p("yonex-percept-97"), p("head-radical-mp-2025")], "head").kind).toBe("same");
    expect(row([p("head-radical-mp-2025"), p("babolat-pure-drive-2025")], "head").kind).toBe("different");
    const heavy = row([p("yonex-percept-97"), p("head-gravity-mp-2025")], "weight");
    expect(heavy.badges).toEqual(["Heavier", "Lighter"]);
    expect(heavy.verdict).toMatch(/balance and swingweight/);
    const [percept, gravity] = chooseIf([p("yonex-percept-97"), p("head-gravity-mp-2025")]);
    expect(gravity.reasons).toContain("a lighter listed weight");
    expect([...percept.reasons, ...gravity.reasons].join(" ")).not.toMatch(/easier swing|stability/);
  });

  it("does not call a shown width unrecorded", () => {
    const fit = row([p("nike-vapor-12"), p("new-balance-coco-cg2")], "fit");
    expect(fit.kind).toBe("apart");
    expect(fit.verdict).not.toMatch(/Not recorded/);
  });

  it("notes when two prices were checked on different days", () => {
    const price = row([p("nike-vapor-12"), p("asics-solution-speed-ff-4")], "price");
    expect(price.verdict).toMatch(/checked on different days/);
  });

  it("works for three models", () => {
    const rows = compareFeatures([p("nike-vapor-12"), p("nike-vapor-pro-3"), p("asics-solution-speed-ff-4")]);
    const fit = rows.find((r) => r.feature.key === "fit")!;
    expect(fit.badges).toEqual(["Snugger", null, "More room"]);
    expect(fit.verdict).toMatch(/^More room: the Solution Speed FF 4/);
  });

  it("uses plural wording for three racquets", () => {
    const three = [p("babolat-pure-drive-2025"), p("head-speed-mp-2026"), p("head-gravity-mp-2025")];
    expect(row(three, "head").verdict).toBe("All are 100 sq in.");
    expect(row(three, "pattern").verdict).toMatch(/^Close\. The Gravity MP \(2025\) has a slightly denser pattern than the Pure Drive \(2025\) and Speed MP \(2026\)/);
  });

  it("builds a reason to choose each model from where it stands out", () => {
    const [v12, pro3] = chooseIf(vapors);
    expect(v12.reasons).toEqual(["a narrower fit at the ball of the foot (suits narrower feet)", "softer heel landings"]);
    expect(pro3.reasons).toEqual(["more room at the ball of the foot", "a springier push-off", "a lower price"]);
    expect(pro3.suits).toBeTruthy();
  });

  it("returns nothing for apparel or a single model", () => {
    expect(compareFeatures([p("nike-vapor-12")])).toEqual([]);
    const socks = products.filter((x) => x.category === "sock").slice(0, 2);
    expect(compareFeatures(socks)).toEqual([]);
  });
});

describe("curated guides", () => {
  it("never hides a guide row the side-by-side table can't show for every model", () => {
    for (const comparison of comparisons) {
      const models = comparison.productSlugs.map(p);
      const kept = guideOnlyRows(comparison, models);
      const table = compareFeatures(models);
      for (const guideRow of comparison.rows.filter((r) => !kept.includes(r))) {
        const shown = table.find((r) => r.feature.key === guideRowFeature(guideRow.label));
        expect(shown?.readings.every(Boolean), `${comparison.slug}: ${guideRow.label}`).toBe(true);
      }
    }
  });

  it("shows the EZONE 98 (2025) frame specs in its guide's table", () => {
    const ezone = comparisons.find((c) => c.slug === "ezone-98-2022-vs-2025") ?? comparisons.find((c) => c.productSlugs.includes("yonex-ezone-98-2025"))!;
    const table = compareFeatures(ezone.productSlugs.map(p));
    const i = ezone.productSlugs.indexOf("yonex-ezone-98-2025");
    for (const key of ["head", "weight", "pattern"]) {
      expect(table.find((r) => r.feature.key === key)?.readings[i]).toBeTruthy();
    }
  });
});

describe("matchups", () => {
  it("suggests the curated partner first, from the same category", () => {
    const picks = suggestedMatchups(p("nike-vapor-12"));
    expect(picks[0].slug).toBe("nike-vapor-pro-3");
    expect(picks.every((x) => x.category === "shoe" && x.slug !== "nike-vapor-12")).toBe(true);
  });
});
