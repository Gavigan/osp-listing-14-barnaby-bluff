import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";

const html = await readFile(new URL("../index.html", import.meta.url), "utf8");
const anchors = [...html.matchAll(/<a\b[^>]*href=["']([^"']+)["']/gi)].map(match => match[1]);
for (const href of ["https://hggroupus.com/", "https://hggroupus.com/projects/bull-point/", "https://osprealestate.com/osp-construction", "https://osprealestate.com/about/", "https://billygavigan.com/developments/bull-point-plantation/"]) {
  assert.ok(anchors.includes(href), "Missing reciprocal destination: " + href);
}
const nodes = [...html.matchAll(/<script[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi)].flatMap(match => {
  const schema = JSON.parse(match[1]);
  return schema["@graph"] ?? [schema];
});
const listing = nodes.find(node => node["@type"] === "RealEstateListing");
assert.ok(listing, "Existing listing entity must remain.");
assert.match(html, /Old South Properties/);
assert.match(html, /controll?ing|control|subject to change/i);
assert.ok(listing.offers, "Existing offer entity must remain.");
assert.match(html, /Reported pending \(under contract\) in December 2026/);
console.log("Listing website network and status audit passed.");
