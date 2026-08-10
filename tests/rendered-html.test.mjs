import assert from "node:assert/strict";
import { access, readFile } from "node:fs/promises";
import test from "node:test";
import { formatPaceInput, parsePaceInput } from "../app/pace-units.ts";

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
  assert.match(html, /<title>RUNGRY — Run\/Walk Calorie Burn Calculator<\/title>/i);
  assert.match(html, /Run and walk/);
  assert.match(html, /calorie burn calculator\./);
  assert.match(html, /RUNGRY calculates the missing/);
  assert.match(html, /Distance \+ time/);
  assert.match(html, /Total estimated energy for this workout/);
  assert.doesNotMatch(html, /default weight/i);
  assert.match(html, />357</);
  assert.doesNotMatch(html, /codex-preview|react-loading-skeleton/i);
});

test("keeps the product identity and calculation method in source", async () => {
  const [page, layout, packageJson] = await Promise.all([
    readFile(new URL("../app/page.tsx", import.meta.url), "utf8"),
    readFile(new URL("../app/layout.tsx", import.meta.url), "utf8"),
    readFile(new URL("../package.json", import.meta.url), "utf8"),
    access(new URL("../public/rungry-placeholder.png", import.meta.url)),
    access(new URL("../public/og.png", import.meta.url)),
  ]);

  assert.match(page, /RUNGRY uses your speed, incline, weight, workout time/);
  assert.match(page, /walking and running use different\s+calorie equations/i);
  assert.match(page, /<option value="min-km">min\/km<\/option>/);
  assert.match(page, /<option value="kmh">km\/h<\/option>/);
  assert.match(page, /<option value="mph">mph<\/option>/);
  assert.doesNotMatch(page, /default weight/i);
  assert.match(page, /0\.1 \* speedMetersMin \+ 1\.8 \* speedMetersMin \* grade \+ 3\.5/);
  assert.match(page, /0\.2 \* speedMetersMin \+ 0\.9 \* speedMetersMin \* grade \+ 3\.5/);
  assert.match(layout, /title: "RUNGRY/);
  assert.match(layout, /images: \[\{ url: "\/og\.png"/);
  assert.match(packageJson, /"name": "rungry-treadmill-calculator"/);
  assert.doesNotMatch(packageJson, /react-loading-skeleton/);
  assert.doesNotMatch(page, /_sites-preview|PaceBurn/);
});

test("treats min/km, km/h, and mph as equivalent pace inputs", () => {
  const expectedPace = 5;
  const equivalents = [
    parsePaceInput("5:00", "min-km"),
    parsePaceInput("12", "kmh"),
    parsePaceInput("7.45645", "mph"),
  ];

  for (const value of equivalents) {
    assert.ok(Math.abs(value - expectedPace) < 0.00001);
  }
});

test("formats pace and speed inputs and rejects invalid values", () => {
  const pace = 5 + 7 / 60;
  assert.equal(formatPaceInput(pace, "min-km"), "5:07");
  assert.equal(formatPaceInput(pace, "kmh"), "11.73");
  assert.equal(formatPaceInput(pace, "mph"), "7.29");
  assert.equal(parsePaceInput("5.5", "min-km"), 5.5);

  for (const value of ["", "0", "-1", "5:60", "5.5:30", "1:02:03", "Infinity"]) {
    assert.ok(Number.isNaN(parsePaceInput(value, "min-km")));
  }
});
