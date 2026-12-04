import assert from "node:assert/strict";
import test from "node:test";
import { mirrorRelease, releaseTag } from "./mirror-saleor-release.mjs";

const sha = "a".repeat(40);
const release = { tag_name: "3.23.51", draft: false, prerelease: false,
  html_url: "https://github.com/saleor/saleor/releases/tag/3.23.51" };

function fixture(existing = null, annotated = false) {
  const writes = [];
  return { writes, api: async (path, options = {}) => {
    if (path.endsWith("/releases/latest")) return release;
    if (path.includes("/git/ref/tags/")) return { object: { type: annotated ? "tag" : "commit", sha } };
    if (path.includes("/git/tags/")) return { object: { type: "commit", sha } };
    if (options.method === "POST") { writes.push(options.body); return { ...options.body, object: { sha } }; }
    return existing;
  } };
}

test("only a numeric official stable release can be mirrored", () => {
  assert.equal(releaseTag(release), "3.23.51");
  for (const change of [{ draft: true }, { prerelease: true }, { tag_name: "3.24.0-a.0" },
    { tag_name: "../main" }, { html_url: "https://example.invalid/release" }]) {
    assert.throws(() => releaseTag({ ...release, ...change }), /official/);
  }
});

test("lightweight and annotated upstream tags create only an exact version branch", async () => {
  for (const annotated of [false, true]) {
    const { api, writes } = fixture(null, annotated);
    assert.deepEqual(await mirrorRelease(api), { tag: "3.23.51", sha, ref: "refs/heads/saleor/3.23.51", created: true });
    assert.deepEqual(writes, [{ ref: "refs/heads/saleor/3.23.51", sha }]);
  }
});

test("a matching branch is idempotent and a changed branch is never overwritten", async () => {
  const existing = { ref: "refs/heads/saleor/3.23.51", object: { type: "commit", sha } };
  const good = fixture(existing);
  assert.equal((await mirrorRelease(good.api)).created, false);
  assert.equal(good.writes.length, 0);
  const bad = fixture({ ...existing, object: { type: "commit", sha: "b".repeat(40) } });
  await assert.rejects(mirrorRelease(bad.api), /refusing to overwrite/);
  assert.equal(bad.writes.length, 0);
});
