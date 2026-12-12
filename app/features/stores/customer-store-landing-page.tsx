import * as u from "@sdxc/u";
import type { Handle } from "remix/component";

import { Document } from "../../shared/document.tsx";
import { DpadIsland, type DpadItem } from "../../shared/public/dpad.tsx";

export interface CustomerStoreLandingPageProps {
  title: string;
  tagline: string;
  homeHref: string;
  footerText: string;
  items: DpadItem[];
  previewBackHref?: string;
}

export function CustomerStoreLandingPage(
  handle: Handle<CustomerStoreLandingPageProps>,
) {
  return () => {
    const { title, tagline, homeHref, footerText, items, previewBackHref } =
      handle.props;

    return (
      <Document title={`${title} — untitled`}>
        <main
          mix={[
            u.relative(),
            u.grid(),
            u.minBs("100dvh"),
            u.is("full"),
            u.maxIs("100%"),
            u.bg("#ffffff"),
            u.fg("#141416"),
            u.p(4, 4),
            u.media("(min-width: 480px)", u.p(6, 5)),
            u.safeAreaPadding("top", "16px"),
            u.safeAreaPadding("bottom", "20px"),
            u.boxSizing("border-box"),
            u.gridTemplate({
              columns: "minmax(0, 1fr)",
              rows: "auto 1fr auto",
            }),
            u.place({ items: "center" }),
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
              {title}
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
              {tagline}
            </p>
          </header>

          <section
            aria-label="Do‘kon navigatsiyasi"
            mix={[u.center(), u.is("full")]}
          >
            <DpadIsland homeHref={homeHref} items={items} />
          </section>

          <footer
            mix={[
              u.pbe(previewBackHref ? 20 : 2),
              u.textAlign("center"),
              u.fontSize("12px"),
              u.fg("#68686d"),
              u.tracking("-0.005em"),
              u.userSelect("none"),
            ]}
          >
            {footerText}
          </footer>

          {previewBackHref ? (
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
                href={previewBackHref}
                aria-label="Sozlamalarga qaytish"
                title="Sozlamalarga qaytish"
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
                    d="M3 3l18 18M10.58 10.58a2 2 0 0 0 2.83 2.83M9.88 5.09A9.77 9.77 0 0 1 12 4.85c5 0 9.27 3.11 10.5 7.15a11.7 11.7 0 0 1-3.16 4.65M6.61 6.61A11.7 11.7 0 0 0 1.5 12c1.23 4.04 5.5 7.15 10.5 7.15 1.77 0 3.45-.4 4.95-1.1"
                    stroke="#141416"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </a>
            </div>
          ) : null}
        </main>
      </Document>
    );
  };
}
