import { randomBytes } from "node:crypto";
import * as u from "@sdxc/u";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { db } from "../../db.ts";
import { routes } from "../../routes.ts";
import { Document } from "../../shared/document.tsx";
import { type DpadItem } from "../../shared/public/dpad.tsx";
import { inputStyle, PhoneInput, SectionShell } from "../../shared/ui.tsx";
import {
  hashPassword,
  isValidUzPhone,
  normalizePhone,
} from "../auth/controller.tsx";
import createUserSql from "../auth/create.sql";
import findUserByPhoneSql from "../auth/find-by-phone.sql";
import upsertCustomerSql from "../customers/upsert.sql";
import findDomainsByStoreSql from "../domains/find-by-store.sql";
import createOrderSql from "../orders/create.sql";
import getProductByIdSql from "../products/get-by-id.sql";
import listProductsByStoreSql from "../products/list-by-store.sql";
import listProductImagesSql from "../products/list-images.sql";
import createStoreSql from "./create.sql";
import { CustomerStoreLandingPage } from "./customer-store-landing-page.tsx";
import findStoreByOwnerSql from "./find-by-owner.sql";
import getStoreBySlugSql from "./get-by-slug.sql";
import listStoresSql from "./list.sql";
import { LocationPicker } from "./public/location-picker.tsx";
import updateStoreSql from "./update.sql";

interface StartFormState {
  name?: string;
  slug?: string;
  phone?: string;
  tagline?: string;
  error?: string;
}

interface SettingsFormState {
  name: string;
  slug: string;
  tagline: string;
  telegramUsername: string;
  status: "active" | "paused";
  saved?: boolean;
  error?: string;
}

function slugify(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function renderStoresIndex() {
  const liveStores = listStoresSql.runSync(db);

  return (
    <SectionShell
      current="stores"
      title="Do‘konlar"
      subtitle="O‘zbekistondagi jonli do‘konlar · UZS"
      messages={[
        {
          id: "s1",
          from: "user",
          text: "untitled’da ochilgan do‘konlarni ko‘rsat.",
        },
        {
          id: "s2",
          from: "system",
          text: "Quyida haqiqiy bazadan yuklangan faol do‘konlar — istalganini bosib ko‘ring.",
        },
      ]}
    >
      {liveStores.length > 0 ? (
        <div
          mix={[
            u.grid(),
            u.gridTemplate({ columns: "1fr" }),
            u.media(
              "(min-width: 480px)",
              u.gridTemplate({ columns: "repeat(2, minmax(0, 1fr))" }),
            ),
            u.gap(2.5),
            u.pbs(1),
          ]}
        >
          {liveStores.map((store) => (
            <a
              key={store.id}
              href={routes.stores.show.href({ slug: store.slug })}
              mix={[
                u.vstack({ gap: 1.5, justify: "between" }),
                u.p(3.5),
                u.rounded("18px"),
                u.bg("#f7f7f9"),
                u.border({ width: 1, color: "rgba(0, 0, 0, 0.06)" }),
                u.textDecoration("none"),
                u.fg("inherit"),
                u.active(u.scale(0.98)),
              ]}
            >
              <div
                mix={[
                  u.hstack({ align: "center", justify: "between", gap: 1 }),
                ]}
              >
                <span
                  mix={[
                    u.fontSize("14px"),
                    u.weight("semibold"),
                    u.fg("#141416"),
                    u.truncate(),
                  ]}
                >
                  {store.name}
                </span>
                <span
                  mix={[
                    u.hstack({ gap: 1, align: "center" }),
                    u.fontSize("11px"),
                    u.weight("semibold"),
                    u.fg("#1b8a4b"),
                    u.shrink(0),
                  ]}
                >
                  <span
                    mix={[
                      u.inlineBlock(),
                      u.is("6px"),
                      u.bs("6px"),
                      u.rounded("full"),
                      u.bg("#22c55e"),
                    ]}
                  />
                  Jonli
                </span>
              </div>
              <span mix={[u.fontSize("12px"), u.fg("#6e6e73")]}>
                {store.tagline || `${store.slug}.untitled.uz`}
              </span>
              <span
                mix={[
                  u.fontSize("12px"),
                  u.weight("medium"),
                  u.fg("#007aff"),
                  u.pbs(0.5),
                ]}
              >
                /s/{store.slug} →
              </span>
            </a>
          ))}
        </div>
      ) : (
        <div
          mix={[
            u.vstack({ gap: 2.5, align: "start" }),
            u.p(4),
            u.rounded("20px"),
            u.bg("#f7f7f9"),
            u.border({ width: 1, color: "rgba(0, 0, 0, 0.06)" }),
          ]}
        >
          <span mix={[u.fontSize("14px"), u.fg("#525257")]}>
            Hozircha do‘konlar yo‘q. Birinchi do‘konni siz oching!
          </span>
          <a
            href={routes.stores.start.href()}
            mix={[
              u.p(2, 4),
              u.rounded("full"),
              u.bg("#007aff"),
              u.fg("#ffffff"),
              u.fontSize("14px"),
              u.weight("medium"),
              u.textDecoration("none"),
            ]}
          >
            Do‘kon ochish →
          </a>
        </div>
      )}
    </SectionShell>
  );
}

function renderStartForm(formState?: StartFormState) {
  return (
    <SectionShell
      current="start"
      title="untitled"
      subtitle="Yangi do‘kon ochish"
      messages={[
        {
          id: "st1",
          from: "system",
          text: "Salom! Do‘koningizni 1 daqiqada oching — quyidagi maydonlarni to‘ldiring.",
        },
      ]}
    >
      <form
        method="post"
        action={routes.stores.create.href()}
        mix={[
          u.vstack({ gap: 3 }),
          u.p(4),
          u.rounded("22px"),
          u.bg("#f7f7f9"),
          u.border({ width: 1, color: "rgba(0, 0, 0, 0.06)" }),
        ]}
      >
        {formState?.error ? (
          <div
            role="alert"
            mix={[
              u.p(2.5, 3.5),
              u.rounded("14px"),
              u.bg("#fee2e2"),
              u.fg("#991b1b"),
              u.fontSize("13px"),
              u.weight("medium"),
            ]}
          >
            {formState.error}
          </div>
        ) : null}

        <label mix={[u.vstack({ gap: 1 })]}>
          <span mix={[u.fontSize("12px"), u.weight("medium"), u.fg("#525257")]}>
            Do‘kon nomi
          </span>
          <input
            name="name"
            type="text"
            required
            defaultValue={formState?.name ?? ""}
            placeholder="Chorsu Roasters"
            mix={inputStyle}
          />
        </label>

        <label mix={[u.vstack({ gap: 1 })]}>
          <span mix={[u.fontSize("12px"), u.weight("medium"), u.fg("#525257")]}>
            Manzil (ixtiyoriy — avtomatik yaratiladi)
          </span>
          <input
            name="slug"
            type="text"
            defaultValue={formState?.slug ?? ""}
            placeholder="chorsu"
            mix={inputStyle}
          />
        </label>

        <label mix={[u.vstack({ gap: 1 })]}>
          <span mix={[u.fontSize("12px"), u.weight("medium"), u.fg("#525257")]}>
            Telefon raqam
          </span>
          <PhoneInput defaultValue={formState?.phone} />
        </label>

        <label mix={[u.vstack({ gap: 1 })]}>
          <span mix={[u.fontSize("12px"), u.weight("medium"), u.fg("#525257")]}>
            Qisqa tavsif (ixtiyoriy)
          </span>
          <input
            name="tagline"
            type="text"
            defaultValue={formState?.tagline ?? ""}
            placeholder="Toshkentda yangi qovurilgan qahva"
            mix={inputStyle}
          />
        </label>

        <button
          type="submit"
          mix={[
            u.appearance(),
            u.border("none"),
            u.cursor("pointer"),
            u.p(3, 5),
            u.rounded("full"),
            u.bg("#007aff"),
            u.fg("#ffffff"),
            u.fontSize("15px"),
            u.weight("semibold"),
            u.raw({ fontFamily: "inherit" }),
            u.active(u.scale(0.98)),
          ]}
        >
          Do‘konni ochish ↑
        </button>
      </form>
    </SectionShell>
  );
}

function renderStorefront(slug: string, previewBackHref?: string) {
  const store = getStoreBySlugSql.runSync(db, { slug });
  if (!store) return null;

  const dpadItems: DpadItem[] = [
    {
      id: "stores",
      href: `${routes.stores.catalog.href({ slug: store.slug })}${previewBackHref ? "?preview=1" : ""}`,
      label: "Mahsulotlar",
      badge: store.product_count > 0 ? store.product_count : undefined,
    },
    { id: "payments", href: routes.info.payments.href(), label: "To‘lov" },
    { id: "telegram", href: routes.info.telegram.href(), label: "Telegram" },
    { id: "start", href: routes.stores.index.href(), label: "Do‘konlar" },
  ];

  return (
    <CustomerStoreLandingPage
      title={store.name}
      tagline={store.tagline || `${store.slug}.untitled.uz`}
      homeHref={routes.stores.show.href({ slug: store.slug })}
      footerText={`${store.slug}.untitled.uz · Boshqarish uchun strelkalardan foydalaning`}
      items={dpadItems}
      previewBackHref={previewBackHref}
    />
  );
}

const groupedInputStyle = [
  u.is("full"),
  u.p(0),
  u.border("none"),
  u.bg("transparent"),
  u.fg("#141416"),
  u.fontSize("16px"),
  u.raw({ fontFamily: "inherit", outline: "none" }),
];

function renderSettingsPage(
  state: SettingsFormState,
  existingSlug?: string,
  primaryDomain?: string,
) {
  const displayName = state.name || "Do‘kon";
  const displaySub = existingSlug ? `${existingSlug}.sitekit.uz` : null;

  return (
    <Document title={`${displayName} — Sozlamalar`}>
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
            u.vstack({ gap: 5 }),
            u.is("full"),
            u.maxIs("440px"),
            u.minBs("100dvh"),
            u.pi(4),
            u.pbs("calc(env(safe-area-inset-top, 0px) + 48px)"),
            u.pbe("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
            u.boxSizing("border-box"),
          ]}
        >
          {/* Floating iOS Top Bar (anchored so avatar stays at exact same Y as /) */}
          <header
            mix={[
              u.absolute(),
              u.insTop("calc(env(safe-area-inset-top, 0px) + 16px)"),
              u.insIs(4),
              u.insIe(4),
              u.hstack({ align: "center", justify: "between" }),
              u.z(10),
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

            <form method="post" action={routes.auth.logout.href()}>
              <button
                type="submit"
                aria-label="Hisobdan chiqish"
                title="Hisobdan chiqish"
                mix={[
                  u.appearance(),
                  u.cursor("pointer"),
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
                  u.active(u.scale(0.94)),
                  u.transition("transform", { duration: 140 }),
                ]}
              >
                <svg
                  width={19}
                  height={19}
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M15 4H7a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h8"
                    stroke="#ff3b30"
                    stroke-width="2.1"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <path
                    d="M11 12h10m0 0-3-3m3 3-3 3"
                    stroke="#ff3b30"
                    stroke-width="2.1"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </form>
          </header>

          {/* iMessage Contact Hero */}
          <section
            mix={[u.vstack({ gap: 2, align: "center" }), u.textAlign("center")]}
          >
            <div
              mix={[
                u.center(),
                u.is("84px"),
                u.bs("84px"),
                u.rounded("full"),
                u.bg({
                  image: "linear-gradient(180deg, #dcdce1 0%, #c7c7cc 100%)",
                }),
                u.shadow("inset 0 1px 0 rgba(255, 255, 255, 0.75)"),
              ]}
            >
              <svg
                width={38}
                height={38}
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <circle cx="12" cy="8.5" r="4" fill="#ffffff" />
                <path
                  d="M4.5 20c1.2-3.8 4.2-6 7.5-6s6.3 2.2 7.5 6"
                  fill="#ffffff"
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
                {displayName}
              </h1>
              {displaySub ? (
                <span mix={[u.fontSize("13px"), u.fg("#6e6e73")]}>
                  {displaySub}
                </span>
              ) : null}
            </div>
          </section>

          {state.saved ? (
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
              Sozlamalar saqlandi ✓
            </div>
          ) : null}

          {state.error ? (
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
              {state.error}
            </div>
          ) : null}

          {/* Domain Settings Link Row */}
          <a
            href={routes.domains.index.href()}
            mix={[
              u.hstack({ align: "center", justify: "between", gap: 3 }),
              u.p(3.5, 4),
              u.rounded("22px"),
              u.bg("#f2f2f7"),
              u.textDecoration("none"),
              u.active(u.scale(0.98)),
              u.transition("transform", { duration: 140 }),
            ]}
          >
            <div mix={[u.hstack({ gap: 3, align: "center" })]}>
              <div
                mix={[
                  u.center(),
                  u.is("34px"),
                  u.bs("34px"),
                  u.rounded("full"),
                  u.bg({
                    image: "linear-gradient(180deg, #8b7bff 0%, #5856d6 100%)",
                  }),
                ]}
              >
                <svg
                  width={18}
                  height={18}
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
              <div mix={[u.vstack({ gap: 0.5 })]}>
                <span
                  mix={[
                    u.fontSize("15px"),
                    u.weight("semibold"),
                    u.fg("#141416"),
                  ]}
                >
                  Domen
                </span>
                <span mix={[u.fontSize("12px"), u.fg("#6e6e73")]}>
                  {primaryDomain ?? ".uz domen sotib olish"}
                </span>
              </div>
            </div>
            <svg
              width={12}
              height={12}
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
          </a>

          {/* iOS / watchOS Inset Grouped Settings Form */}
          <form
            method="post"
            action={routes.stores.updateSettings.href()}
            mix={[u.vstack({ gap: 4 })]}
          >
            <div
              mix={[
                u.vstack(),
                u.rounded("22px"),
                u.bg("#f2f2f7"),
                u.overflow("hidden"),
              ]}
            >
              <label
                mix={[
                  u.vstack({ gap: 0.5 }),
                  u.p(3, 4),
                  u.borderEdge("block-end", {
                    width: 1,
                    color: "rgba(0, 0, 0, 0.06)",
                  }),
                ]}
              >
                <span
                  mix={[
                    u.fontSize("12px"),
                    u.weight("medium"),
                    u.fg("#6e6e73"),
                  ]}
                >
                  Do‘kon nomi
                </span>
                <input
                  name="name"
                  type="text"
                  required
                  defaultValue={state.name}
                  placeholder="Do‘kon nomi"
                  mix={groupedInputStyle}
                />
              </label>

              <label mix={[u.vstack({ gap: 0.5 }), u.p(3, 4)]}>
                <span
                  mix={[
                    u.fontSize("12px"),
                    u.weight("medium"),
                    u.fg("#6e6e73"),
                  ]}
                >
                  Manzil (slug)
                </span>
                <input
                  name="slug"
                  type="text"
                  required
                  defaultValue={state.slug}
                  placeholder="mening-dokonim"
                  mix={groupedInputStyle}
                />
              </label>
            </div>

            <div
              mix={[
                u.vstack(),
                u.rounded("22px"),
                u.bg("#f2f2f7"),
                u.overflow("hidden"),
              ]}
            >
              <label mix={[u.vstack({ gap: 0.5 }), u.p(3, 4)]}>
                <span
                  mix={[
                    u.fontSize("12px"),
                    u.weight("medium"),
                    u.fg("#6e6e73"),
                  ]}
                >
                  Telegram
                </span>
                <input
                  name="telegramUsername"
                  type="text"
                  defaultValue={state.telegramUsername}
                  placeholder="@dokon_uz"
                  mix={groupedInputStyle}
                />
              </label>
            </div>
          </form>

          {existingSlug ? (
            <div
              mix={[
                u.fixed(),
                u.insBottom("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
                u.insIs(0),
                u.insIe(0),
                u.center(),
                u.z(20),
                u.pointerEvents("none"),
              ]}
            >
              <a
                href={`${routes.stores.show.href({ slug: existingSlug })}?preview=1`}
                aria-label="Do‘konni ko‘rish"
                title="Do‘konni ko‘rish"
                mix={[
                  u.pointerEvents("auto"),
                  u.center(),
                  u.is("56px"),
                  u.bs("56px"),
                  u.rounded("full"),
                  u.bg("rgba(244, 244, 248, 0.88)"),
                  u.backdropBlur("md"),
                  u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                  u.shadow(
                    "0 6px 20px rgba(0, 0, 0, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                  ),
                  u.textDecoration("none"),
                  u.active(u.scale(0.93)),
                  u.transition("transform", { duration: 140 }),
                ]}
              >
                <svg
                  width={22}
                  height={22}
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M1.5 12S5.5 4.85 12 4.85 22.5 12 22.5 12 18.5 19.15 12 19.15 1.5 12 1.5 12Z"
                    stroke="#141416"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                  <circle
                    cx="12"
                    cy="12"
                    r="3"
                    stroke="#141416"
                    stroke-width="2"
                  />
                </svg>
              </a>
            </div>
          ) : null}
        </div>
      </main>
    </Document>
  );
}

export const storesController = createController(routes.stores, {
  actions: {
    index(context) {
      return context.render(renderStoresIndex());
    },
    start(context) {
      return context.render(renderStartForm());
    },
    settings(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      const domains = store
        ? findDomainsByStoreSql.runSync(db, { storeId: store.id })
        : [];
      const saved = context.url.searchParams.get("saved") === "1";

      return context.render(
        renderSettingsPage(
          {
            name: store?.name ?? "",
            slug: store?.slug ?? "",
            tagline: store?.tagline ?? "",
            telegramUsername: store?.telegram_username ?? "",
            status: store?.status === "paused" ? "paused" : "active",
            saved,
          },
          store?.slug,
          domains[0]?.domain_name,
        ),
      );
    },
    async updateSettings(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const form = await context.request.formData();
      const name = String(form.get("name") ?? "").trim();
      const rawSlug = String(form.get("slug") ?? "").trim();
      const slug = slugify(rawSlug || name);
      const tagline = String(form.get("tagline") ?? "").trim();
      const telegramUsername = String(
        form.get("telegramUsername") ?? "",
      ).trim();
      const status =
        form.get("status") === "paused"
          ? ("paused" as const)
          : ("active" as const);

      const existing = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      const formState: SettingsFormState = {
        name,
        slug: rawSlug,
        tagline,
        telegramUsername,
        status,
      };

      if (!name || !slug) {
        return context.render(
          renderSettingsPage(
            {
              ...formState,
              error: "Do‘kon nomi va manzilini to‘g‘ri kiriting.",
            },
            existing?.slug,
          ),
          { status: 400 },
        );
      }

      if (existing) {
        const updated = updateStoreSql.trySync(db, {
          id: existing.id,
          ownerId: userId,
          name,
          slug,
          tagline,
          telegramUsername: telegramUsername || null,
          status,
        });

        if (updated.error) {
          return context.render(
            renderSettingsPage(
              {
                ...formState,
                error: `“${slug}” manzili allaqachon band.`,
              },
              existing.slug,
            ),
            { status: 409 },
          );
        }
      } else {
        const created = createStoreSql.trySync(db, {
          id: crypto.randomUUID(),
          ownerId: userId,
          slug,
          name,
          tagline,
        });

        if (created.error) {
          return context.render(
            renderSettingsPage({
              ...formState,
              error: `“${slug}” manzili allaqachon band.`,
            }),
            { status: 409 },
          );
        }
      }

      return redirect(`${routes.stores.settings.href()}?saved=1`, 303);
    },
    async create(context) {
      const form = await context.request.formData();
      const name = String(form.get("name") ?? "").trim();
      const rawSlug = String(form.get("slug") ?? "").trim();
      const phone = normalizePhone(String(form.get("phone") ?? ""));
      const tagline = String(form.get("tagline") ?? "").trim();
      const slug = slugify(rawSlug || name);

      const formState: StartFormState = {
        name,
        slug: rawSlug,
        phone,
        tagline,
      };

      if (!name) {
        return context.render(
          renderStartForm({ ...formState, error: "Do‘kon nomini kiriting." }),
          { status: 400 },
        );
      }

      if (!slug) {
        return context.render(
          renderStartForm({
            ...formState,
            error: "Manzil uchun lotin harflari yoki raqamlardan foydalaning.",
          }),
          { status: 400 },
        );
      }

      if (!isValidUzPhone(phone)) {
        return context.render(
          renderStartForm({
            ...formState,
            error:
              "9 xonali telefon raqamini kiriting (masalan: 90 123 45 67).",
          }),
          { status: 400 },
        );
      }

      let existingUser = findUserByPhoneSql.runSync(db, { phone });
      let ownerId = existingUser?.id ?? crypto.randomUUID();

      if (!existingUser) {
        createUserSql.runSync(db, {
          id: ownerId,
          phone,
          passwordHash: hashPassword(randomBytes(16).toString("hex")),
        });
      }

      const result = createStoreSql.trySync(db, {
        id: crypto.randomUUID(),
        ownerId,
        slug,
        name,
        tagline,
      });

      if (result.error) {
        return context.render(
          renderStartForm({
            ...formState,
            error: `“${slug}” manzili allaqachon band. Boshqa nom tanlang.`,
          }),
          { status: 409 },
        );
      }

      return redirect(
        routes.stores.show.href({ slug: result.value.slug }),
        303,
      );
    },
    show(context) {
      const isPreview = context.url.searchParams.get("preview") === "1";
      const page = renderStorefront(
        context.params.slug,
        isPreview ? routes.stores.settings.href() : undefined,
      );
      if (!page) {
        return new Response("Do‘kon topilmadi", { status: 404 });
      }
      return context.render(page);
    },
    catalog(context) {
      const store = getStoreBySlugSql.runSync(db, {
        slug: context.params.slug,
      });
      if (!store) {
        return new Response("Do‘kon topilmadi", { status: 404 });
      }
      const products = listProductsByStoreSql.runSync(db, {
        storeId: store.id,
      });
      const isPreview = context.url.searchParams.get("preview") === "1";
      const cartCount = getCartCount(getStoreCart(context.session, store.slug));
      return context.render(
        renderStoreCatalog(store, products, isPreview, cartCount),
      );
    },
    product(context) {
      const store = getStoreBySlugSql.runSync(db, {
        slug: context.params.slug,
      });
      if (!store) {
        return new Response("Do‘kon topilmadi", { status: 404 });
      }
      const product = getProductByIdSql.runSync(db, {
        id: context.params.productId,
        storeId: store.id,
      });
      if (!product) {
        return new Response("Mahsulot topilmadi", { status: 404 });
      }
      const images = listProductImagesSql.runSync(db, {
        productId: product.id,
      });
      const cart = getStoreCart(context.session, store.slug);
      const cartCount = getCartCount(cart);
      const itemQty = cart[product.id] ?? 0;
      return context.render(
        renderStoreProduct(store, product, images, cartCount, itemQty),
      );
    },
    cart(context) {
      const store = getStoreBySlugSql.runSync(db, {
        slug: context.params.slug,
      });
      if (!store) {
        return new Response("Do‘kon topilmadi", { status: 404 });
      }
      const cart = getStoreCart(context.session, store.slug);
      const products = listProductsByStoreSql.runSync(db, {
        storeId: store.id,
      });
      const items = products
        .filter((p) => (cart[p.id] ?? 0) > 0)
        .map((p) => ({ ...p, quantity: cart[p.id] ?? 0 }));
      return context.render(renderStoreCart(store, items));
    },
    cartMap(context) {
      return redirect(
        routes.stores.cart.href({ slug: context.params.slug }),
        303,
      );
    },
    async cartAdd(context) {
      const store = getStoreBySlugSql.runSync(db, {
        slug: context.params.slug,
      });
      if (!store) {
        return new Response("Do‘kon topilmadi", { status: 404 });
      }
      const form = await context.request.formData();
      const productId = String(form.get("productId") ?? "").trim();
      const delta = Number.parseInt(String(form.get("delta") ?? "1"), 10) || 1;
      const redirectTo = String(
        form.get("redirectTo") ?? routes.stores.cart.href({ slug: store.slug }),
      );

      if (productId) {
        const cart = { ...getStoreCart(context.session, store.slug) };
        const nextQty = (cart[productId] ?? 0) + delta;
        if (nextQty > 0) {
          cart[productId] = nextQty;
        } else {
          delete cart[productId];
        }
        setStoreCart(context.session, store.slug, cart);
      }

      const safeRedirect = redirectTo.startsWith("/")
        ? redirectTo
        : routes.stores.cart.href({ slug: store.slug });
      return redirect(safeRedirect, 303);
    },
    async cartCheckout(context) {
      const store = getStoreBySlugSql.runSync(db, {
        slug: context.params.slug,
      });
      if (!store) {
        return new Response("Do‘kon topilmadi", { status: 404 });
      }

      const cart = getStoreCart(context.session, store.slug);
      const products = listProductsByStoreSql.runSync(db, {
        storeId: store.id,
      });
      const items = products
        .filter((p) => (cart[p.id] ?? 0) > 0)
        .map((p) => ({ ...p, quantity: cart[p.id] ?? 0 }));

      if (items.length === 0) {
        return redirect(routes.stores.catalog.href({ slug: store.slug }), 303);
      }

      const form = await context.request.formData();
      const phone = normalizePhone(String(form.get("phone") ?? ""));
      const location = String(form.get("location") ?? "").trim();
      const parsedLat = Number.parseFloat(String(form.get("lat") ?? ""));
      const parsedLng = Number.parseFloat(String(form.get("lng") ?? ""));
      const lat = Number.isFinite(parsedLat) ? parsedLat : null;
      const lng = Number.isFinite(parsedLng) ? parsedLng : null;

      if (!isValidUzPhone(phone)) {
        return context.render(
          renderStoreCart(store, items, {
            phone,
            location,
            error:
              "9 xonali telefon raqamini kiriting (masalan: 90 123 45 67).",
          }),
          { status: 400 },
        );
      }

      if (!location) {
        return context.render(
          renderStoreCart(store, items, {
            phone,
            location,
            error: "Yetkazib berish manzilini kiriting.",
          }),
          { status: 400 },
        );
      }

      const totalUzs = items.reduce(
        (sum, item) => sum + item.price_uzs * item.quantity,
        0,
      );
      const summaryTitle =
        items.length === 1
          ? `${items[0]!.title} × ${items[0]!.quantity}`
          : `${items.reduce((s, i) => s + i.quantity, 0)} ta mahsulot`;

      const customer = upsertCustomerSql.runSync(db, {
        id: crypto.randomUUID(),
        storeId: store.id,
        phone,
        location,
      });

      createOrderSql.runSync(db, {
        id: crypto.randomUUID(),
        storeId: store.id,
        customerId: customer.id,
        phone,
        location,
        lat,
        lng,
        totalUzs,
      });

      setStoreCart(context.session, store.slug, {});

      return context.render(
        renderOrderSuccess(
          store,
          { title: summaryTitle, price_uzs: totalUzs },
          { phone, location },
        ),
      );
    },
    async order(context) {
      const store = getStoreBySlugSql.runSync(db, {
        slug: context.params.slug,
      });
      if (!store) {
        return new Response("Do‘kon topilmadi", { status: 404 });
      }
      const product = getProductByIdSql.runSync(db, {
        id: context.params.productId,
        storeId: store.id,
      });
      if (!product) {
        return new Response("Mahsulot topilmadi", { status: 404 });
      }
      const images = listProductImagesSql.runSync(db, {
        productId: product.id,
      });

      const form = await context.request.formData();
      const phone = normalizePhone(String(form.get("phone") ?? ""));
      const location = String(form.get("location") ?? "").trim();
      const parsedLat = Number.parseFloat(String(form.get("lat") ?? ""));
      const parsedLng = Number.parseFloat(String(form.get("lng") ?? ""));
      const lat = Number.isFinite(parsedLat) ? parsedLat : null;
      const lng = Number.isFinite(parsedLng) ? parsedLng : null;

      if (!isValidUzPhone(phone)) {
        return redirect(
          routes.stores.product.href({
            slug: store.slug,
            productId: product.id,
          }),
          303,
        );
      }

      if (!location) {
        return redirect(
          routes.stores.product.href({
            slug: store.slug,
            productId: product.id,
          }),
          303,
        );
      }

      const customer = upsertCustomerSql.runSync(db, {
        id: crypto.randomUUID(),
        storeId: store.id,
        phone,
        location,
      });

      createOrderSql.runSync(db, {
        id: crypto.randomUUID(),
        storeId: store.id,
        customerId: customer.id,
        phone,
        location,
        lat: null,
        lng: null,
        totalUzs: product.price_uzs,
      });

      return context.render(
        renderOrderSuccess(store, product, { phone, location }),
      );
    },
  },
});

type CartStoreMap = Record<string, Record<string, number>>;

function getStoreCart(
  session: { get(key: string): unknown },
  slug: string,
): Record<string, number> {
  const all = session.get("cart");
  if (!all || typeof all !== "object") return {};
  const storeCart = (all as CartStoreMap)[slug];
  return storeCart && typeof storeCart === "object" ? storeCart : {};
}

function setStoreCart(
  session: {
    get(key: string): unknown;
    set(key: string, value: unknown): void;
  },
  slug: string,
  cart: Record<string, number>,
) {
  const existing = session.get("cart");
  const all: CartStoreMap =
    existing && typeof existing === "object"
      ? { ...(existing as CartStoreMap) }
      : {};
  all[slug] = cart;
  session.set("cart", all);
}

function getCartCount(cart: Record<string, number>): number {
  return Object.values(cart).reduce((sum, qty) => sum + qty, 0);
}

function renderCartButton(slug: string, count: number) {
  return (
    <div
      mix={[
        u.fixed(),
        u.insBottom("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
        u.insIe("16px"),
        u.z(20),
      ]}
    >
      <a
        href={routes.stores.cart.href({ slug })}
        aria-label={`Savat (${count})`}
        mix={[
          u.relative(),
          u.center(),
          u.is("56px"),
          u.bs("56px"),
          u.rounded("full"),
          u.bg("rgba(244, 244, 248, 0.88)"),
          u.backdropBlur("md"),
          u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
          u.shadow(
            "0 6px 20px rgba(0, 0, 0, 0.10), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
          ),
          u.textDecoration("none"),
          u.active(u.scale(0.93)),
          u.transition("transform", { duration: 140 }),
        ]}
      >
        <svg
          width={22}
          height={22}
          viewBox="0 0 24 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M6 6h15l-1.5 9h-12L5 3H2"
            stroke="#141416"
            stroke-width="2"
            stroke-linecap="round"
            stroke-linejoin="round"
          />
          <circle cx="9" cy="20" r="1.5" fill="#141416" />
          <circle cx="18" cy="20" r="1.5" fill="#141416" />
        </svg>
        {count > 0 ? (
          <span
            mix={[
              u.absolute(),
              u.insTop("-2px"),
              u.insIe("-2px"),
              u.center(),
              u.minIs("22px"),
              u.bs("22px"),
              u.pi(1),
              u.rounded("full"),
              u.bg("#141416"),
              u.fg("#ffffff"),
              u.fontSize("12px"),
              u.weight("semibold"),
              u.boxSizing("border-box"),
            ]}
          >
            {count}
          </span>
        ) : null}
      </a>
    </div>
  );
}

function formatStorePriceUzs(price: number): string {
  return `${price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} so‘m`;
}

function renderStoreCatalog(
  store: { slug: string; name: string },
  products: Array<{
    id: string;
    title: string;
    price_uzs: number;
    image_url: string | null;
  }>,
  isPreview: boolean,
  cartCount: number,
) {
  const suffix = isPreview ? "?preview=1" : "";
  return (
    <Document title={`Mahsulotlar — ${store.name}`}>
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
              href={`${routes.stores.show.href({ slug: store.slug })}${suffix}`}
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
              {store.name}
            </h1>

            <div aria-hidden="true" />
          </header>

          {products.length > 0 ? (
            <section
              aria-label="Mahsulotlar"
              mix={[
                u.grid(),
                u.gridTemplate({ columns: "repeat(2, minmax(0, 1fr))" }),
                u.gap(3),
                u.is("full"),
              ]}
            >
              {products.map((product) => (
                <a
                  key={product.id}
                  href={`${routes.stores.product.href({ slug: store.slug, productId: product.id })}${suffix}`}
                  mix={[
                    u.vstack({ gap: 2 }),
                    u.textDecoration("none"),
                    u.fg("#141416"),
                    u.active(u.scale(0.97)),
                    u.transition("transform", { duration: 140 }),
                  ]}
                >
                  <div
                    mix={[
                      u.center(),
                      u.is("full"),
                      u.aspect("square"),
                      u.rounded("18px"),
                      u.overflow("hidden"),
                      u.bg("#f2f2f7"),
                      u.border({ width: 1, color: "rgba(0, 0, 0, 0.06)" }),
                    ]}
                  >
                    {product.image_url ? (
                      <img
                        src={product.image_url}
                        alt={product.title}
                        mix={[u.is("full"), u.bs("full"), u.fit("cover")]}
                      />
                    ) : (
                      <svg
                        width={32}
                        height={32}
                        viewBox="0 0 24 24"
                        fill="none"
                        aria-hidden="true"
                      >
                        <rect
                          x="3"
                          y="4.5"
                          width="18"
                          height="15"
                          rx="3.5"
                          fill="#ffffff"
                        />
                        <circle cx="8.75" cy="9.5" r="1.6" fill="#c7c7cc" />
                        <path
                          d="M5.5 17.2 10.2 12.2a1.2 1.2 0 0 1 1.75 0l2.15 2.25 1.45-1.55a1.2 1.2 0 0 1 1.75 0L19.5 15.3v1.9a1.8 1.8 0 0 1-1.8 1.8H6.3a1.8 1.8 0 0 1-.8-1.8Z"
                          fill="#c7c7cc"
                        />
                      </svg>
                    )}
                  </div>
                  <div mix={[u.vstack({ gap: 0.5 }), u.pi(1)]}>
                    <span
                      mix={[
                        u.fontSize("15px"),
                        u.weight("medium"),
                        u.fg("#141416"),
                      ]}
                    >
                      {product.title}
                    </span>
                    <span
                      mix={[
                        u.fontSize("14px"),
                        u.weight("semibold"),
                        u.fg("#6e6e73"),
                      ]}
                    >
                      {formatStorePriceUzs(product.price_uzs)}
                    </span>
                  </div>
                </a>
              ))}
            </section>
          ) : (
            <p mix={[u.fontSize("14px"), u.fg("#6e6e73"), u.pbs(6)]}>
              Hozircha mahsulotlar qo‘shilmagan.
            </p>
          )}
        </div>
        {renderCartButton(store.slug, cartCount)}
      </main>
    </Document>
  );
}

function renderStoreProduct(
  store: { slug: string; name: string },
  product: {
    id: string;
    title: string;
    description: string;
    price_uzs: number;
  },
  images: Array<{ id: string; url: string }>,
  cartCount: number,
  itemQty: number,
) {
  const productHref = routes.stores.product.href({
    slug: store.slug,
    productId: product.id,
  });

  return (
    <Document title={`${product.title} — ${store.name}`}>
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
              href={routes.stores.catalog.href({ slug: store.slug })}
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
              {product.title}
            </h1>

            <div aria-hidden="true" />
          </header>

          {images.length > 0 ? (
            <div
              mix={[
                u.grid(),
                u.gridTemplate({
                  columns:
                    images.length === 1 ? "1fr" : "repeat(2, minmax(0, 1fr))",
                }),
                u.gap(3),
                u.is("full"),
              ]}
            >
              {images.map((image, index) => (
                <div
                  key={image.id}
                  mix={[
                    u.is("full"),
                    u.aspect("square"),
                    u.rounded("20px"),
                    u.overflow("hidden"),
                    u.bg("#f2f2f7"),
                    u.border({ width: 1, color: "rgba(0, 0, 0, 0.06)" }),
                  ]}
                >
                  <img
                    src={image.url}
                    alt={`${product.title} — ${index + 1}`}
                    mix={[u.is("full"), u.bs("full"), u.fit("cover")]}
                  />
                </div>
              ))}
            </div>
          ) : null}

          <div mix={[u.vstack({ gap: 2 }), u.is("full")]}>
            <div
              mix={[
                u.hstack({ justify: "between", align: "center", gap: 3 }),
                u.is("full"),
              ]}
            >
              <span
                mix={[
                  u.fontSize("22px"),
                  u.weight("semibold"),
                  u.tracking("-0.02em"),
                  u.fg("#141416"),
                ]}
              >
                {formatStorePriceUzs(product.price_uzs)}
              </span>

              <form
                method="post"
                action={routes.stores.cartAdd.href({ slug: store.slug })}
                mix={[u.hstack({ gap: 2, align: "center" })]}
              >
                <input type="hidden" name="productId" value={product.id} />
                <input type="hidden" name="delta" value="1" />
                <input type="hidden" name="redirectTo" value={productHref} />
                {itemQty > 0 ? (
                  <span
                    mix={[
                      u.fontSize("14px"),
                      u.weight("semibold"),
                      u.fg("#6e6e73"),
                    ]}
                  >
                    {itemQty} ta
                  </span>
                ) : null}
                <button
                  type="submit"
                  aria-label="Savatga qo‘shish"
                  mix={[
                    u.appearance(),
                    u.cursor("pointer"),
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
                    u.active(u.scale(0.93)),
                    u.transition("transform", { duration: 140 }),
                  ]}
                >
                  <svg
                    width={20}
                    height={20}
                    viewBox="0 0 24 24"
                    fill="none"
                    aria-hidden="true"
                  >
                    <path
                      d="M12 5v14M5 12h14"
                      stroke="#141416"
                      stroke-width="2.2"
                      stroke-linecap="round"
                    />
                  </svg>
                </button>
              </form>
            </div>

            {product.description ? (
              <p
                mix={[
                  u.m(0),
                  u.fontSize("15px"),
                  u.leading(1.45),
                  u.fg("#5e5e63"),
                ]}
              >
                {product.description}
              </p>
            ) : null}
          </div>
        </div>
        {renderCartButton(store.slug, cartCount)}
      </main>
    </Document>
  );
}

function renderStoreCart(
  store: { slug: string; name: string },
  items: Array<{
    id: string;
    title: string;
    price_uzs: number;
    image_url: string | null;
    quantity: number;
  }>,
  state: { phone?: string; location?: string; error?: string } = {},
) {
  const totalUzs = items.reduce(
    (sum, item) => sum + item.price_uzs * item.quantity,
    0,
  );
  const cartHref = routes.stores.cart.href({ slug: store.slug });

  return (
    <Document title={`Savat — ${store.name}`}>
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
              href={routes.stores.catalog.href({ slug: store.slug })}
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
              Savat
            </h1>

            <div aria-hidden="true" />
          </header>

          {items.length === 0 ? (
            <p mix={[u.fontSize("15px"), u.fg("#6e6e73"), u.pbs(6)]}>
              Savatingiz bo‘sh.
            </p>
          ) : (
            <>
              <section mix={[u.vstack({ gap: 2.5 }), u.is("full")]}>
                {items.map((item) => (
                  <div
                    key={item.id}
                    mix={[
                      u.hstack({
                        justify: "between",
                        align: "center",
                        gap: 3,
                      }),
                      u.is("full"),
                      u.p(3, 3.5),
                      u.rounded("20px"),
                      u.bg("#f2f2f7"),
                      u.boxSizing("border-box"),
                    ]}
                  >
                    <div
                      mix={[u.hstack({ gap: 3, align: "center" }), u.minIs(0)]}
                    >
                      <div
                        mix={[
                          u.center(),
                          u.is("48px"),
                          u.bs("48px"),
                          u.shrink(0),
                          u.rounded("12px"),
                          u.overflow("hidden"),
                          u.bg("#e5e5ea"),
                        ]}
                      >
                        {item.image_url ? (
                          <img
                            src={item.image_url}
                            alt={item.title}
                            mix={[u.is("full"), u.bs("full"), u.fit("cover")]}
                          />
                        ) : null}
                      </div>
                      <div mix={[u.vstack({ gap: 0.5 }), u.minIs(0)]}>
                        <span
                          mix={[
                            u.fontSize("15px"),
                            u.weight("medium"),
                            u.fg("#141416"),
                          ]}
                        >
                          {item.title}
                        </span>
                        <span mix={[u.fontSize("13px"), u.fg("#6e6e73")]}>
                          {formatStorePriceUzs(item.price_uzs)}
                        </span>
                      </div>
                    </div>

                    <div mix={[u.hstack({ gap: 1.5, align: "center" })]}>
                      <form
                        method="post"
                        action={routes.stores.cartAdd.href({
                          slug: store.slug,
                        })}
                      >
                        <input type="hidden" name="productId" value={item.id} />
                        <input type="hidden" name="delta" value="-1" />
                        <input
                          type="hidden"
                          name="redirectTo"
                          value={cartHref}
                        />
                        <button
                          type="submit"
                          aria-label="Kamaytirish"
                          mix={[
                            u.appearance(),
                            u.cursor("pointer"),
                            u.center(),
                            u.is("30px"),
                            u.bs("30px"),
                            u.rounded("full"),
                            u.border("none"),
                            u.bg("#ffffff"),
                            u.fg("#141416"),
                            u.fontSize("16px"),
                            u.weight("semibold"),
                          ]}
                        >
                          −
                        </button>
                      </form>

                      <span
                        mix={[
                          u.minIs("20px"),
                          u.textAlign("center"),
                          u.fontSize("14px"),
                          u.weight("semibold"),
                        ]}
                      >
                        {item.quantity}
                      </span>

                      <form
                        method="post"
                        action={routes.stores.cartAdd.href({
                          slug: store.slug,
                        })}
                      >
                        <input type="hidden" name="productId" value={item.id} />
                        <input type="hidden" name="delta" value="1" />
                        <input
                          type="hidden"
                          name="redirectTo"
                          value={cartHref}
                        />
                        <button
                          type="submit"
                          aria-label="Ko‘paytirish"
                          mix={[
                            u.appearance(),
                            u.cursor("pointer"),
                            u.center(),
                            u.is("30px"),
                            u.bs("30px"),
                            u.rounded("full"),
                            u.border("none"),
                            u.bg("#ffffff"),
                            u.fg("#141416"),
                            u.fontSize("16px"),
                            u.weight("semibold"),
                          ]}
                        >
                          +
                        </button>
                      </form>
                    </div>
                  </div>
                ))}
              </section>

              <div
                mix={[
                  u.hstack({ justify: "between", align: "center" }),
                  u.is("full"),
                  u.pi(1),
                ]}
              >
                <span mix={[u.fontSize("15px"), u.fg("#6e6e73")]}>Jami</span>
                <span
                  mix={[
                    u.fontSize("20px"),
                    u.weight("semibold"),
                    u.fg("#141416"),
                  ]}
                >
                  {formatStorePriceUzs(totalUzs)}
                </span>
              </div>

              {state.error ? (
                <div
                  role="alert"
                  mix={[
                    u.is("full"),
                    u.p(3, 4),
                    u.rounded("18px"),
                    u.bg("#fee2e2"),
                    u.fg("#991b1b"),
                    u.fontSize("14px"),
                    u.weight("medium"),
                    u.textAlign("center"),
                    u.boxSizing("border-box"),
                  ]}
                >
                  {state.error}
                </div>
              ) : null}

              <form
                method="post"
                action={routes.stores.cartCheckout.href({ slug: store.slug })}
                mix={[u.vstack({ gap: 3.5 }), u.is("full")]}
              >
                <div mix={[u.vstack({ gap: 1.5 }), u.is("full")]}>
                  <span
                    mix={[
                      u.fontSize("13px"),
                      u.weight("medium"),
                      u.fg("#6e6e73"),
                    ]}
                  >
                    Telefon raqam
                  </span>
                  <PhoneInput defaultValue={state.phone} />
                </div>

                <div mix={[u.vstack({ gap: 1.5 }), u.is("full")]}>
                  <span
                    mix={[
                      u.fontSize("13px"),
                      u.weight("medium"),
                      u.fg("#6e6e73"),
                    ]}
                  >
                    Manzil
                  </span>
                  <LocationPicker
                    initialLocation={state.location}
                    mapUrl={routes.stores.cartMap.href({ slug: store.slug })}
                  />
                </div>

                <button
                  type="submit"
                  mix={[
                    u.appearance(),
                    u.cursor("pointer"),
                    u.center(),
                    u.is("full"),
                    u.p(3.5, 4),
                    u.rounded("full"),
                    u.border("none"),
                    u.bg("#141416"),
                    u.fg("#ffffff"),
                    u.fontSize("16px"),
                    u.weight("semibold"),
                    u.active(u.scale(0.98)),
                    u.transition("transform", { duration: 140 }),
                  ]}
                >
                  Buyurtma berish
                </button>
              </form>
            </>
          )}
        </div>
      </main>
    </Document>
  );
}

function renderOrderSuccess(
  store: { slug: string; name: string },
  product: { title: string; price_uzs: number },
  order: { phone: string; location: string },
) {
  return (
    <Document title={`Buyurtma qabul qilindi — ${store.name}`}>
      <main
        mix={[
          u.grid(),
          u.minBs("100dvh"),
          u.is("full"),
          u.bg("#ffffff"),
          u.fg("#141416"),
          u.p(6, 5),
          u.boxSizing("border-box"),
          u.place({ items: "center" }),
        ]}
      >
        <div
          mix={[
            u.vstack({ gap: 5, align: "center" }),
            u.is("full"),
            u.maxIs("380px"),
            u.textAlign("center"),
          ]}
        >
          <div
            mix={[
              u.center(),
              u.is("72px"),
              u.bs("72px"),
              u.rounded("full"),
              u.bg({
                image: "linear-gradient(180deg, #62f27a 0%, #22c744 100%)",
              }),
              u.shadow("0 10px 24px rgba(34, 199, 68, 0.28)"),
            ]}
          >
            <svg
              width={34}
              height={34}
              viewBox="0 0 24 24"
              fill="none"
              aria-hidden="true"
            >
              <path
                d="M5 12.5 9.8 17 19 7.5"
                stroke="#ffffff"
                stroke-width="2.8"
                stroke-linecap="round"
                stroke-linejoin="round"
              />
            </svg>
          </div>

          <div mix={[u.vstack({ gap: 1 })]}>
            <h1
              mix={[
                u.m(0),
                u.fontSize("22px"),
                u.weight("semibold"),
                u.tracking("-0.02em"),
              ]}
            >
              Buyurtma qabul qilindi
            </h1>
            <p mix={[u.m(0), u.fontSize("15px"), u.fg("#5e5e63")]}>
              Tez orada siz bilan bog‘lanamiz.
            </p>
          </div>

          <div
            mix={[
              u.vstack({ gap: 2 }),
              u.is("full"),
              u.p(4),
              u.rounded("20px"),
              u.bg("#f2f2f7"),
              u.textAlign("start"),
              u.boxSizing("border-box"),
            ]}
          >
            <div mix={[u.hstack({ justify: "between", gap: 3 })]}>
              <span mix={[u.fontSize("14px"), u.fg("#6e6e73")]}>Mahsulot</span>
              <span mix={[u.fontSize("14px"), u.weight("medium")]}>
                {product.title}
              </span>
            </div>
            <div mix={[u.hstack({ justify: "between", gap: 3 })]}>
              <span mix={[u.fontSize("14px"), u.fg("#6e6e73")]}>Narxi</span>
              <span mix={[u.fontSize("14px"), u.weight("semibold")]}>
                {formatStorePriceUzs(product.price_uzs)}
              </span>
            </div>
            <div mix={[u.hstack({ justify: "between", gap: 3 })]}>
              <span mix={[u.fontSize("14px"), u.fg("#6e6e73")]}>Telefon</span>
              <span mix={[u.fontSize("14px"), u.weight("medium")]}>
                {order.phone}
              </span>
            </div>
            <div mix={[u.hstack({ justify: "between", gap: 3 })]}>
              <span mix={[u.fontSize("14px"), u.fg("#6e6e73")]}>Manzil</span>
              <span mix={[u.fontSize("14px"), u.weight("medium")]}>
                {order.location}
              </span>
            </div>
          </div>

          <a
            href={routes.stores.catalog.href({ slug: store.slug })}
            mix={[
              u.center(),
              u.is("full"),
              u.p(3.5, 4),
              u.rounded("full"),
              u.bg("rgba(244, 244, 248, 0.82)"),
              u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
              u.fg("#141416"),
              u.fontSize("15px"),
              u.weight("semibold"),
              u.textDecoration("none"),
              u.boxSizing("border-box"),
            ]}
          >
            Do‘konga qaytish
          </a>
        </div>
      </main>
    </Document>
  );
}
