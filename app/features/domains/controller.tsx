import * as net from "node:net";
import * as u from "@sdxc/u";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { db } from "../../db.ts";
import { routes } from "../../routes.ts";
import { Document } from "../../shared/document.tsx";
import findStoreByOwnerSql from "../stores/find-by-owner.sql";
import createDomainSql from "./create.sql";
import findDomainByNameSql from "./find-by-name.sql";
import findDomainsByStoreSql from "./find-by-store.sql";

const DOMAIN_PRICE_UZS = "50 000 so‘m";

function normalizeUzLabel(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/^https?:\/\//, "")
    .replace(/\.uz$/i, "")
    .replace(/[^a-z0-9-]+/g, "")
    .replace(/^-+|-+$/g, "");
}

function checkWhoisUz(
  domainName: string,
): Promise<"available" | "taken" | "unknown"> {
  if (process.env.NODE_ENV === "test") {
    return Promise.resolve("available");
  }

  return new Promise((resolve) => {
    let data = "";
    let settled = false;
    const finish = (result: "available" | "taken" | "unknown") => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(result);
    };

    const socket = net.createConnection({
      host: "whois.cctld.uz",
      port: 43,
      timeout: 2500,
    });

    socket.on("connect", () => {
      socket.write(`${domainName}\r\n`);
    });
    socket.on("data", (chunk) => {
      data += chunk.toString("utf8");
    });
    socket.on("end", () => {
      if (/not found|no entries found/i.test(data)) {
        finish("available");
      } else if (/domain name:/i.test(data)) {
        finish("taken");
      } else {
        finish("unknown");
      }
    });
    socket.on("timeout", () => finish("unknown"));
    socket.on("error", () => finish("unknown"));
  });
}

interface DomainRow {
  id: string;
  domain_name: string;
  status: string;
  expires_at: string | null;
}

interface DomainPageProps {
  queryLabel: string;
  checkedDomain?: string;
  availability?: "available" | "taken" | "unknown";
  storeDomains: DomainRow[];
  hasStore: boolean;
  purchased?: string;
  error?: string;
}

function renderDomainsPage(props: DomainPageProps) {
  const {
    queryLabel,
    checkedDomain,
    availability,
    storeDomains,
    hasStore,
    purchased,
    error,
  } = props;

  return (
    <Document title="Domen — untitled">
      <main
        mix={[
          u.vstack({ align: "center" }),
          u.minBs("100dvh"),
          u.is("full"),
          u.bg("#ffffff"),
          u.fg("#141416"),
          u.boxSizing("border-box"),
        ]}
      >
        <div
          mix={[
            u.vstack({ gap: 5 }),
            u.is("full"),
            u.maxIs("440px"),
            u.minBs("100dvh"),
            u.p(4, 4),
            u.media("(min-width: 480px)", u.p(5, 5)),
            u.pbs("calc(env(safe-area-inset-top, 0px) + 24px)"),
            u.pbe("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
            u.boxSizing("border-box"),
          ]}
        >
          {/* Floating iOS 26 Glass Back Pill */}
          <header mix={[u.hstack({ align: "center" }), u.is("full")]}>
            <a
              href={routes.stores.settings.href()}
              aria-label="Orqaga"
              mix={[
                u.center(),
                u.is("44px"),
                u.bs("44px"),
                u.rounded("full"),
                u.bg("rgba(244, 244, 248, 0.82)"),
                u.backdropBlur("md"),
                u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                u.shadow(
                  "0 4px 16px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                ),
                u.textDecoration("none"),
                u.active(u.scale(0.94)),
                u.transition("transform", { duration: 140 }),
              ]}
            >
              <svg
                width={20}
                height={20}
                viewBox="0 0 20 20"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M12.5 4.25 6.75 10l5.75 5.75"
                  stroke="#141416"
                  stroke-width="2.2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </a>
          </header>

          {/* watchOS Circular Hero */}
          <section
            mix={[
              u.vstack({ gap: 2.5, align: "center" }),
              u.textAlign("center"),
            ]}
          >
            <div
              mix={[
                u.center(),
                u.is("76px"),
                u.bs("76px"),
                u.rounded("full"),
                u.bg({
                  image: "linear-gradient(180deg, #8b7bff 0%, #5856d6 100%)",
                }),
                u.shadow(
                  "0 10px 24px rgba(88, 86, 214, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.14)",
                ),
              ]}
            >
              <svg
                width={44}
                height={44}
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle
                  cx="12"
                  cy="12"
                  r="9"
                  stroke="#ffffff"
                  stroke-width="2"
                />
                <ellipse
                  cx="12"
                  cy="12"
                  rx="4.2"
                  ry="9"
                  stroke="#ffffff"
                  stroke-width="1.8"
                />
                <path
                  d="M3.5 9.5h17M3.5 14.5h17"
                  stroke="#ffffff"
                  stroke-width="1.8"
                />
              </svg>
            </div>
            <div mix={[u.vstack({ gap: 0.5, align: "center" })]}>
              <h1
                mix={[
                  u.m(0),
                  u.fontSize("22px"),
                  u.weight("semibold"),
                  u.tracking("-0.02em"),
                  u.fg("#141416"),
                ]}
              >
                .uz domen
              </h1>
              <span mix={[u.fontSize("13px"), u.fg("#6e6e73")]}>
                {DOMAIN_PRICE_UZS} / yil · Avtomatik SSL va DNS
              </span>
            </div>
          </section>

          {purchased ? (
            <div
              role="status"
              mix={[
                u.p(3, 4),
                u.rounded("18px"),
                u.bg("#dcfce7"),
                u.fg("#166534"),
                u.fontSize("14px"),
                u.weight("medium"),
                u.textAlign("center"),
              ]}
            >
              {purchased} do‘koningizga qo‘shildi ✓
            </div>
          ) : null}

          {error ? (
            <div
              role="alert"
              mix={[
                u.p(3, 4),
                u.rounded("18px"),
                u.bg("#fee2e2"),
                u.fg("#991b1b"),
                u.fontSize("14px"),
                u.weight("medium"),
                u.textAlign("center"),
              ]}
            >
              {error}
            </div>
          ) : null}

          {/* .uz Domain Search Form */}
          <form
            method="get"
            action={routes.domains.index.href()}
            mix={[u.vstack({ gap: 2.5 })]}
          >
            <div
              mix={[
                u.hstack({ align: "center" }),
                u.rounded("18px"),
                u.bg("#f2f2f7"),
                u.border({ width: 1, color: "rgba(0, 0, 0, 0.06)" }),
                u.focusWithin(u.border("#007aff")),
              ]}
            >
              <input
                name="q"
                type="text"
                required
                defaultValue={queryLabel}
                placeholder="dokonim"
                autoComplete="off"
                mix={[
                  u.grow(1),
                  u.minIs(0),
                  u.p(3.5, 4),
                  u.border("none"),
                  u.bg("transparent"),
                  u.fg("#141416"),
                  u.fontSize("16px"),
                  u.raw({ fontFamily: "inherit", outline: "none" }),
                ]}
              />
              <span
                mix={[
                  u.p(3.5, 4),
                  u.fontSize("16px"),
                  u.weight("semibold"),
                  u.fg("#6e6e73"),
                  u.userSelect("none"),
                ]}
              >
                .uz
              </span>
            </div>

            <button
              type="submit"
              mix={[
                u.appearance(),
                u.border("none"),
                u.cursor("pointer"),
                u.is("full"),
                u.p(3.5, 5),
                u.rounded("full"),
                u.bg("#141416"),
                u.fg("#ffffff"),
                u.fontSize("15px"),
                u.weight("semibold"),
                u.raw({ fontFamily: "inherit" }),
                u.active(u.scale(0.98)),
                u.transition("transform", { duration: 140 }),
              ]}
            >
              Tekshirish
            </button>
          </form>

          {/* Availability Result Card */}
          {checkedDomain ? (
            <div
              mix={[
                u.vstack({ gap: 3 }),
                u.p(4),
                u.rounded("22px"),
                u.bg("#f2f2f7"),
              ]}
            >
              <div
                mix={[
                  u.hstack({ align: "center", justify: "between", gap: 2 }),
                ]}
              >
                <div mix={[u.vstack({ gap: 0.5 })]}>
                  <span
                    mix={[
                      u.fontSize("17px"),
                      u.weight("semibold"),
                      u.fg("#141416"),
                    ]}
                  >
                    {checkedDomain}
                  </span>
                  <span mix={[u.fontSize("13px"), u.fg("#6e6e73")]}>
                    {availability === "taken"
                      ? "Bu domen allaqachon band"
                      : `${DOMAIN_PRICE_UZS} / yil`}
                  </span>
                </div>

                <span
                  mix={[
                    u.p(1, 3),
                    u.rounded("full"),
                    u.fontSize("12px"),
                    u.weight("semibold"),
                    u.if(availability === "taken", [
                      u.bg("#fee2e2"),
                      u.fg("#991b1b"),
                    ]),
                    u.if(availability !== "taken", [
                      u.bg("#dcfce7"),
                      u.fg("#166534"),
                    ]),
                  ]}
                >
                  {availability === "taken" ? "Band" : "Bo‘sh ✓"}
                </span>
              </div>

              {availability !== "taken" ? (
                hasStore ? (
                  <form method="post" action={routes.domains.purchase.href()}>
                    <input type="hidden" name="domain" value={checkedDomain} />
                    <button
                      type="submit"
                      mix={[
                        u.appearance(),
                        u.border("none"),
                        u.cursor("pointer"),
                        u.is("full"),
                        u.p(3, 4),
                        u.rounded("full"),
                        u.bg("#007aff"),
                        u.fg("#ffffff"),
                        u.fontSize("15px"),
                        u.weight("semibold"),
                        u.raw({ fontFamily: "inherit" }),
                        u.active(u.scale(0.98)),
                      ]}
                    >
                      Sotib olish · {DOMAIN_PRICE_UZS}
                    </button>
                  </form>
                ) : (
                  <a
                    href={routes.stores.settings.href()}
                    mix={[
                      u.center(),
                      u.is("full"),
                      u.p(3, 4),
                      u.rounded("full"),
                      u.bg("#007aff"),
                      u.fg("#ffffff"),
                      u.fontSize("14px"),
                      u.weight("semibold"),
                      u.textDecoration("none"),
                      u.boxSizing("border-box"),
                    ]}
                  >
                    Avval do‘kon nomini saqlang →
                  </a>
                )
              ) : null}
            </div>
          ) : null}

          {/* Store's Existing Domains */}
          {storeDomains.length > 0 ? (
            <section mix={[u.vstack({ gap: 2 })]}>
              <span
                mix={[
                  u.fontSize("12px"),
                  u.weight("semibold"),
                  u.fg("#6e6e73"),
                  u.pi(2),
                ]}
              >
                ULANGAN DOMENLAR
              </span>
              <div
                mix={[
                  u.vstack(),
                  u.rounded("22px"),
                  u.bg("#f2f2f7"),
                  u.overflow("hidden"),
                ]}
              >
                {storeDomains.map((d, index) => (
                  <div
                    key={d.id}
                    mix={[
                      u.hstack({ align: "center", justify: "between", gap: 2 }),
                      u.p(3.5, 4),
                      u.if(index < storeDomains.length - 1, [
                        u.borderEdge("block-end", {
                          width: 1,
                          color: "rgba(0, 0, 0, 0.06)",
                        }),
                      ]),
                    ]}
                  >
                    <span
                      mix={[
                        u.fontSize("15px"),
                        u.weight("medium"),
                        u.fg("#141416"),
                      ]}
                    >
                      {d.domain_name}
                    </span>
                    <span
                      mix={[
                        u.fontSize("12px"),
                        u.weight("semibold"),
                        u.if(d.status === "active", u.fg("#1b8a4b")),
                        u.if(d.status !== "active", u.fg("#b45309")),
                      ]}
                    >
                      {d.status === "active" ? "Faol" : "Kutilmoqda"}
                    </span>
                  </div>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </main>
    </Document>
  );
}

export const domainsController = createController(routes.domains, {
  actions: {
    async index(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      const storeDomains = store
        ? findDomainsByStoreSql.runSync(db, { storeId: store.id })
        : [];

      const rawQ = context.url.searchParams.get("q") ?? "";
      const queryLabel = normalizeUzLabel(rawQ);
      const purchased = context.url.searchParams.get("purchased") ?? undefined;

      let checkedDomain: string | undefined;
      let availability: "available" | "taken" | "unknown" | undefined;

      if (queryLabel.length >= 2) {
        checkedDomain = `${queryLabel}.uz`;
        const inDb = findDomainByNameSql.runSync(db, {
          domainName: checkedDomain,
        });
        availability = inDb ? "taken" : await checkWhoisUz(checkedDomain);
      }

      return context.render(
        renderDomainsPage({
          queryLabel,
          checkedDomain,
          availability,
          storeDomains,
          hasStore: Boolean(store),
          purchased,
        }),
      );
    },
    async purchase(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      const storeDomains = store
        ? findDomainsByStoreSql.runSync(db, { storeId: store.id })
        : [];

      const form = await context.request.formData();
      const label = normalizeUzLabel(String(form.get("domain") ?? ""));

      if (!store) {
        return redirect(routes.stores.settings.href(), 303);
      }

      if (label.length < 2) {
        return context.render(
          renderDomainsPage({
            queryLabel: label,
            storeDomains,
            hasStore: true,
            error: "Domen nomi kamida 2 ta belgidan iborat bo‘lishi kerak.",
          }),
          { status: 400 },
        );
      }

      const domainName = `${label}.uz`;
      const expiresAt = new Date(
        Date.now() + 365 * 24 * 60 * 60 * 1000,
      ).toISOString();

      const created = createDomainSql.trySync(db, {
        id: crypto.randomUUID(),
        storeId: store.id,
        domainName,
        pscloudDomainId: null,
        status: "pending",
        expiresAt,
      });

      if (created.error) {
        return context.render(
          renderDomainsPage({
            queryLabel: label,
            checkedDomain: domainName,
            availability: "taken",
            storeDomains,
            hasStore: true,
            error: `${domainName} allaqachon band.`,
          }),
          { status: 409 },
        );
      }

      return redirect(
        `${routes.domains.index.href()}?purchased=${encodeURIComponent(domainName)}`,
        303,
      );
    },
  },
});
