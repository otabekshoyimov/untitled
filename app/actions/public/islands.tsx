import * as u from "@sdxc/u";
import { clientEntry, on, type Handle } from "remix/component";

export interface DpadItem {
  id: "stores" | "payments" | "telegram" | "start";
  href: string;
  label: string;
  badge?: number;
}

const ARROW_TO_ID: Record<string, DpadItem["id"]> = {
  ArrowUp: "stores",
  ArrowLeft: "payments",
  ArrowRight: "telegram",
  ArrowDown: "start",
};

export const DpadIsland = clientEntry(
  import.meta.url,
  function DpadIsland(handle: Handle<{ homeHref: string; items: DpadItem[] }>) {
    let focused: DpadItem["id"] | null = null;

    handle.queueTask((signal) => {
      if (typeof window === "undefined") return;

      const onKeyDown = (event: KeyboardEvent) => {
        if (event.key === "Escape") {
          if (focused !== null) {
            event.preventDefault();
            focused = null;
            handle.update();
          }
          return;
        }

        const mapped = ARROW_TO_ID[event.key];
        if (mapped) {
          event.preventDefault();
          focused = mapped;
          handle.update();
          return;
        }

        if ((event.key === "Enter" || event.key === " ") && focused !== null) {
          const item = handle.props.items.find((entry) => entry.id === focused);
          if (item) {
            event.preventDefault();
            window.location.assign(item.href);
          }
        }
      };

      window.addEventListener("keydown", onKeyDown, { signal });
    });

    return () => {
      const byId = Object.fromEntries(
        handle.props.items.map((item) => [item.id, item]),
      ) as Record<DpadItem["id"], DpadItem>;

      return (
        <div
          mix={[
            u.grid(),
            u.gridTemplate({
              columns: "auto auto auto",
              rows: "auto auto auto",
            }),
            u.place({ items: "center" }),
            u.gap("16px", "22px"),
          ]}
        >
          <div mix={[u.gridColumn(2), u.gridRow(1)]}>
            <DirectionPill
              item={byId.stores}
              selected={focused === "stores"}
              onFocus={() => {
                focused = "stores";
                handle.update();
              }}
            />
          </div>

          <div mix={[u.gridColumn(1), u.gridRow(2)]}>
            <DirectionPill
              item={byId.payments}
              selected={focused === "payments"}
              onFocus={() => {
                focused = "payments";
                handle.update();
              }}
            />
          </div>

          <div mix={[u.gridColumn(2), u.gridRow(2)]}>
            <a
              href={handle.props.homeHref}
              aria-label="untitled bosh sahifa"
              mix={[
                u.p(2),
                u.center(),
                u.rounded("full"),
                u.textDecoration("none"),
                u.transition("transform", { duration: 180 }),
                u.active(u.scale(0.94)),
              ]}
            >
              <svg
                width={54}
                height={54}
                viewBox="0 0 56 56"
                fill="none"
                aria-hidden="true"
                mix={[u.block()]}
              >
                <circle cx="28" cy="28" r="26" fill="#cc0000" />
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
            </a>
          </div>

          <div mix={[u.gridColumn(3), u.gridRow(2)]}>
            <DirectionPill
              item={byId.telegram}
              selected={focused === "telegram"}
              onFocus={() => {
                focused = "telegram";
                handle.update();
              }}
            />
          </div>

          <div mix={[u.gridColumn(2), u.gridRow(3)]}>
            <DirectionPill
              item={byId.start}
              selected={focused === "start"}
              onFocus={() => {
                focused = "start";
                handle.update();
              }}
            />
          </div>
        </div>
      );
    };
  },
);

function DirectionPill(
  handle: Handle<{
    item: DpadItem;
    selected: boolean;
    onFocus: () => void;
  }>,
) {
  return () => {
    const { item, selected, onFocus } = handle.props;

    return (
      <a
        href={item.href}
        mix={[
          u.relative(),
          u.center(),
          u.minIs("134px"),
          u.bs("58px"),
          u.pi(7),
          u.rounded("full"),
          u.fontSize("17px"),
          u.weight("medium"),
          u.tracking("-0.015em"),
          u.textDecoration("none"),
          u.userSelect("none"),
          u.transition("background-color, transform, box-shadow", {
            duration: 160,
          }),
          u.if(selected, [
            u.bg("#141416"),
            u.fg("#ffffff"),
            u.scale(1.04),
            u.shadow("0 10px 26px rgba(0, 0, 0, 0.12)"),
          ]),
          u.if(!selected, [u.bg("#f2f2f7"), u.fg("#141416")]),
          u.active(u.scale(0.97)),
          u.focusVisible(
            u.outline({ color: "#141416", width: 2, offset: "3px" }),
          ),
          on("focus", () => onFocus()),
        ]}
      >
        {item.label}
        {item.badge !== undefined ? (
          <span
            mix={[
              u.absolute(),
              u.insTop("-4px"),
              u.insRight("-2px"),
              u.center(),
              u.minIs("22px"),
              u.bs("22px"),
              u.pi(1.5),
              u.rounded("full"),
              u.bg("#cc0000"),
              u.fg("#ffffff"),
              u.fontSize("12px"),
              u.weight("semibold"),
              u.tabularNums(),
              u.shadow("0 2px 6px rgba(204, 0, 0, 0.35)"),
            ]}
          >
            {item.badge}
          </span>
        ) : null}
      </a>
    );
  };
}

interface ReplyBubble {
  id: string;
  from: "user" | "system";
  text: string;
  meta?: string;
}

function slugifyStoreName(raw: string): string {
  return raw
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

export const StoreComposerIsland = clientEntry(
  import.meta.url,
  function StoreComposerIsland(handle: Handle) {
    let draft = "";
    let messages: ReplyBubble[] = [];

    function sendDraft() {
      const cleaned = draft.trim();
      if (!cleaned) return;

      const slug = slugifyStoreName(cleaned) || "mening-dokonim";
      const stamp = String(Date.now());

      messages = [
        ...messages,
        {
          id: `u-${stamp}`,
          from: "user",
          text: cleaned,
        },
        {
          id: `r-${stamp}`,
          from: "system",
          text: `Mahalliy manzil band qilindi: untitled.uz/${slug}. Payme, Click va Telegram uchun tayyor.`,
          meta: "UZS · Payme · Click · Telegram",
        },
      ];
      draft = "";
      handle.update();
    }

    return () => (
      <div mix={[u.vstack({ gap: 3 }), u.grow(1), u.justify("between")]}>
        <div mix={[u.vstack({ gap: 3 })]}>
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
                  <span mix={[u.fontSize("11px"), u.fg("#7a7a80"), u.pi(1.5)]}>
                    {msg.meta}
                  </span>
                ) : null}
              </div>
            );
          })}
        </div>

        <form
          mix={[
            u.hstack({ gap: 2, align: "center" }),
            u.pbs(3),
            u.borderEdge("block-start", {
              width: 1,
              color: "rgba(0, 0, 0, 0.07)",
            }),
            on("submit", (event) => {
              event.preventDefault();
              sendDraft();
            }),
          ]}
        >
          <input
            type="text"
            value={draft}
            placeholder="Do‘kon nomini yozing (masalan, chorsu)..."
            mix={[
              u.grow(1),
              u.minIs(0),
              u.p(2.5, 4),
              u.rounded("full"),
              u.border({ width: 1, color: "rgba(0, 0, 0, 0.14)" }),
              u.bg("#ffffff"),
              u.fg("#141416"),
              u.fontSize("15px"),
              u.raw({ fontFamily: "inherit", outline: "none" }),
              u.focusVisible(u.border("#007aff")),
              on("input", (event) => {
                draft = (event.currentTarget as HTMLInputElement).value;
                handle.update();
              }),
            ]}
          />
          <button
            type="submit"
            aria-label="Yuborish"
            disabled={!draft.trim()}
            mix={[
              u.appearance(),
              u.border("none"),
              u.center(),
              u.is("36px"),
              u.bs("36px"),
              u.rounded("full"),
              u.shrink(0),
              u.fg("#ffffff"),
              u.fontSize("16px"),
              u.weight("bold"),
              u.transition("background-color, transform, opacity", {
                duration: 140,
              }),
              u.if(Boolean(draft.trim()), [
                u.bg("#007aff"),
                u.cursor("pointer"),
                u.active(u.scale(0.92)),
              ]),
              u.if(!draft.trim(), [u.bg("#c7c7cc"), u.cursor("default")]),
            ]}
          >
            ↑
          </button>
        </form>
      </div>
    );
  },
);
