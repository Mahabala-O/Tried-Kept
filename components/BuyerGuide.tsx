import Link from "next/link";
import { SourceLink } from "@/components/ui";
import MiniThumb from "@/components/MiniThumb";
import { compareHref } from "@/lib/discovery";
import { featureGuide, glanceTags, suggestedMatchups, type FeatureRow } from "@/lib/buyer-guide";
import { productLabel, type Product } from "@/lib/catalog";
import s from "./buyer.module.css";

/** Short labels for the top of a product page. Renders nothing when no fact backs a label. */
export function GlanceTags({ product, label = "At a glance" }: { product: Product; label?: string }) {
  const tags = glanceTags(product);
  if (tags.length === 0) return null;
  return (
    <div className={s.glance}>
      <span className={s.glanceLabel}>{label}</span>
      <ul className={s.glanceList}>
        {tags.map((tag) => (
          <li key={tag} className={s.glanceTag}>
            {tag}
          </li>
        ))}
      </ul>
    </div>
  );
}

function FeatureCard({ row, id }: { row: FeatureRow; id: string }) {
  const { feature, reading } = row;
  return (
    <article className={`${s.featureCard} ${reading ? "" : s.featureMissing}`} aria-labelledby={id}>
      <span className={s.featureName}>{feature.title}</span>
      <h3 id={id} className={s.featureQuestion}>
        {feature.question}
      </h3>
      {reading ? (
        <>
          <p className={s.featureValue}>
            {reading.value}
            {reading.tag && reading.tag !== reading.value && <span className={s.featureTag}>{reading.tag}</span>}
          </p>
          {reading.basis && <p className={s.featureBasis}>{reading.basis}</p>}
          <p className={s.featurePlain}>{reading.plain}</p>
          {reading.extras.length > 0 && (
            <ul className={s.featureExtras}>
              {reading.extras.map((extra) => (
                <li key={extra}>{extra}</li>
              ))}
            </ul>
          )}
          {reading.source && <SourceLink source={reading.source} standalone />}
        </>
      ) : (
        <>
          <p className={`${s.featureValue} ${s.featureValueMissing}`}>Not recorded yet</p>
          <p className={s.featurePlain}>
            <strong>Check it yourself:</strong> {feature.tip}
          </p>
        </>
      )}
      <p className={s.featureWhy}>
        <strong>Why it matters:</strong> {feature.why}
      </p>
    </article>
  );
}

/** The buyer questions for a shoe or racquet, each answered in plain words from the recorded facts. */
export function FeatureGuide({ product }: { product: Product }) {
  const rows = featureGuide(product);
  if (rows.length === 0) return null;
  const known = rows.filter((row) => row.reading).length;
  const kind = product.category === "shoe" ? "shoe" : "racquet";
  return (
    <section className="stack-lg" aria-labelledby="buyer-questions">
      <div className={s.sectionHead}>
        <span className="eyebrow">In plain words</span>
        <h2 id="buyer-questions">What you'll want to know</h2>
        <p className="muted">
          The questions most players ask about a {kind}, answered from the facts we've recorded.
          {known < rows.length &&
            ` ${rows.length - known} of ${rows.length} ${rows.length - known === 1 ? "isn't" : "aren't"} recorded yet, so we say so instead of guessing.`}
        </p>
      </div>
      <div className={s.featureGrid}>
        {rows.map((row) => (
          <FeatureCard key={row.feature.key} row={row} id={`q-${row.feature.key}`} />
        ))}
      </div>
    </section>
  );
}

/** One-tap comparisons with the closest models in the catalogue. */
export function MatchupLinks({
  product,
  title = "Compare it with",
  headingLevel = 2,
}: {
  product: Product;
  title?: string;
  headingLevel?: 2 | 3;
}) {
  const picks = suggestedMatchups(product);
  if (picks.length === 0) return null;
  const Heading = headingLevel === 3 ? "h3" : "h2";
  return (
    <section className="stack" aria-labelledby={`matchups-${product.slug}`}>
      <Heading id={`matchups-${product.slug}`} className={s.matchupTitle}>
        {title}
      </Heading>
      <ul className={s.matchups}>
        {picks.map((other) => (
          <li key={other.slug}>
            <Link href={`${compareHref(product.slug, other.slug)}#comparison`} className={s.matchup}>
              <MiniThumb product={other} />
              <span className={s.matchupText}>
                <span className={s.matchupVs}>vs</span> {productLabel(other)}
              </span>
              <span aria-hidden="true" className={s.matchupArrow}>
                →
              </span>
            </Link>
          </li>
        ))}
      </ul>
      <Link href={`/gear/compare?left=${product.slug}`} className="small tap-link">
        Pick any other {product.category === "shoe" ? "shoe" : "racquet"} to compare
      </Link>
    </section>
  );
}
