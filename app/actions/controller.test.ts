import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { router } from "../router.ts";
import { routes } from "../routes.ts";

describe("root controller", () => {
  it("GET / renders static shell with DpadIsland", async () => {
    let response = await router.fetch(
      new URL(routes.home.href(), "http://localhost"),
    );

    assert.equal(response.status, 200);
    assert.match(response.headers.get("Content-Type") ?? "", /text\/html/);
    const html = await response.text();
    assert.match(html, /<html[\s>]/);
    assert.match(html, /untitled/);
    assert.match(html, /O‘zbekiston/);
    assert.match(html, /DpadIsland/);
  });

  it("renders static pages without client islands for stores, payments, telegram", async () => {
    for (const href of [
      routes.stores.href(),
      routes.payments.href(),
      routes.telegram.href(),
    ]) {
      let response = await router.fetch(new URL(href, "http://localhost"));
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, /<html[\s>]/);
      assert.ok(
        !html.includes("islands.tsx"),
        `${href} should not hydrate islands`,
      );
    }
  });

  it("renders /boshlash with StoreComposerIsland", async () => {
    let response = await router.fetch(
      new URL(routes.start.href(), "http://localhost"),
    );
    assert.equal(response.status, 200);
    const html = await response.text();
    assert.match(html, /StoreComposerIsland/);
  });

  it("serves the bundled islands client module", async () => {
    let response = await router.fetch(
      new URL("/assets/app/actions/public/islands.tsx", "http://localhost"),
    );

    assert.equal(response.status, 200);
    assert.match(response.headers.get("Content-Type") ?? "", /javascript/);
  });
});
