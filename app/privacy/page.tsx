import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";
import styles from "./privacy.module.css";

export const metadata: Metadata = pageMetadata({
  title: "Privacy",
  description: "What Tried & Kept stores about you, how long it is kept and how to remove it.",
  path: "/privacy",
});

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 2.2, strokeLinecap: "round", strokeLinejoin: "round" } as const;

const EyeIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <path d="M2.5 12 Q12 3.5 21.5 12 Q12 20.5 2.5 12 Z" {...stroke} />
    <circle cx="12" cy="12" r="3.2" {...stroke} />
  </svg>
);

const LockIcon = (
  <svg viewBox="0 0 24 24" aria-hidden="true">
    <rect x="5" y="10.5" width="14" height="10" rx="2.5" {...stroke} />
    <path d="M8.5 10.5 V8 Q8.5 4 12 4 Q15.5 4 15.5 8 V10.5" {...stroke} />
  </svg>
);

export default function PrivacyPage() {
  return (
    <div className="wrap page">
      <div className={`${styles.hero} band-ink`}>
        <span className="eyebrow">Your data</span>
        <h1>Privacy</h1>
        <p className="lede">There are no accounts here. We don&apos;t ask who you are, and we don&apos;t keep a record of what you do.</p>
      </div>

      <div className={styles.split}>
        <section className={`card ${styles.who} ${styles.public}`} aria-labelledby="stored">
          <div className={styles.whoHead}>
            <span className={styles.icon}>{LockIcon}</span>
            <h2 id="stored">What we store about you</h2>
          </div>
          <p>
            Nothing. There is no sign-up, no login, no database of visitors and no tracking cookie. Your answers in Gear
            Match, Spec Rally and the calculators are worked out when you ask and then forgotten.
          </p>
        </section>

        <section className={`card ${styles.who} ${styles.private}`} aria-labelledby="retailers">
          <div className={styles.whoHead}>
            <span className={styles.icon}>{EyeIcon}</span>
            <h2 id="retailers">When you leave for a retailer</h2>
          </div>
          <p>
            A &ldquo;Check price at&rdquo; button sends you straight to the retailer. We don&apos;t record the click. Once
            you are on their site, the retailer&apos;s own privacy policy applies, and an affiliate link lets them tell
            that you came from here.
          </p>
        </section>
      </div>

      <div className={styles.body}>
        <section className="stack" aria-labelledby="other-data">
          <h2 id="other-data">Who else sees your visit</h2>
          <p>
            <strong>Our host.</strong> The site runs on Vercel. Like any web host, it handles your network address and
            browser type to deliver each page and can keep them briefly in its server logs.
          </p>
          <p>
            <strong>Pictures from other sites.</strong> Some product photos load straight from the brand&apos;s own site
            (for example Nike, ASICS, Yonex, HEAD or Babolat), and GIFs play through GIPHY&apos;s embed player
            (giphy.com). When they load, your browser contacts those sites, which can see your network address and
            browser type. We ask your browser not to send them the page you are on.
            GIPHY&apos;s player only loads once a clip is on screen, or when you tap Play clip if you have asked for less
            motion, and GIPHY&apos;s own privacy policy applies to it.
          </p>
        </section>

        <section className="callout" aria-labelledby="questions">
          <h2 id="questions">Earlier accounts</h2>
          <p className="small">
            Earlier versions of the site had accounts, lockers and player reports. Those features have been retired, and
            the site no longer collects any of that information. See <Link href="/disclosure">how we choose and label gear</Link> for how the site works now.
          </p>
        </section>
      </div>
    </div>
  );
}
