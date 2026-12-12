import * as u from "@sdxc/u";
import type { Handle, RemixNode } from "remix/component";

import { routes } from "../routes.ts";
import { Document } from "./document.tsx";

export type SectionTab = "stores" | "payments" | "telegram" | "start";

export interface ChatBubble {
  id: string;
  from: "user" | "system";
  text: string;
  meta?: string;
}

export const inputStyle = [
  u.p(3, 3.5),
  u.rounded("14px"),
  u.border({ width: 1, color: "rgba(0, 0, 0, 0.12)" }),
  u.bg("#ffffff"),
  u.fg("#141416"),
  u.fontSize("16px"),
  u.raw({ fontFamily: "inherit", outline: "none" }),
  u.focusVisible(u.border("#007aff")),
];

export { PhoneInput } from "./public/phone-input.tsx";

export function BrandMark(
  handle: Handle<{ size?: number; compact?: boolean }>,
) {
  return () => {
    const compact = Boolean(handle.props.compact);
    const size = handle.props.size ?? (compact ? 18 : 48);

    return (
      <svg
        width={size}
        height={size}
        viewBox="0 0 56 56"
        fill="none"
        aria-hidden="true"
        mix={[u.block()]}
      >
        <circle
          cx="28"
          cy="28"
          r="26"
          fill={compact ? "#ffffff" : "#cc0000"}
          fill-opacity={compact ? "0.18" : "1"}
        />
        <path
          d="M17 19C17 16.7909 18.7909 15 21 15C23.2091 15 25 16.7909 25 19V30C25 32.2091 23.2091 34 21 34C18.7909 34 17 32.2091 17 30V19Z"
          fill="#ffffff"
        />
        <path
          d="M31 19C31 16.7909 32.7909 15 35 15C37.2091 15 39 16.7909 39 19V30C39 32.2091 37.2091 34 35 34C32.7909 34 31 32.2091 31 30V19Z"
          fill="#ffffff"
        />
        <rect x="22" y="39" width="12" height="4.5" rx="2.25" fill="#ffffff" />
      </svg>
    );
  };
}

const SECTION_TABS: readonly { id: SectionTab; label: string; href: string }[] =
  [
    { id: "stores", label: "Do‘konlar", href: routes.stores.index.href() },
    { id: "payments", label: "To‘lovlar", href: routes.info.payments.href() },
    { id: "telegram", label: "Telegram", href: routes.info.telegram.href() },
    { id: "start", label: "Boshlash", href: routes.stores.start.href() },
  ];

export function SectionShell(
  handle: Handle<{
    current: SectionTab;
    title: string;
    subtitle: string;
    messages: ChatBubble[];
    children?: RemixNode;
  }>,
) {
  return () => {
    const { current, title, subtitle, messages, children } = handle.props;

    return (
      <Document title={`${title} — untitled`}>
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
              u.p(4, 4),
              u.media("(min-width: 480px)", u.p(5, 5)),
              u.safeAreaPadding("top", "16px"),
              u.safeAreaPadding("bottom", "20px"),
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
                href={routes.auth.home.href()}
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
                  <BrandMark compact />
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
                    {title}
                  </h1>
                  <span
                    mix={[u.fontSize("12px"), u.fg("#6e6e73"), u.leading(1.15)]}
                  >
                    {subtitle}
                  </span>
                </div>
              </div>
            </header>

            <nav
              aria-label="Bo‘limlar"
              mix={[
                u.hstack({ gap: 1.5, align: "center" }),
                u.media("(min-width: 480px)", u.justify("center")),
                u.overflowX("auto"),
                u.noScrollbar(),
                u.pb(3),
                u.borderEdge("block-end", {
                  width: 1,
                  color: "rgba(0, 0, 0, 0.05)",
                }),
              ]}
            >
              {SECTION_TABS.map((tab) => {
                const isCurrent = tab.id === current;
                return (
                  <a
                    key={tab.id}
                    href={tab.href}
                    aria-current={isCurrent ? "page" : undefined}
                    mix={[
                      u.p(2, 3.5),
                      u.rounded("full"),
                      u.fontSize("13px"),
                      u.weight("medium"),
                      u.nowrap(),
                      u.shrink(0),
                      u.textDecoration("none"),
                      u.if(isCurrent, [u.bg("#141416"), u.fg("#ffffff")]),
                      u.if(!isCurrent, [u.bg("#f2f2f7"), u.fg("#525257")]),
                    ]}
                  >
                    {tab.label}
                  </a>
                );
              })}
            </nav>

            <section mix={[u.vstack({ gap: 3 }), u.pb(6), u.grow(1)]}>
              {messages.map((msg) => {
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
              {children}
            </section>
          </div>
        </main>
      </Document>
    );
  };
}
