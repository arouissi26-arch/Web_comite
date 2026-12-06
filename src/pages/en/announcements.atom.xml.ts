import { makeFeedResponse } from "../../lib/feed-response";

export async function GET({ site }: { site?: URL }) {
  return makeFeedResponse("en", "comunicats", "atom", site);
}
