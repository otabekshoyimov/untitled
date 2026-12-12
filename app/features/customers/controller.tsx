import * as u from "@sdxc/u";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { db } from "../../db.ts";
import { routes } from "../../routes.ts";
import { Document } from "../../shared/document.tsx";
import findStoreByOwnerSql from "../stores/find-by-owner.sql";
import getCustomerByIdSql from "./get-by-id.sql";
import listCustomersByStoreSql from "./list-by-store.sql";
import listCustomerOrdersSql from "./list-orders.sql";

interface CustomerSummary {
  id: string;
  phone: string;
  location: string;
  order_count: number;
  total_spent_uzs: number;
  last_order_at: string | null;
}

interface CustomerOrderRow {
  id: string;
  phone: string;
  location: string;
  lat: number | null;
  lng: number | null;
  total_uzs: number;
  status: string;
  created_at: string;
}

function formatPriceUzs(price: number): string {
  return `${price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} so‘m`;
}

function formatOrderTime(raw: string): string {
  const normalized = raw.includes("T") ? raw : `${raw.replace(" ", "T")}Z`;
  const date = new Date(normalized);
  if (Number.isNaN(date.getTime())) return raw;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)}.${date.getFullYear()} · ${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function renderCustomersIndexPage(customers: CustomerSummary[]) {
  return (
    <Document title="Mijozlar — untitled">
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
            u.relative(),
            u.vstack({ gap: 6, align: "center" }),
            u.is("full"),
            u.maxIs("440px"),
            u.minBs("100dvh"),
            u.pi(4),
            u.pbs("calc(env(safe-area-inset-top, 0px) + 20px)"),
            u.pbe("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
            u.boxSizing("border-box"),
          ]}
        >
          {/* Top Bar: Back Button + Centered Mijozlar Icon & Pill */}
          <header
            mix={[
              u.grid(),
              u.gridTemplate({ columns: "44px 1fr 44px" }),
              u.place({ items: "start" }),
              u.is("full"),
            ]}
          >
            <a
              href={routes.auth.home.href()}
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

            <div mix={[u.vstack({ align: "center" }), u.is("full")]}>
              <div
                mix={[
                  u.center(),
                  u.is("84px"),
                  u.bs("84px"),
                  u.rounded("full"),
                  u.bg({
                    image: "linear-gradient(180deg, #ffb940 0%, #ff7300 100%)",
                  }),
                  u.shadow(
                    "0 10px 24px rgba(255, 115, 0, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.14)",
                  ),
                ]}
              >
                <svg
                  width={56}
                  height={56}
                  viewBox="5 4 22 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <circle
                    cx="21"
                    cy="12.5"
                    r="3.4"
                    fill="#ffffff"
                    fill-opacity="0.75"
                  />
                  <path
                    d="M20.8 17.4c2.8 0 5.3 1.5 6.2 4.1.2.7-.3 1.5-1.1 1.5h-4.7"
                    fill="#ffffff"
                    fill-opacity="0.75"
                  />
                  <circle cx="13" cy="11.5" r="4.4" fill="#ffffff" />
                  <path
                    d="M5.4 23.2c1.1-3.6 3.9-5.7 7.6-5.7s6.5 2.1 7.6 5.7c.2.8-.3 1.6-1.2 1.6H6.6c-.9 0-1.4-.8-1.2-1.6Z"
                    fill="#ffffff"
                  />
                </svg>
              </div>
              <div
                mix={[
                  u.relative(),
                  u.z(2),
                  u.mbs("-14px"),
                  u.center(),
                  u.p(1.5, 4),
                  u.rounded("full"),
                  u.bg("rgba(244, 244, 248, 0.82)"),
                  u.backdropBlur("md"),
                  u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                  u.shadow(
                    "0 4px 16px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                  ),
                ]}
              >
                <h1
                  mix={[
                    u.m(0),
                    u.fontSize("15px"),
                    u.weight("semibold"),
                    u.tracking("-0.015em"),
                    u.fg("#141416"),
                  ]}
                >
                  Mijozlar
                </h1>
              </div>
            </div>

            <div aria-hidden="true" />
          </header>

          {customers.length > 0 ? (
            <section
              aria-label="Mijozlar ro‘yxati"
              mix={[u.vstack({ gap: 2.5 }), u.is("full")]}
            >
              {customers.map((customer) => (
                <a
                  key={customer.id}
                  href={routes.customers.show.href({ id: customer.id })}
                  mix={[
                    u.hstack({
                      justify: "between",
                      align: "center",
                      gap: 3,
                    }),
                    u.is("full"),
                    u.p(3.5, 4),
                    u.rounded("20px"),
                    u.bg("#f2f2f7"),
                    u.textDecoration("none"),
                    u.fg("#141416"),
                    u.boxSizing("border-box"),
                    u.active(u.scale(0.98)),
                    u.transition("transform", { duration: 140 }),
                  ]}
                >
                  <div mix={[u.vstack({ gap: 0.5 }), u.minIs(0)]}>
                    <span
                      mix={[
                        u.fontSize("16px"),
                        u.weight("medium"),
                        u.fg("#141416"),
                      ]}
                    >
                      {customer.phone}
                    </span>
                    {customer.location ? (
                      <span mix={[u.fontSize("13px"), u.fg("#6e6e73")]}>
                        {customer.location}
                      </span>
                    ) : null}
                  </div>
                  <div mix={[u.hstack({ gap: 2, align: "center" })]}>
                    <div mix={[u.vstack({ gap: 0.5, align: "end" })]}>
                      <span
                        mix={[
                          u.fontSize("14px"),
                          u.weight("semibold"),
                          u.fg("#141416"),
                          u.whiteSpace("nowrap"),
                        ]}
                      >
                        {formatPriceUzs(Number(customer.total_spent_uzs))}
                      </span>
                      <span mix={[u.fontSize("12px"), u.fg("#6e6e73")]}>
                        {customer.order_count} ta buyurtma
                      </span>
                    </div>
                    <svg
                      width={14}
                      height={14}
                      viewBox="0 0 12 12"
                      fill="none"
                      aria-hidden="true"
                    >
                      <path
                        d="M4.5 2.25 8.25 6 4.5 9.75"
                        stroke="#8e8e93"
                        stroke-width="1.8"
                        stroke-linecap="round"
                        stroke-linejoin="round"
                      />
                    </svg>
                  </div>
                </a>
              ))}
            </section>
          ) : null}
        </div>
      </main>
    </Document>
  );
}

function renderCustomerDetailPage(
  customer: { id: string; phone: string; location: string },
  orders: CustomerOrderRow[],
) {
  return (
    <Document title={`${customer.phone} — Mijoz`}>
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
            u.relative(),
            u.vstack({ gap: 5, align: "center" }),
            u.is("full"),
            u.maxIs("440px"),
            u.minBs("100dvh"),
            u.pi(4),
            u.pbs("calc(env(safe-area-inset-top, 0px) + 20px)"),
            u.pbe("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
            u.boxSizing("border-box"),
          ]}
        >
          <header
            mix={[
              u.grid(),
              u.gridTemplate({ columns: "44px 1fr 44px" }),
              u.place({ items: "center" }),
              u.is("full"),
            ]}
          >
            <a
              href={routes.customers.index.href()}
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

            <h1
              mix={[
                u.m(0),
                u.fontSize("16px"),
                u.weight("semibold"),
                u.tracking("-0.015em"),
                u.fg("#141416"),
                u.textAlign("center"),
              ]}
            >
              {customer.phone}
            </h1>

            <div aria-hidden="true" />
          </header>

          {/* Customer Info */}
          <section
            mix={[
              u.vstack(),
              u.is("full"),
              u.rounded("22px"),
              u.bg("#f2f2f7"),
              u.overflow("hidden"),
            ]}
          >
            <a
              href={`tel:${customer.phone}`}
              mix={[
                u.vstack({ gap: 0.5 }),
                u.p(3.5, 4),
                u.textDecoration("none"),
              ]}
            >
              <span
                mix={[u.fontSize("12px"), u.weight("medium"), u.fg("#6e6e73")]}
              >
                Telefon raqam
              </span>
              <span
                mix={[u.fontSize("16px"), u.weight("medium"), u.fg("#007aff")]}
              >
                {customer.phone}
              </span>
            </a>

            {customer.location ? (
              <>
                <div
                  mix={[u.bs("1px"), u.is("full"), u.bg("rgba(0, 0, 0, 0.06)")]}
                />
                <div mix={[u.vstack({ gap: 0.5 }), u.p(3.5, 4)]}>
                  <span
                    mix={[
                      u.fontSize("12px"),
                      u.weight("medium"),
                      u.fg("#6e6e73"),
                    ]}
                  >
                    Manzil
                  </span>
                  <span
                    mix={[u.fontSize("15px"), u.leading(1.4), u.fg("#141416")]}
                  >
                    {customer.location}
                  </span>
                </div>
              </>
            ) : null}
          </section>

          {/* Customer Orders */}
          {orders.length > 0 ? (
            <section
              aria-label="Buyurtmalar tarixi"
              mix={[u.vstack({ gap: 2.5 }), u.is("full")]}
            >
              {orders.map((order) => (
                <div
                  key={order.id}
                  mix={[
                    u.vstack({ gap: 2 }),
                    u.is("full"),
                    u.p(3.5, 4),
                    u.rounded("20px"),
                    u.bg("#f2f2f7"),
                    u.boxSizing("border-box"),
                  ]}
                >
                  <div
                    mix={[
                      u.hstack({
                        justify: "between",
                        align: "center",
                        gap: 3,
                      }),
                      u.is("full"),
                    ]}
                  >
                    <div mix={[u.vstack({ gap: 0.5 }), u.minIs(0)]}>
                      <span
                        mix={[
                          u.fontSize("15px"),
                          u.weight("medium"),
                          u.fg("#141416"),
                        ]}
                      >
                        {formatOrderTime(order.created_at)}
                      </span>
                      {order.location ? (
                        <span mix={[u.fontSize("13px"), u.fg("#6e6e73")]}>
                          {order.location}
                        </span>
                      ) : null}
                    </div>
                    <span
                      mix={[
                        u.fontSize("15px"),
                        u.weight("semibold"),
                        u.fg("#141416"),
                        u.whiteSpace("nowrap"),
                      ]}
                    >
                      {formatPriceUzs(order.total_uzs)}
                    </span>
                  </div>

                  {order.lat !== null && order.lng !== null ? (
                    <a
                      href={`https://yandex.uz/maps/?pt=${order.lng},${order.lat}&z=16&l=map`}
                      target="_blank"
                      rel="noopener noreferrer"
                      mix={[
                        u.hstack({ gap: 1, align: "center" }),
                        u.is("fit"),
                        u.p(1.5, 3),
                        u.rounded("full"),
                        u.bg("#ffffff"),
                        u.fg("#007aff"),
                        u.fontSize("13px"),
                        u.weight("semibold"),
                        u.textDecoration("none"),
                      ]}
                    >
                      Yandex Maps’da ochish ↗
                    </a>
                  ) : null}
                </div>
              ))}
            </section>
          ) : null}
        </div>
      </main>
    </Document>
  );
}

export const customersController = createController(routes.customers, {
  actions: {
    index(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      const customers = store
        ? listCustomersByStoreSql.runSync(db, { storeId: store.id })
        : [];

      return context.render(renderCustomersIndexPage(customers));
    },
    show(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      if (!store) {
        return redirect(routes.customers.index.href(), 303);
      }

      const customer = getCustomerByIdSql.runSync(db, {
        id: context.params.id,
        storeId: store.id,
      });
      if (!customer) {
        return redirect(routes.customers.index.href(), 303);
      }

      const orders = listCustomerOrdersSql.runSync(db, {
        customerId: customer.id,
        storeId: store.id,
      });

      return context.render(renderCustomerDetailPage(customer, orders));
    },
  },
});
