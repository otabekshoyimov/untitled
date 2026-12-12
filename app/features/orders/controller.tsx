import * as u from "@sdxc/u";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { routes } from "../../routes.ts";
import { Document } from "../../shared/document.tsx";

function renderOrdersPage() {
  return (
    <Document title="Buyurtmalar — untitled">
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
            u.vstack({ justify: "between", align: "center" }),
            u.is("full"),
            u.maxIs("440px"),
            u.minBs("100dvh"),
            u.pi(4),
            u.pbs("calc(env(safe-area-inset-top, 0px) + 20px)"),
            u.pbe("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
            u.boxSizing("border-box"),
          ]}
        >
          {/* Top Bar: Back Button + Centered Buyurtmalar Icon & Pill on the same line */}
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
                    image: "linear-gradient(180deg, #62f27a 0%, #22c744 100%)",
                  }),
                  u.shadow(
                    "0 10px 24px rgba(34, 199, 68, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.14)",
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
                  <path
                    d="M11.5 11V9.5a4.5 4.5 0 0 1 9 0V11"
                    stroke="#ffffff"
                    stroke-width="2.6"
                    stroke-linecap="round"
                  />
                  <path
                    d="M7.8 11.2a2 2 0 0 1 2-1.8h12.4a2 2 0 0 1 2 1.8l1.1 12.2a3.2 3.2 0 0 1-3.2 3.5H9.9a3.2 3.2 0 0 1-3.2-3.5l1.1-12.2Z"
                    fill="#ffffff"
                  />
                  <circle cx="12.5" cy="14.5" r="1.2" fill="#22c744" />
                  <circle cx="19.5" cy="14.5" r="1.2" fill="#22c744" />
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
                  Buyurtmalar
                </h1>
              </div>
            </div>

            <div aria-hidden="true" />
          </header>
        </div>
      </main>
    </Document>
  );
}

export const ordersController = createController(routes.orders, {
  actions: {
    index(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }
      return context.render(renderOrdersPage());
    },
  },
});
