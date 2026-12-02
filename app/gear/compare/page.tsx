import ComparisonPicker from "@/components/ComparisonPicker";
import { comparisonHref } from "@/lib/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import {
  comparisons,
  comparisonsFor,
  getProduct,
  products,
  productLabel,
  isComparable,
} from "@/lib/catalog";
import { comparablePair, compareHref } from "@/lib/discovery";
import { MatchupLinks } from "@/components/BuyerGuide";
import { columnName, suggestedMatchups } from "@/lib/buyer-guide";
import { ChooseIf, PairHero, SideBySide } from "@/components/SideBySide";
import { SourceList } from "@/components/ui";
import s from "@/components/journeys.module.css";
import { comparisonPickerMetadata } from "@/lib/seo";

export async function generateMetadata({
  searchParams,
}: {
  searchParams: Promise<{ left?: string; right?: string }>;
}): Promise<Metadata> {
  return comparisonPickerMetadata(await searchParams);
}

export default async function PickComparison({
  searchParams,
}: {
  searchParams: Promise<{ left?: string; right?: string }>;
}) {
  const { left = "", right = "" } = await searchParams;
  const pair = comparablePair(left, right);
  const leftOnly = !pair ? getProduct(left) : undefined;
  const curated = pair
    ? comparisonsFor(pair[0].slug).find((c) => c.productSlugs.includes(pair[1].slug))
    : null;
  const picker = (
    <ComparisonPicker
      key={`${left}:${right}`}
      models={products
        .filter((p) => isComparable(p.category))
        .map((p) => ({ slug: p.slug, label: productLabel(p), category: p.category }))}
      initialLeft={left}
      initialRight={right}
    />
  );

  if (pair) {
    const isShoe = pair[0].category === "shoe";
    return (
      <div className="wrap page">
        <div className="stack">
          <Link href="/gear/compare" className="small tap-link">
            Compare something else
          </Link>
          <span className="eyebrow">{isShoe ? "Shoes" : "Racquets"} · Side by side</span>
          <h1 id="comparison" tabIndex={-1}>
            {columnName(pair[0], pair)} vs {columnName(pair[1], pair)}
          </h1>
          <div className={s.pairActions}>
            <Link href={`${compareHref(pair[1].slug, pair[0].slug)}#comparison`} className="btn">
              Swap sides
            </Link>
            <details className={s.changePair}>
              <summary className="btn">Change models</summary>
              {picker}
            </details>
          </div>
        </div>

        <PairHero models={pair} />

        <ChooseIf models={pair} />

        <SideBySide models={pair} from="compare" />

        <div className="callout">
          <p className="small">
            {isShoe
              ? "Lab numbers describe one test size. Your size, width and sock can change the fit, and a hard-court review doesn't tell you how a shoe plays on clay. Try both on before you decide."
              : "Static weights and string patterns don't tell you everything about feel. Demo both with the same strings, tension and grip size, so the frame is the only thing that changes."}
          </p>
        </div>

        {curated && (
          <Link href={comparisonHref(curated.slug)} className="btn btn-primary">
            Read our full guide: {curated.title} →
          </Link>
        )}

        {pair.some((p) => suggestedMatchups(p).length > 0) && (
          <div className="stack">
            <h2>Other matchups</h2>
            <div className={s.grid}>
              {pair.map((p) => (
                <MatchupLinks key={p.slug} product={p} title={`More for the ${columnName(p, pair)}`} headingLevel={3} />
              ))}
            </div>
          </div>
        )}

        <SourceList sources={[...new Map([...pair[0].sources, ...pair[1].sources].map((x) => [x.url, x])).values()]} />
      </div>
    );
  }

  return (
    <div className="wrap page">
      <div className="stack">
        <Link href="/gear" className="tap-link">
          Back to catalogue
        </Link>
        <span className="eyebrow">Catalogue · Compare</span>
        <h1>Put two side by side.</h1>
        <p className="lede">
          Pick two shoes or two racquets. You'll see them next to each other, with what every difference means on
          court and which one suits what you want.
        </p>
      </div>
      {picker}
      {left && right && (
        <p role="status" className="callout">
          Choose two different shoes, or two different racquets.
        </p>
      )}
      {leftOnly && isComparable(leftOnly.category) && (
        <MatchupLinks product={leftOnly} title={`Popular matchups for the ${leftOnly.name}`} />
      )}
      <details id="guides" className="card stack">
        <summary className="tap-link">Browse {comparisons.length} in-depth comparison guides</summary>
        <ul className="stack">
          {comparisons.map((c) => (
            <li key={c.slug}>
              <Link className="tap-link" href={comparisonHref(c.slug)}>
                {c.title}
              </Link>
              <p className="small muted">{c.question}</p>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}
