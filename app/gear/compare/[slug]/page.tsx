import type { Metadata } from "next";
import Link from "next/link";
import type { CSSProperties } from "react";
import { notFound } from "next/navigation";
import MiniThumb from "@/components/MiniThumb";
import { ProductImage } from "@/components/MediaFrame";
import { ChooseIf, PairHero, SideBySide } from "@/components/SideBySide";
import { GapNote, SourceLink, SourceList } from "@/components/ui";
import { guideOnlyRows } from "@/lib/buyer-guide";
import {
  demoProgram,
  getComparison,
  getProduct,
  productLabel,
  type Comparison,
  type Product,
} from "@/lib/catalog";
import { comparisonModels } from "@/app/compare/_components/CompareCard";
import s from "@/app/compare/compare.module.css";
import { comparisonMetadata } from "@/lib/seo";
import PageSchema from "@/components/StructuredData";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const comparison = getComparison(slug);
  if (!comparison) return { title: "Comparison not found" };
  return comparisonMetadata(comparison);
}

function GuideDetails({ comparison, models }: { comparison: Comparison; models: Product[] }) {
  const rows = guideOnlyRows(comparison, models);
  if (rows.length === 0) return null;
  const sourced = rows.filter((row) => row.source || row.valueSources?.length);
  return (
    <section className="stack" aria-labelledby="guide-details">
      <h2 id="guide-details">More from this guide</h2>
      <dl
        className={`vs-grid ${s.vsGrid} ${models.length > 2 ? "vs-grid-3" : ""}`}
        style={{ "--vs-cols": models.length } as CSSProperties}
        aria-label={`${comparison.title}, more measurements`}
      >
        <div className={`vs-row vs-head ${s.stickyHead}`}>
          <dt className="vs-label">Model</dt>
          {models.map((product) => (
            <dd key={product.slug} className="vs-value">
              <span className={s.mini}>
                <MiniThumb product={product} />
                <span className={s.miniName}>{product.name}</span>
              </span>
            </dd>
          ))}
        </div>
        {rows.map((row) => (
          <div key={row.label} className="vs-row">
            <dt className="vs-label">{row.label}</dt>
            {row.values.map((value, i) => (
              <dd key={models[i]?.slug ?? i} className="vs-value">
                <span className="sr-only">{models[i]?.name}: </span>
                {value}
              </dd>
            ))}
          </div>
        ))}
      </dl>
      {sourced.length > 0 && (
        <details className={s.details}>
          <summary>Where these come from</summary>
          <ul>
            {sourced.map((row) => (
              <li key={row.label}>
                <span className={s.detailLabel}>{row.label}</span>
                {row.valueSources?.map((source) => (
                  <SourceLink key={source.url} source={source} standalone />
                ))}
                {row.source && <SourceLink source={row.source} standalone />}
              </li>
            ))}
          </ul>
        </details>
      )}
    </section>
  );
}

function Takeaway({ takeaway }: { takeaway: string | null }) {
  if (!takeaway) {
    return (
      <section className={`card ${s.open}`} aria-labelledby="takeaway">
        <h2 id="takeaway" className="sticker sticker-paper sticker-plain tilt-left">
          Still open
        </h2>
        <p>We don't have enough evidence yet to call this one. The side-by-side below shows what is recorded.</p>
      </section>
    );
  }
  return (
    <section className={`callout ${s.takeaway}`} aria-labelledby="takeaway">
      <h2 id="takeaway" className="sticker sticker-ink tilt-left">
        Our take
      </h2>
      <p className={s.takeawayText}>{takeaway}</p>
    </section>
  );
}

function Firsthand({ comparison }: { comparison: Comparison }) {
  return (
    <section className="stack" aria-labelledby="firsthand">
      <h2 id="firsthand">What players said</h2>
      <div className={s.replies}>
        {comparison.firsthand.map((reply) => {
          const product = getProduct(reply.productSlug);
          return (
            <article key={reply.productSlug} className={`card ${s.reply}`}>
              {product ? (
                <ProductImage product={product} ratio="1 / 1" className={s.replyHead}>
                  <div className="stack">
                    <span className="sticker sticker-cream sticker-sm sticker-plain tilt-left">Forum reply</span>
                    <h3 className={s.replyName}>
                      <Link href={`/gear/${product.slug}`}>{productLabel(product)}</Link>
                    </h3>
                  </div>
                </ProductImage>
              ) : (
                <h3 className={s.replyName}>{reply.productSlug}</h3>
              )}
              <p className={s.bubble}>{reply.learned}</p>
              <SourceLink source={reply.source} standalone />
            </article>
          );
        })}
      </div>
    </section>
  );
}

export default async function ComparisonPage({ params }: Props) {
  const { slug } = await params;
  const comparison = getComparison(slug);
  if (!comparison) notFound();

  const models = comparisonModels(comparison);

  return (
    <div className="wrap page">
      <PageSchema kind="comparison" slug={comparison.slug} />
      <div className={s.head}>
        <Link href="/gear/compare#guides" className="small tap-link">
          All comparison guides
        </Link>
        <span className="eyebrow">{comparison.title}</span>
        <h1 className={s.title}>{comparison.question}</h1>
      </div>

      <PairHero models={models} />

      <Takeaway takeaway={comparison.takeaway} />

      <ChooseIf models={models} />

      <SideBySide models={models} from="compare" />

      <GuideDetails comparison={comparison} models={models} />

      {comparison.gap && <GapNote>{comparison.gap}</GapNote>}

      {comparison.slug === "ezone-98-2022-vs-2025" && (
        <section className={`card ${s.demo}`} aria-labelledby="demo-first">
          <span className="sticker sticker-blue sticker-sm sticker-plain tilt-left">Tip</span>
          <h2 id="demo-first">Demo before you buy</h2>
          <p>{demoProgram.summary}</p>
          <SourceLink source={demoProgram.source} standalone />
        </section>
      )}

      {comparison.firsthand.length > 0 && <Firsthand comparison={comparison} />}

      <SourceList sources={comparison.sources} />
    </div>
  );
}
