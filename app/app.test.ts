import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { db, migrateDatabase } from "./db.ts";
import { router } from "./router.ts";
import { routes } from "./routes.ts";

describe("app routes", () => {
  it("GET / renders login and signup tabs when logged out", async () => {
    await migrateDatabase(db);
    let response = await router.fetch(
      new URL(routes.auth.home.href(), "http://localhost"),
    );

    assert.equal(response.status, 200);
    assert.match(response.headers.get("Content-Type") ?? "", /text\/html/);
    const html = await response.text();
    assert.match(html, /Kirish/);
    assert.match(html, /Ro‘yxatdan o‘tish/);
    assert.ok(!html.includes("dpad.tsx"), "auth page should need zero JS");
  });

  it("supports signup, signed session on /, and login", async () => {
    await migrateDatabase(db);
    const localPhone = `91${String(Date.now()).slice(-7)}`;
    const fullPhone = `+998${localPhone}`;

    try {
      const mismatchRes = await router.fetch(
        new URL(routes.auth.signup.href(), "http://localhost"),
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            phone: localPhone,
            password: "secret123",
            passwordConfirm: "wrong456",
          }),
        },
      );
      assert.equal(mismatchRes.status, 400);

      const signupRes = await router.fetch(
        new URL(routes.auth.signup.href(), "http://localhost"),
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            phone: localPhone,
            password: "secret123",
            passwordConfirm: "secret123",
          }),
        },
      );

      assert.equal(signupRes.status, 303);
      assert.equal(signupRes.headers.get("Location"), routes.auth.home.href());
      const cookie = signupRes.headers.get("Set-Cookie")?.split(";")[0] ?? "";
      assert.match(cookie, /^__session=/);

      const homeRes = await router.fetch(
        new URL(routes.auth.home.href(), "http://localhost"),
        { headers: { Cookie: cookie } },
      );
      assert.equal(homeRes.status, 200);
      const homeHtml = await homeRes.text();
      assert.match(homeHtml, /Buyurtmalar/);
      assert.match(homeHtml, /Mahsulotlar/);
      assert.match(homeHtml, /Mijozlar/);
      assert.ok(homeHtml.includes(routes.stores.settings.href()));

      const settingsSlug = `my-shop-${Date.now()}`;
      const saveSettingsRes = await router.fetch(
        new URL(routes.stores.updateSettings.href(), "http://localhost"),
        {
          method: "POST",
          headers: {
            Cookie: cookie,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({
            name: "Anor Market",
            slug: settingsSlug,
            tagline: "Toshkent",
            telegramUsername: "@anor",
            status: "active",
          }),
        },
      );
      assert.equal(saveSettingsRes.status, 303);

      const updatedHomeRes = await router.fetch(
        new URL(routes.auth.home.href(), "http://localhost"),
        { headers: { Cookie: cookie } },
      );
      assert.match(await updatedHomeRes.text(), /Anor Market/);

      // Domain search & purchase flow
      const domainSearchRes = await router.fetch(
        new URL(
          `${routes.domains.index.href()}?q=${settingsSlug}`,
          "http://localhost",
        ),
        { headers: { Cookie: cookie } },
      );
      assert.equal(domainSearchRes.status, 200);
      assert.match(
        await domainSearchRes.text(),
        new RegExp(`${settingsSlug}\\.uz`),
      );

      const domainBuyRes = await router.fetch(
        new URL(routes.domains.purchase.href(), "http://localhost"),
        {
          method: "POST",
          headers: {
            Cookie: cookie,
            "Content-Type": "application/x-www-form-urlencoded",
          },
          body: new URLSearchParams({ domain: `${settingsSlug}.uz` }),
        },
      );
      assert.equal(domainBuyRes.status, 303);

      const loginRes = await router.fetch(
        new URL(routes.auth.login.href(), "http://localhost"),
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            phone: `${localPhone.slice(0, 2)} ${localPhone.slice(2, 5)} ${localPhone.slice(5, 7)} ${localPhone.slice(7, 9)}`,
            password: "secret123",
          }),
        },
      );
      assert.equal(loginRes.status, 303);
      assert.match(loginRes.headers.get("Set-Cookie") ?? "", /__session=/);
    } finally {
      db.prepare("delete from users where phone = ?").run(fullPhone);
    }
  });

  it("renders static pages without client islands for stores, payments, telegram, start", async () => {
    await migrateDatabase(db);
    for (const href of [
      routes.stores.index.href(),
      routes.info.payments.href(),
      routes.info.telegram.href(),
      routes.stores.start.href(),
    ]) {
      let response = await router.fetch(new URL(href, "http://localhost"));
      assert.equal(response.status, 200);
      const html = await response.text();
      assert.match(html, /<html[\s>]/);
      assert.ok(
        !html.includes("dpad.tsx"),
        `${href} should not hydrate islands`,
      );
    }
  });

  it("POST /boshlash creates a real store in SQLite and renders /s/:slug", async () => {
    await migrateDatabase(db);
    const uniqueSlug = `test-store-${Date.now()}`;
    const phone = `+99890${String(Date.now()).slice(-7)}`;

    try {
      const postResponse = await router.fetch(
        new URL(routes.stores.create.href(), "http://localhost"),
        {
          method: "POST",
          headers: { "Content-Type": "application/x-www-form-urlencoded" },
          body: new URLSearchParams({
            name: "Test Qahva",
            slug: uniqueSlug,
            phone,
            tagline: "Toshkentdan yangi qahva",
          }),
        },
      );

      assert.equal(postResponse.status, 303);
      assert.equal(
        postResponse.headers.get("Location"),
        routes.stores.show.href({ slug: uniqueSlug }),
      );

      const storeResponse = await router.fetch(
        new URL(
          routes.stores.show.href({ slug: uniqueSlug }),
          "http://localhost",
        ),
      );
      assert.equal(storeResponse.status, 200);
      const html = await storeResponse.text();
      assert.match(html, /Test Qahva/);
      assert.match(html, /Toshkentdan yangi qahva/);
    } finally {
      db.prepare("delete from users where phone = ?").run(phone);
    }
  });

  it("serves the bundled DpadIsland client module", async () => {
    let response = await router.fetch(
      new URL("/assets/app/shared/public/dpad.tsx", "http://localhost"),
    );

    assert.equal(response.status, 200);
    assert.match(response.headers.get("Content-Type") ?? "", /javascript/);
  });
});
