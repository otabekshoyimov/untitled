import * as assert from "remix/assert";
import { describe, it } from "remix/test";

import { migrateDatabase, openSqlite } from "./db.ts";
import getStoreByDomain from "./features/stores/get-by-domain.sql";

describe("sqlite database with reylo", () => {
  it("runs locked migrations and executes typed SQL queries", async () => {
    const testDb = openSqlite(":memory:");

    try {
      await migrateDatabase(testDb);

      const userId = crypto.randomUUID();
      const storeId = crypto.randomUUID();
      const domainId = crypto.randomUUID();

      testDb
        .prepare(
          "insert into users (id, phone, password_hash) values (?, ?, ?)",
        )
        .run(userId, "+998901234567", "hashed-secret");

      testDb
        .prepare(
          "insert into stores (id, owner_id, slug, name, tagline) values (?, ?, ?, ?, ?)",
        )
        .run(storeId, userId, "chorsu", "Chorsu Roasters", "Toshkent qahvasi");

      testDb
        .prepare(
          "insert into domains (id, store_id, domain_name, pscloud_domain_id, status) values (?, ?, ?, ?, ?)",
        )
        .run(domainId, storeId, "chorsu.uz", "ps-123", "active");

      const store = getStoreByDomain.runSync(testDb, {
        domainName: "chorsu.uz",
      });

      assert.ok(store !== null);
      assert.equal(store.slug, "chorsu");
      assert.equal(store.name, "Chorsu Roasters");
      assert.equal(store.status, "active");
      assert.equal(store.domain_name, "chorsu.uz");
    } finally {
      testDb.close();
    }
  });
});
