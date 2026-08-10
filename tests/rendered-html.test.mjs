import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";

async function render() {
  const workerUrl = new URL("../dist/server/index.js", import.meta.url);
  workerUrl.searchParams.set("test", `${process.pid}-${Date.now()}`);
  const { default: worker } = await import(workerUrl.href);

  return worker.fetch(
    new Request("http://localhost/", {
      headers: { accept: "text/html" },
    }),
    {
      ASSETS: {
        fetch: async () => new Response("Not found", { status: 404 }),
      },
    },
    {
      waitUntil() {},
      passThroughOnException() {},
    },
  );
}

test("server-renders the RUNGRY calculator", async () => {
  const response = await render();
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /^text\/html\b/i);

  const html = await response.text();
  assert.match(html, /<title>RUNGRY — Treadmill Calorie Calculator<\/title>/i);
  assert.match(html, /Precise treadmill metrics\./);
  assert.match(html, /Consistent calorie estimates\./);
  assert.match(html, /Distance \+ time/);
  assert.match(html, /Gross energy for the full workout/);
  assert.match(html, />357</);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("keeps the product identity and calculation method in source", async () => {
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    access(new URL("../public/rungry-placeholder.png", import.meta.url)),
  ]);

  assert.match(page, /RUNGRY uses the ACSM treadmill workload equations/);
  assert.match(page, /0\.1 \* speedMetersMin \+ 1\.8 \* speedMetersMin \* grade \+ 3\.5/);
  assert.match(page, /0\.2 \* speedMetersMin \+ 0\.9 \* speedMetersMin \* grade \+ 3\.5/);
  assert.match(layout, /title: "RUNGRY/);
  assert.match(packageJson, /"name": "rungry-treadmill-calculator"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  assert.doesNotMatch(page, /_sites-preview|PaceBurn/);
});
