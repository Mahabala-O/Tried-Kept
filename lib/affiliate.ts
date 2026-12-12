import { retailers, type Offer } from "./catalog";

/**
 * Wraps a retailer URL in the approved affiliate template, when one is set.
 * Example: AFFILIATE_TEMPLATE_NIKE="https://network.example/click?id=123&u={url}"
 * With no valid template the shopper still gets the plain retailer page.
 */
export function buildOutboundUrl(offer: Offer, env: Record<string, string | undefined> = process.env): string {
  const template = env[retailers[offer.retailerId].templateEnv];
  if (!template || !template.includes("{url}")) return offer.url;
  const wrapped = template.replace("{url}", encodeURIComponent(offer.url));
  try {
    return new URL(wrapped).protocol === "https:" ? wrapped : offer.url;
  } catch {
    return offer.url;
  }
}

/** The site link for a retailer offer. /go redirects to the retailer without recording anything. */
export function offerHref(offerId: string): string {
  return `/go/${encodeURIComponent(offerId)}`;
}
