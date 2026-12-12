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
import findDomainsByStoreSql from "../domains/find-by-store.sql";
import createStoreSql from "./create.sql";
import { CustomerStoreLandingPage } from "./customer-store-landing-page.tsx";
import findStoreByOwnerSql from "./find-by-owner.sql";
import getStoreBySlugSql from "./get-by-slug.sql";
import listStoresSql from "./list.sql";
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
      href: routes.stores.show.href({ slug: store.slug }),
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
  },
});
