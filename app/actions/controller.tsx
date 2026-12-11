import * as u from "@sdxc/u";
import { createController } from "remix/router";

import { assets } from "../assets.ts";
import { routes } from "../routes.ts";
import { Document } from "./document.tsx";
import {
  DpadIsland,
  StoreComposerIsland,
  type DpadItem,
} from "./public/islands.tsx";

type SectionId = "stores" | "payments" | "telegram" | "start";

interface ChatBubble {
  id: string;
  from: "user" | "system";
  text: string;
  meta?: string;
}

interface RichPreviewCard {
  title: string;
  subtitle: string;
  price: string;
  badge: string;
}

interface SectionContent {
  id: SectionId;
  href: string;
  label: string;
  badge?: number;
  headerTitle: string;
  headerSubtitle: string;
  messages: ChatBubble[];
  cards?: RichPreviewCard[];
  chips?: string[];
}

const SECTION_IDS: readonly SectionId[] = [
  "stores",
  "payments",
  "telegram",
  "start",
];

const SECTIONS: Record<SectionId, SectionContent> = {
  stores: {
    id: "stores",
    href: routes.stores.href(),
    label: "Do‘konlar",
    badge: 4,
    headerTitle: "Tayyor Do‘konlar",
    headerSubtitle: "4 ta mahalliy shablon · UZS",
    messages: [
      {
        id: "s1",
        from: "user",
        text: "untitled’da mahalliy do‘kon qanday ko‘rinadi?",
      },
      {
        id: "s2",
        from: "system",
        text: "Toshkent va viloyatlar uchun tezkor, mobilga mos do‘konlar — narxlar so‘mda, ortiqcha bezaklarsiz.",
      },
    ],
    cards: [
      {
        title: "Chorsu Roasters",
        subtitle: "Qahva · Toshkent",
        price: "185 000 so‘m",
        badge: "Jonli",
      },
      {
        title: "Ikat Studio",
        subtitle: "Ipak matolar · Marg‘ilon",
        price: "640 000 so‘m",
        badge: "Jonli",
      },
      {
        title: "Toshkent Tech",
        subtitle: "Gadjetlar · Tezkor yetkazish",
        price: "1 290 000 so‘m",
        badge: "Jonli",
      },
      {
        title: "Anor Bakery",
        subtitle: "Pishiriqlar · Chilonzor",
        price: "95 000 so‘m",
        badge: "Jonli",
      },
    ],
  },
  payments: {
    id: "payments",
    href: routes.payments.href(),
    label: "To‘lovlar",
    headerTitle: "Mahalliy To‘lovlar",
    headerSubtitle: "So‘mda tezkor qabul",
    messages: [
      {
        id: "p1",
        from: "user",
        text: "Qaysi to‘lov tizimlari tayyor ulangan?",
      },
      {
        id: "p2",
        from: "system",
        text: "O‘zbekistondagi barcha asosiy to‘lovlar bir joyda — valyuta konvertatsiyasisiz va ortiqcha sozlashlarsiz.",
      },
      {
        id: "p3",
        from: "system",
        text: "Humo va Uzcard kartalari, avtomatik cheklar hamda kuryerga naqd to‘lov qo‘llab-quvvatlanadi.",
        meta: "UZS · 0% qo‘shimcha ustama",
      },
    ],
    chips: ["Payme", "Click", "Uzum Pay", "Humo", "Uzcard", "Naqd"],
  },
  telegram: {
    id: "telegram",
    href: routes.telegram.href(),
    label: "Telegram",
    headerTitle: "Telegram va Yetkazish",
    headerSubtitle: "Mijozlaringiz bor joyda soting",
    messages: [
      {
        id: "t1",
        from: "user",
        text: "Mijozlarim Telegram orqali buyurtma beradi. Ilovadan chiqishi shartmi?",
      },
      {
        id: "t2",
        from: "system",
        text: "Yo‘q. Har bir do‘kon avtomatik Telegram Mini App va buyurtma boti bilan birga ishlaydi.",
      },
      {
        id: "t3",
        from: "system",
        text: "Toshkent bo‘ylab Yandex Delivery, viloyatlarga esa BTS va Fargo orqali yetkazib bering.",
        meta: "Veb + Telegram sinxron",
      },
    ],
    chips: [
      "Telegram Mini App",
      "Buyurtma Boti",
      "Yandex Delivery",
      "BTS Express",
      "Fargo",
    ],
  },
  start: {
    id: "start",
    href: routes.start.href(),
    label: "Boshlash",
    headerTitle: "untitled",
    headerSubtitle: "iMessage · Do‘kon ochish",
    messages: [
      {
        id: "st1",
        from: "system",
        text: "Salom! Do‘koningiz nomini sinab ko‘ring — quyida yozib yuboring.",
      },
    ],
  },
};

const DPAD_ITEMS: DpadItem[] = SECTION_IDS.map((id) => ({
  id,
  href: SECTIONS[id].href,
  label: SECTIONS[id].label,
  badge: SECTIONS[id].badge,
}));

function renderHome() {
  return (
    <Document title="untitled">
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
            untitled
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
            O‘zbekiston uchun yaratilgan mahalliy tijorat platformasi.
            <br />
            Payme, Click va Telegram orqali do‘koningizni daqiqalarda oching.
          </p>
        </header>

        <section
          aria-label="Asosiy navigatsiya"
          mix={[u.center(), u.is("full")]}
        >
          <DpadIsland homeHref={routes.home.href()} items={DPAD_ITEMS} />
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
          Boshqarish uchun strelkalardan foydalaning · Ochish uchun Enter
        </footer>
      </main>
    </Document>
  );
}

function renderSection(sectionId: SectionId) {
  const activeSection = SECTIONS[sectionId];

  return (
    <Document title={`${activeSection.headerTitle} — untitled`}>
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
            u.vstack(),
            u.is("full"),
            u.maxIs("520px"),
            u.minBs("100dvh"),
            u.p(5, 5),
            u.boxSizing("border-box"),
          ]}
        >
          <header
            mix={[
              u.hstack({ gap: 3, align: "center", justify: "between" }),
              u.pbe(4),
              u.borderEdge("block-end", {
                width: 1,
                color: "rgba(0, 0, 0, 0.07)",
              }),
            ]}
          >
            <a
              href={routes.home.href()}
              mix={[
                u.hstack({ gap: 1.5, align: "center" }),
                u.p(1.5, 3),
                u.rounded("full"),
                u.bg("#f2f2f7"),
                u.fg("#141416"),
                u.fontSize("13px"),
                u.weight("medium"),
                u.textDecoration("none"),
                u.active(u.scale(0.96)),
              ]}
            >
              ← Orqaga
            </a>

            <div mix={[u.hstack({ gap: 2.5, align: "center" })]}>
              <div
                mix={[
                  u.center(),
                  u.is("32px"),
                  u.bs("32px"),
                  u.rounded("full"),
                  u.bg("#cc0000"),
                ]}
              >
                <svg
                  width={18}
                  height={18}
                  viewBox="0 0 56 56"
                  fill="none"
                  aria-hidden="true"
                  mix={[u.block()]}
                >
                  <circle
                    cx="28"
                    cy="28"
                    r="26"
                    fill="#ffffff"
                    fill-opacity="0.18"
                  />
                  <path
                    d="M17 19C17 16.7909 18.7909 15 21 15C23.2091 15 25 16.7909 25 19V30C25 32.2091 23.2091 34 21 34C18.7909 34 17 32.2091 17 30V19Z"
                    fill="#ffffff"
                  />
                  <path
                    d="M31 19C31 16.7909 32.7909 15 35 15C37.2091 15 39 16.7909 39 19V30C39 32.2091 37.2091 34 35 34C32.7909 34 31 32.2091 31 30V19Z"
                    fill="#ffffff"
                  />
                  <rect
                    x="22"
                    y="39"
                    width="12"
                    height="4.5"
                    rx="2.25"
                    fill="#ffffff"
                  />
                </svg>
              </div>
              <div mix={[u.vstack({ gap: 0.5 })]}>
                <h1
                  mix={[
                    u.m(0),
                    u.fontSize("15px"),
                    u.weight("semibold"),
                    u.fg("#141416"),
                    u.leading(1.15),
                  ]}
                >
                  {activeSection.headerTitle}
                </h1>
                <span
                  mix={[u.fontSize("12px"), u.fg("#6e6e73"), u.leading(1.15)]}
                >
                  {activeSection.headerSubtitle}
                </span>
              </div>
            </div>
          </header>

          <nav
            aria-label="Bo‘limlar"
            mix={[
              u.hstack({ gap: 1.5, align: "center", justify: "center" }),
              u.pb(3.5),
              u.borderEdge("block-end", {
                width: 1,
                color: "rgba(0, 0, 0, 0.05)",
              }),
            ]}
          >
            {SECTION_IDS.map((id) => {
              const sec = SECTIONS[id];
              const isCurrent = activeSection.id === id;
              return (
                <a
                  key={id}
                  href={sec.href}
                  aria-current={isCurrent ? "page" : undefined}
                  mix={[
                    u.p(1.5, 3.5),
                    u.rounded("full"),
                    u.fontSize("13px"),
                    u.weight("medium"),
                    u.textDecoration("none"),
                    u.if(isCurrent, [u.bg("#141416"), u.fg("#ffffff")]),
                    u.if(!isCurrent, [u.bg("#f2f2f7"), u.fg("#525257")]),
                  ]}
                >
                  {sec.label}
                </a>
              );
            })}
          </nav>

          <section mix={[u.vstack({ gap: 3 }), u.pb(6), u.grow(1)]}>
            {activeSection.messages.map((msg) => {
              const isUser = msg.from === "user";
              return (
                <div
                  key={msg.id}
                  mix={[
                    u.vstack({ gap: 1, align: isUser ? "end" : "start" }),
                    u.is("full"),
                  ]}
                >
                  <div
                    mix={[
                      u.maxIs("85%"),
                      u.p(3, 4),
                      u.fontSize("15px"),
                      u.leading(1.45),
                      u.rounded("20px"),
                      u.if(isUser, [
                        u.bg("#007aff"),
                        u.fg("#ffffff"),
                        u.roundedCorner("end-end", "6px"),
                      ]),
                      u.if(!isUser, [
                        u.bg("#f2f2f7"),
                        u.fg("#141416"),
                        u.roundedCorner("end-start", "6px"),
                      ]),
                    ]}
                  >
                    {msg.text}
                  </div>
                  {msg.meta ? (
                    <span
                      mix={[u.fontSize("11px"), u.fg("#7a7a80"), u.pi(1.5)]}
                    >
                      {msg.meta}
                    </span>
                  ) : null}
                </div>
              );
            })}

            {activeSection.cards ? (
              <div
                mix={[
                  u.grid(),
                  u.gridTemplate({ columns: "repeat(2, minmax(0, 1fr))" }),
                  u.gap(2.5),
                  u.pbs(1),
                ]}
              >
                {activeSection.cards.map((card) => (
                  <div
                    key={card.title}
                    mix={[
                      u.vstack({ gap: 1.5, justify: "between" }),
                      u.p(3.5),
                      u.rounded("18px"),
                      u.bg("#f7f7f9"),
                      u.border({ width: 1, color: "rgba(0, 0, 0, 0.06)" }),
                    ]}
                  >
                    <div
                      mix={[
                        u.hstack({
                          align: "center",
                          justify: "between",
                          gap: 1,
                        }),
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
                        {card.title}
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
                        {card.badge}
                      </span>
                    </div>
                    <span mix={[u.fontSize("12px"), u.fg("#6e6e73")]}>
                      {card.subtitle}
                    </span>
                    <span
                      mix={[
                        u.fontSize("13px"),
                        u.weight("semibold"),
                        u.fg("#141416"),
                        u.tabularNums(),
                        u.pbs(0.5),
                      ]}
                    >
                      {card.price}
                    </span>
                  </div>
                ))}
              </div>
            ) : null}

            {activeSection.chips ? (
              <div mix={[u.flex(), u.flexWrap("wrap"), u.gap(2), u.pbs(1)]}>
                {activeSection.chips.map((chip) => (
                  <span
                    key={chip}
                    mix={[
                      u.p(2, 3.5),
                      u.rounded("full"),
                      u.bg("#f2f2f7"),
                      u.fg("#141416"),
                      u.fontSize("13px"),
                      u.weight("medium"),
                    ]}
                  >
                    {chip}
                  </span>
                ))}
              </div>
            ) : null}

            {activeSection.id === "start" ? <StoreComposerIsland /> : null}
          </section>
        </div>
      </main>
    </Document>
  );
}

export default createController(routes, {
  actions: {
    async assets(context) {
      return (
        (await assets.fetch(context.request)) ??
        new Response("Not Found", { status: 404 })
      );
    },
    home(context) {
      return context.render(renderHome());
    },
    stores(context) {
      return context.render(renderSection("stores"));
    },
    payments(context) {
      return context.render(renderSection("payments"));
    },
    telegram(context) {
      return context.render(renderSection("telegram"));
    },
    start(context) {
      return context.render(renderSection("start"));
    },
  },
});
