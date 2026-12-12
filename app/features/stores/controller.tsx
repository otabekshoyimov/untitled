import { randomBytes } from "node:crypto";
import * as u from "@sdxc/u";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { db } from "../../db.ts";
import { routes } from "../../routes.ts";
import { Document } from "../../shared/document.tsx";
import { DpadIsland, type DpadItem } from "../../shared/public/dpad.tsx";
import { inputStyle, PhoneInput, SectionShell } from "../../shared/ui.tsx";
import {
  hashPassword,
  isValidUzPhone,
  normalizePhone,
} from "../auth/controller.tsx";
import createUserSql from "../auth/create.sql";
import findUserByPhoneSql from "../auth/find-by-phone.sql";
import createStoreSql from "./create.sql";
import getStoreBySlugSql from "./get-by-slug.sql";
import listStoresSql from "./list.sql";

interface StartFormState {
  name?: string;
  slug?: string;
  phone?: string;
  tagline?: string;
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
            u.gridTemplate({ columns: "repeat(2, minmax(0, 1fr))" }),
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

function renderStorefront(slug: string) {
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
    <Document title={`${store.name} — untitled`}>
      <main
        mix={[
          u.relative(),
          u.grid(),
          u.minBs("100dvh"),
          u.is("full"),
          u.bg("#ffffff"),
          u.fg("#141416"),
          u.p(6, 5),
          u.boxSizing("border-box"),
          u.gridTemplate({ rows: "auto 1fr auto" }),
          u.place({ items: "center" }),
          u.overflow("hidden"),
        ]}
      >
        <header
          mix={[
            u.vstack({ gap: 1.5, align: "center" }),
            u.textAlign("center"),
            u.maxIs("440px"),
            u.pbs(5),
          ]}
        >
          <h1
            mix={[
              u.m(0),
              u.fontSize("18px"),
              u.weight("semibold"),
              u.tracking("-0.02em"),
              u.fg("#141416"),
            ]}
          >
            {store.name}
          </h1>
          <p
            mix={[
              u.m(0),
              u.fontSize("15px"),
              u.leading(1.45),
              u.fg("#5e5e63"),
              u.balance(),
            ]}
          >
            {store.tagline || `${store.slug}.untitled.uz`}
          </p>
        </header>

        <section
          aria-label="Do‘kon navigatsiyasi"
          mix={[u.center(), u.is("full")]}
        >
          <DpadIsland
            homeHref={routes.stores.show.href({ slug: store.slug })}
            items={dpadItems}
          />
        </section>

        <footer
          mix={[
            u.pbe(2),
            u.textAlign("center"),
            u.fontSize("12px"),
            u.fg("#68686d"),
            u.tracking("-0.005em"),
            u.userSelect("none"),
          ]}
        >
          {store.slug}.untitled.uz · Boshqarish uchun strelkalardan foydalaning
        </footer>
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
      const page = renderStorefront(context.params.slug);
      if (!page) {
        return new Response("Do‘kon topilmadi", { status: 404 });
      }
      return context.render(page);
    },
  },
});
