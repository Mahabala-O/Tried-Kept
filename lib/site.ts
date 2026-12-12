/**
 * The public origin used in canonical links, the sitemap and robots.txt.
 * APP_URL wins when set (a custom domain). On Vercel, the project's production
 * domain is used, so preview deploys still point search engines at production.
 */
export function siteOrigin(): string {
  const vercel = process.env.VERCEL_PROJECT_PRODUCTION_URL;
  return new URL(process.env.APP_URL || (vercel ? `https://${vercel}` : "http://localhost:3000")).origin;
}
