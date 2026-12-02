import Link from "next/link";
import type { CSSProperties } from "react";
import MiniThumb from "@/components/MiniThumb";
import { ProductImage } from "@/components/MediaFrame";
import { OfferButtons, PriceSticker, SourceLink } from "@/components/ui";
import { chooseIf, columnName, compareFeatures, type CompareRow } from "@/lib/buyer-guide";
import { productLabel, type Product } from "@/lib/catalog";
import { gearBriefs } from "@/lib/editorial";
import { evidenceLabel } from "@/lib/discovery";
import type { EntryPoint } from "@/lib/affiliate";
import s from "./buyer.module.css";

const KIND_LABEL: Record<CompareRow["kind"], string> = {
  same: "Same",
  different: "Different",
  apart: "Measured differently",
  unknown: "Can't compare yet",
};

function ModelHead({ models }: { models: Product[] }) {
  return (
    <div className={s.modelHead} aria-hidden="true">
      {models.map((product) => (
        <span key={product.slug} className={s.modelHeadCell}>
          <MiniThumb product={product} />
          <span className={s.modelHeadName}>{columnName(product, models)}</span>
        </span>
      ))}
    </div>
  );
}

function FeatureRowView({ row, models }: { row: CompareRow; models: Product[] }) {
  return (
    <div className={s.row} data-kind={row.kind} role="group" aria-labelledby={`cmp-${row.feature.key}`}>
      <div className={s.rowHead}>
        <h3 id={`cmp-${row.feature.key}`} className={s.rowTitle}>
          {row.feature.title}
        </h3>
        <p className={s.rowWhy}>{row.feature.why}</p>
      </div>
      {models.map((product, i) => {
        const reading = row.readings[i];
        const badge = row.badges[i];
        return (
          <div key={product.slug} className={s.cell}>
            <span className="sr-only">{productLabel(product)}: </span>
            {reading ? (
              <>
                <span className={s.cellValue}>{reading.value}</span>
                {badge && <span className={s.badge}>{badge}</span>}
                {reading.basis && <span className={s.cellBasis}>{reading.basis}</span>}
              </>
            ) : (
              <span className={`${s.cellValue} ${s.cellMissing}`}>Not recorded</span>
            )}
          </div>
        );
      })}
      <p className={s.verdict} data-kind={row.kind}>
        <span className={s.verdictKind}>{KIND_LABEL[row.kind]}</span> {row.verdict}
      </p>
    </div>
  );
}

function TextRow({
  title,
  why,
  models,
  values,
}: {
  title: string;
  why?: string;
  models: Product[];
  values: (string | string[] | null)[];
}) {
  const id = `cmp-${title.toLowerCase().replace(/[^a-z]+/g, "-")}`;
  return (
    <div className={s.row} data-kind="text" role="group" aria-labelledby={id}>
      <div className={s.rowHead}>
        <h3 id={id} className={s.rowTitle}>
          {title}
        </h3>
        {why && <p className={s.rowWhy}>{why}</p>}
      </div>
      {models.map((product, i) => {
        const value = values[i];
        return (
          <div key={product.slug} className={`${s.cell} ${s.cellText}`}>
            <span className="sr-only">{productLabel(product)}: </span>
            {value === null ? (
              <span className={s.cellMissing}>Not reviewed yet</span>
            ) : Array.isArray(value) ? (
              <ul className={s.cellList}>
                {value.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            ) : (
              <span>{value}</span>
            )}
          </div>
        );
      })}
    </div>
  );
}

/** The models' pictures, names and dated prices, next to each other on every screen. */
export function PairHero({ models }: { models: Product[] }) {
  return (
    <div className={s.pairHero} style={{ "--cols": models.length } as CSSProperties}>
      {models.map((product, i) => (
        <div key={product.slug} className={s.pairSide} style={{ gridColumn: i + 1 }}>
          <p className={s.pairName}>
            <Link href={`/gear/${product.slug}`}>
              <span className={s.pairBrand}>{product.brand}</span> {product.name}
              {product.line ? ` (${product.line})` : ""}
            </Link>
          </p>
          <div className={s.pairPrice}>
            <PriceSticker product={product} short tilt={i % 2 === 0 ? "tilt-left" : "tilt-right"} />
          </div>
          <ProductImage product={product} ratio="1 / 1" eager />
        </div>
      ))}
      {models.length === 2 && (
        <span className={s.pairVs} aria-hidden="true">
          VS
        </span>
      )}
    </div>
  );
}

/** "Choose X if you want …", one column per model, side by side. */
export function ChooseIf({ models }: { models: Product[] }) {
  const rows = compareFeatures(models);
  const choices = chooseIf(models, rows);
  const matched = rows.filter((row) => row.kind === "same").map((row) => row.feature.title.toLowerCase());
  const allMatch = matched.length > 0 && !rows.some((row) => row.kind === "different");
  return (
    <section className="stack" aria-labelledby="choose-if">
      <h2 id="choose-if">The short answer</h2>
      <div className={s.choices} data-cols={models.length} style={{ "--cols": models.length } as CSSProperties}>
        {choices.map(({ product, reasons, suits }) => (
          <article key={product.slug} className={s.choice}>
            <h3 className={s.choiceTitle}>
              <span className={s.choiceLead}>Choose the</span> {columnName(product, models)}{" "}
              <span className={s.choiceLead}>if you want</span>
            </h3>
            {reasons.length > 0 ? (
              <ul className={s.choiceList}>
                {reasons.map((reason) => (
                  <li key={reason}>{reason}</li>
                ))}
              </ul>
            ) : allMatch ? (
              <p className={s.cellMissing}>
                It matches the other {models.length > 2 ? "models" : "model"} on what we could compare ({matched.join(", ")}). Let a {models[0].category === "shoe" ? "try-on" : "demo"} decide.
              </p>
            ) : (
              <p className={s.cellMissing}>Nothing recorded sets it apart yet.</p>
            )}
            {suits && (
              <p className={s.choiceSuits}>
                <strong>Reviewers say it suits:</strong> {suits}
              </p>
            )}
          </article>
        ))}
      </div>
    </section>
  );
}

/**
 * Two or three models in columns next to each other, on every screen size.
 * Each row says why the feature matters, labels where each model stands out,
 * and ends with one plain sentence on the difference.
 */
export function SideBySide({
  models,
  from,
  title = "Side by side",
}: {
  models: Product[];
  from: EntryPoint;
  title?: string;
}) {
  const all = compareFeatures(models);
  // Features nobody has a value for collapse into one line instead of a row of blanks.
  const rows = all.filter((row) => row.readings.some(Boolean));
  const blank = all.filter((row) => !row.readings.some(Boolean));
  const differences = rows.filter((row) => row.kind === "different").length;
  const sameCount = rows.filter((row) => row.kind === "same").length;
  const summary =
    differences > 0
      ? `${differences} clear ${differences === 1 ? "difference" : "differences"}${sameCount > 0 ? `, ${sameCount} the same` : ""}. Each row explains what the feature means on court.`
      : sameCount > 0
        ? `Matches on all ${sameCount} ${sameCount === 1 ? "feature" : "features"} we could compare. Each row explains what the feature means on court.`
        : `Too little is recorded to compare these yet.${rows.length > 0 ? " Each row shows what we have." : ""}`;
  const briefs = models.map((p) => gearBriefs[p.slug] ?? null);
  const isShoe = models[0]?.category === "shoe";
  return (
    <section
      className={s.compare}
      data-cols={models.length}
      aria-labelledby="side-by-side"
      style={{ "--cols": models.length } as CSSProperties}
    >
      <div className={s.compareTop}>
        <h2 id="side-by-side">{title}</h2>
        <p className="muted">{summary}</p>
        {sameCount > 0 && (
          <label className={s.toggle}>
            <input type="checkbox" className={s.onlyDiff} />
            <span>Hide rows that are the same</span>
          </label>
        )}
      </div>

      <div className={s.table}>
        <ModelHead models={models} />
        {rows.map((row) => (
          <FeatureRowView key={row.feature.key} row={row} models={models} />
        ))}
        {blank.length > 0 && (
          <p className={s.blankLine}>
            <strong>Not recorded for {models.length === 2 ? "either" : "any"} model yet:</strong>{" "}
            {blank.map((row) => row.feature.title.toLowerCase()).join(", ")}. Check{" "}
            {blank.length === 1 ? "it" : "these"} yourself in a {isShoe ? "try-on" : "demo"}.
          </p>
        )}
        {briefs.some(Boolean) && (
          <>
            <TextRow title="Strong suits" models={models} values={briefs.map((b) => b?.strengths ?? null)} />
            <TextRow title="Watch for" models={models} values={briefs.map((b) => b?.cautions ?? null)} />
            <TextRow
              title={isShoe ? "Your try-on check" : "Your demo check"}
              why={isShoe ? "What to test in the store before you buy." : "What to test on court before you buy."}
              models={models}
              values={briefs.map((b) => b?.tryThis ?? null)}
            />
            <TextRow
              title="How strong is the evidence?"
              models={models}
              values={models.map((p) => evidenceLabel(p.slug))}
            />
          </>
        )}
        <div className={s.row} data-kind="text" role="group" aria-labelledby="cmp-where">
          <div className={s.rowHead}>
            <h3 id="cmp-where" className={s.rowTitle}>
              Where to check
            </h3>
          </div>
          {models.map((product) => (
            <div key={product.slug} className={`${s.cell} ${s.cellText}`}>
              <span className="sr-only">{productLabel(product)}: </span>
              {product.offers.length > 0 ? (
                <OfferButtons product={product} from={from} />
              ) : (
                <span className={s.cellMissing}>No checked retailer link yet</span>
              )}
              <Link href={`/gear/${product.slug}`} className="small tap-link">
                Full details
              </Link>
            </div>
          ))}
        </div>
      </div>

      <details className={s.sourcesBox}>
        <summary>Where these numbers come from</summary>
        <ul>
          {rows.flatMap((row) =>
            row.readings.map((reading, i) =>
              reading?.source ? (
                <li key={`${row.feature.key}-${models[i].slug}`}>
                  <span className={s.sourceLabel}>
                    {row.feature.title}, {columnName(models[i], models)}
                  </span>
                  <SourceLink source={reading.source} standalone />
                </li>
              ) : null,
            ),
          )}
        </ul>
        <p className="small muted">
          The plain-language notes explain what each kind of number generally means for a player. They aren't
          test results. Where a model "stands out", that's measured only against models measured the same way.
        </p>
      </details>
    </section>
  );
}
