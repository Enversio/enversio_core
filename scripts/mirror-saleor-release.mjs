import { pathToFileURL } from "node:url";

const fork = "Enversio/enversio_core";
const upstream = "saleor/saleor";
const commit = /^[a-f0-9]{40}$/;

export function releaseTag(release) {
  if (release.draft !== false || release.prerelease !== false
      || !/^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/.test(release.tag_name ?? "")
      || release.html_url !== `https://github.com/${upstream}/releases/tag/${release.tag_name}`) {
    throw new Error("An official, published stable Saleor release is required");
  }
  return release.tag_name;
}

export async function mirrorRelease(api) {
  const tag = releaseTag(await api(`/repos/${upstream}/releases/latest`));
  let object = (await api(`/repos/${upstream}/git/ref/tags/${tag}`)).object;
  for (let depth = 0; object?.type === "tag" && depth < 5; depth++) {
    if (!commit.test(object.sha)) throw new Error("Invalid release tag object");
    object = (await api(`/repos/${upstream}/git/tags/${object.sha}`)).object;
  }
  if (object?.type !== "commit" || !commit.test(object.sha)) throw new Error("Release did not resolve to a commit");
  const sha = object.sha;
  const ref = `refs/heads/saleor/${tag}`;
  const existing = await api(`/repos/${fork}/git/ref/heads/saleor/${tag}`, { missing: true });
  if (existing) {
    if (existing.ref !== ref || existing.object?.type !== "commit" || existing.object.sha !== sha) {
      throw new Error("Existing release mirror differs; refusing to overwrite it");
    }
    return { tag, sha, ref, created: false };
  }
  const created = await api(`/repos/${fork}/git/refs`, { method: "POST", body: { ref, sha } });
  if (created.ref !== ref || created.object?.sha !== sha) throw new Error("Mirror creation was not confirmed");
  return { tag, sha, ref, created: true };
}

async function github(path, { method = "GET", body, missing = false } = {}) {
  if (!process.env.GH_TOKEN) throw new Error("A repository-scoped GitHub token is required");
  const response = await fetch(`https://api.github.com${path}`, {
    method, redirect: "error", signal: AbortSignal.timeout(30000),
    headers: { Authorization: `Bearer ${process.env.GH_TOKEN}`, Accept: "application/vnd.github+json", "Content-Type": "application/json" },
    ...(body ? { body: JSON.stringify(body) } : {})
  });
  if (missing && response.status === 404) return null;
  if (!response.ok) throw new Error(`GitHub request failed with HTTP ${response.status}`);
  return response.json();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  if (process.env.GITHUB_REPOSITORY !== fork) throw new Error("Only the Enversio Core fork may mirror releases");
  console.log(JSON.stringify(await mirrorRelease(github)));
}
