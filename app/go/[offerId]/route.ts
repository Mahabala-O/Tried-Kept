import { NextResponse, type NextRequest } from "next/server";
import { buildOutboundUrl } from "@/lib/affiliate";
import { getOffer, type Offer } from "@/lib/catalog";

export const dynamic = "force-dynamic";

type Context = { params: Promise<{ offerId: string }> };

const HEADERS = { "X-Robots-Tag": "noindex", "Cache-Control": "no-store" };

function notFound() {
  return new NextResponse("Offer not found", { status: 404, headers: HEADERS });
}

/** The destination only ever comes from the catalog, never from the request. */
function redirectTo(offer: Offer) {
  return new NextResponse(null, {
    status: 302,
    headers: { ...HEADERS, Location: buildOutboundUrl(offer) },
  });
}

/** Sends the visitor on to the retailer. Nothing about the click is recorded. */
async function handle(_request: NextRequest, { params }: Context) {
  const { offerId } = await params;
  const found = getOffer(offerId);
  return found ? redirectTo(found.offer) : notFound();
}

export { handle as GET, handle as HEAD };
