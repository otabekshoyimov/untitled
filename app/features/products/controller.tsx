import { mkdir, unlink, writeFile } from "node:fs/promises";
import path from "node:path";
import * as u from "@sdxc/u";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { db } from "../../db.ts";
import { routes } from "../../routes.ts";
import { Document } from "../../shared/document.tsx";
import createStoreSql from "../stores/create.sql";
import findStoreByOwnerSql from "../stores/find-by-owner.sql";
import createProductImageSql from "./create-image.sql";
import createProductSql from "./create.sql";
import deleteProductImageSql from "./delete-image.sql";
import deleteProductSql from "./delete.sql";
import getProductByIdSql from "./get-by-id.sql";
import listProductsByStoreSql from "./list-by-store.sql";
import listProductImagesSql from "./list-images.sql";
import { ProductImagePicker } from "./public/product-image-picker.tsx";
import updateProductSql from "./update.sql";

const UPLOAD_DIR = path.resolve(process.cwd(), "public/uploads/products");

function getImageExtension(file: File): string {
  const byType: Record<string, string> = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
    "image/avif": ".avif",
    "image/heic": ".heic",
  };
  if (byType[file.type]) return byType[file.type];
  const ext = path.extname(file.name).toLowerCase();
  return /^\.[a-z0-9]{1,5}$/.test(ext) ? ext : ".jpg";
}

interface ProductRow {
  id: string;
  title: string;
  description: string;
  price_uzs: number;
  stock: number;
  image_url: string | null;
}

interface NewProductFormState {
  title?: string;
  priceUzs?: string;
  stock?: string;
  description?: string;
  error?: string;
}

function formatPriceUzs(price: number): string {
  return `${price.toString().replace(/\B(?=(\d{3})+(?!\d))/g, " ")} so‘m`;
}

function renderProductsHeader(backHref: string, pillTitle: string) {
  return (
    <header
      mix={[
        u.grid(),
        u.gridTemplate({ columns: "44px 1fr 44px" }),
        u.place({ items: "start" }),
        u.is("full"),
      ]}
    >
      <a
        href={backHref}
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
              image: "linear-gradient(180deg, #52b4ff 0%, #0073f5 100%)",
            }),
            u.shadow(
              "0 10px 24px rgba(0, 115, 245, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.14)",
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
            <path d="M16 5.5 26 11l-10 5.5L6 11l10-5.5Z" fill="#ffffff" />
            <path
              d="M6 12.6 15.1 17.6v9.2L6 21.8v-9.2Z"
              fill="#ffffff"
              fill-opacity="0.88"
            />
            <path
              d="M26 12.6 16.9 17.6v9.2L26 21.8v-9.2Z"
              fill="#ffffff"
              fill-opacity="0.72"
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
            {pillTitle}
          </h1>
        </div>
      </div>

      <div aria-hidden="true" />
    </header>
  );
}

function renderProductsIndexPage(products: ProductRow[]) {
  return (
    <Document title="Mahsulotlar — untitled">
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
            u.vstack({ justify: "between", align: "center", gap: 6 }),
            u.is("full"),
            u.maxIs("440px"),
            u.minBs("100dvh"),
            u.pi(4),
            u.pbs("calc(env(safe-area-inset-top, 0px) + 20px)"),
            u.pbe("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
            u.boxSizing("border-box"),
          ]}
        >
          <div mix={[u.vstack({ gap: 6, align: "center" }), u.is("full")]}>
            {renderProductsHeader(routes.auth.home.href(), "Mahsulotlar")}

            {products.length > 0 ? (
              <section
                aria-label="Mahsulotlar ro‘yxati"
                mix={[u.vstack({ gap: 2.5 }), u.is("full")]}
              >
                {products.map((product) => (
                  <a
                    key={product.id}
                    href={routes.products.show.href({ id: product.id })}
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
                        {product.image_url ? (
                          <img
                            src={product.image_url}
                            alt={product.title}
                            mix={[u.is("full"), u.bs("full"), u.fit("cover")]}
                          />
                        ) : (
                          <svg
                            width={22}
                            height={22}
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
                      <span
                        mix={[
                          u.fontSize("16px"),
                          u.weight("medium"),
                          u.fg("#141416"),
                        ]}
                      >
                        {product.title}
                      </span>
                    </div>
                    <div mix={[u.hstack({ gap: 2, align: "center" })]}>
                      <span
                        mix={[
                          u.fontSize("15px"),
                          u.weight("semibold"),
                          u.fg("#141416"),
                          u.whiteSpace("nowrap"),
                        ]}
                      >
                        {formatPriceUzs(product.price_uzs)}
                      </span>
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

          {/* Bottom Circular Glass Plus Button */}
          <footer mix={[u.center(), u.is("full")]}>
            <a
              href={routes.products.new.href()}
              aria-label="Yangi mahsulot"
              mix={[
                u.center(),
                u.is("56px"),
                u.bs("56px"),
                u.rounded("full"),
                u.bg("rgba(244, 244, 248, 0.82)"),
                u.backdropBlur("md"),
                u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                u.shadow(
                  "0 4px 16px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                ),
                u.textDecoration("none"),
                u.active(u.scale(0.93)),
                u.transition("transform", { duration: 140 }),
              ]}
            >
              <svg
                width={24}
                height={24}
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
            </a>
          </footer>
        </div>
      </main>
    </Document>
  );
}

function renderNewProductPage(state: NewProductFormState = {}) {
  const fieldInputMix = [
    u.appearance(),
    u.is("full"),
    u.p(0),
    u.border("none"),
    u.bg("transparent"),
    u.fontSize("16px"),
    u.fg("#141416"),
    u.outline("none"),
  ];

  return (
    <Document title="Yangi mahsulot — untitled">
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
          {/* Top Bar: Back Button + Neutral Image Picker Avatar */}
          <header
            mix={[
              u.grid(),
              u.gridTemplate({ columns: "44px 1fr 44px" }),
              u.place({ items: "start" }),
              u.is("full"),
            ]}
          >
            <a
              href={routes.products.index.href()}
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

            <div mix={[u.is("full")]}>
              <ProductImagePicker formId="new-product-form" />
            </div>

            <div aria-hidden="true" />
          </header>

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
            id="new-product-form"
            method="post"
            action={routes.products.create.href()}
            encType="multipart/form-data"
            mix={[u.vstack({ gap: 4 }), u.is("full")]}
          >
            <div
              mix={[
                u.vstack(),
                u.is("full"),
                u.rounded("22px"),
                u.bg("#f2f2f7"),
                u.overflow("hidden"),
              ]}
            >
              <label mix={[u.vstack({ gap: 1 }), u.p(3, 4)]}>
                <span
                  mix={[
                    u.fontSize("12px"),
                    u.weight("medium"),
                    u.fg("#6e6e73"),
                  ]}
                >
                  Nomi
                </span>
                <input
                  type="text"
                  name="title"
                  required
                  value={state.title ?? ""}
                  placeholder="Masalan: Chorsu choynak"
                  mix={fieldInputMix}
                />
              </label>

              <div
                mix={[u.bs("1px"), u.is("full"), u.bg("rgba(0, 0, 0, 0.06)")]}
              />

              <label mix={[u.vstack({ gap: 1 }), u.p(3, 4)]}>
                <span
                  mix={[
                    u.fontSize("12px"),
                    u.weight("medium"),
                    u.fg("#6e6e73"),
                  ]}
                >
                  Narxi
                </span>
                <input
                  type="text"
                  name="priceUzs"
                  inputMode="numeric"
                  required
                  value={state.priceUzs ?? ""}
                  placeholder="120000"
                  mix={fieldInputMix}
                />
              </label>

              <div
                mix={[u.bs("1px"), u.is("full"), u.bg("rgba(0, 0, 0, 0.06)")]}
              />

              <label mix={[u.vstack({ gap: 1 }), u.p(3, 4)]}>
                <span
                  mix={[
                    u.fontSize("12px"),
                    u.weight("medium"),
                    u.fg("#6e6e73"),
                  ]}
                >
                  Tavsif
                </span>
                <input
                  type="text"
                  name="description"
                  value={state.description ?? ""}
                  placeholder="Qisqa ma‘lumot (ixtiyoriy)"
                  mix={fieldInputMix}
                />
              </label>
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
                u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                u.bg("rgba(244, 244, 248, 0.82)"),
                u.backdropBlur("md"),
                u.shadow(
                  "0 4px 16px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                ),
                u.fg("#141416"),
                u.fontSize("16px"),
                u.weight("semibold"),
                u.active(u.scale(0.98)),
                u.transition("transform", { duration: 140 }),
              ]}
            >
              Qo‘shish
            </button>
          </form>
        </div>
      </main>
    </Document>
  );
}

function renderProductDetailPage(
  product: {
    id: string;
    title: string;
    description: string;
    price_uzs: number;
  },
  images: Array<{ id: string; url: string }>,
) {
  return (
    <Document title={`${product.title} — untitled`}>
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
            u.vstack({ justify: "between", align: "center", gap: 6 }),
            u.is("full"),
            u.maxIs("440px"),
            u.minBs("100dvh"),
            u.pi(4),
            u.pbs("calc(env(safe-area-inset-top, 0px) + 20px)"),
            u.pbe("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
            u.boxSizing("border-box"),
          ]}
        >
          <div mix={[u.vstack({ gap: 5, align: "center" }), u.is("full")]}>
            <header
              mix={[
                u.grid(),
                u.gridTemplate({ columns: "44px 1fr 44px" }),
                u.place({ items: "center" }),
                u.is("full"),
              ]}
            >
              <a
                href={routes.products.index.href()}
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

            <section
              mix={[
                u.vstack(),
                u.is("full"),
                u.rounded("22px"),
                u.bg("#f2f2f7"),
                u.overflow("hidden"),
              ]}
            >
              <div mix={[u.vstack({ gap: 0.5 }), u.p(3.5, 4)]}>
                <span
                  mix={[
                    u.fontSize("12px"),
                    u.weight("medium"),
                    u.fg("#6e6e73"),
                  ]}
                >
                  Nomi
                </span>
                <span
                  mix={[
                    u.fontSize("16px"),
                    u.weight("medium"),
                    u.fg("#141416"),
                  ]}
                >
                  {product.title}
                </span>
              </div>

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
                  Narxi
                </span>
                <span
                  mix={[
                    u.fontSize("16px"),
                    u.weight("semibold"),
                    u.fg("#141416"),
                  ]}
                >
                  {formatPriceUzs(product.price_uzs)}
                </span>
              </div>

              {product.description ? (
                <>
                  <div
                    mix={[
                      u.bs("1px"),
                      u.is("full"),
                      u.bg("rgba(0, 0, 0, 0.06)"),
                    ]}
                  />
                  <div mix={[u.vstack({ gap: 0.5 }), u.p(3.5, 4)]}>
                    <span
                      mix={[
                        u.fontSize("12px"),
                        u.weight("medium"),
                        u.fg("#6e6e73"),
                      ]}
                    >
                      Tavsif
                    </span>
                    <span
                      mix={[
                        u.fontSize("15px"),
                        u.leading(1.45),
                        u.fg("#141416"),
                      ]}
                    >
                      {product.description}
                    </span>
                  </div>
                </>
              ) : null}
            </section>
          </div>

          <footer
            mix={[
              u.hstack({ justify: "between", align: "center" }),
              u.is("full"),
            ]}
          >
            <form
              method="post"
              action={routes.products.destroy.href({ id: product.id })}
            >
              <button
                type="submit"
                aria-label="Mahsulotni o‘chirish"
                title="Mahsulotni o‘chirish"
                mix={[
                  u.appearance(),
                  u.cursor("pointer"),
                  u.center(),
                  u.is("52px"),
                  u.bs("52px"),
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
                  width={20}
                  height={20}
                  viewBox="0 0 24 24"
                  fill="none"
                  aria-hidden="true"
                >
                  <path
                    d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2m2 0-1 14a2 2 0 0 1-2 2H9a2 2 0 0 1-2-2L6 6"
                    stroke="#ff3b30"
                    stroke-width="2"
                    stroke-linecap="round"
                    stroke-linejoin="round"
                  />
                </svg>
              </button>
            </form>

            <a
              href={routes.products.edit.href({ id: product.id })}
              aria-label="Mahsulotni tahrirlash"
              title="Mahsulotni tahrirlash"
              mix={[
                u.center(),
                u.is("52px"),
                u.bs("52px"),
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
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <path
                  d="M16.862 3.487a2.1 2.1 0 0 1 2.97 2.97L7.5 18.79 3 20l1.21-4.5L16.862 3.487Z"
                  stroke="#141416"
                  stroke-width="2"
                  stroke-linecap="round"
                  stroke-linejoin="round"
                />
              </svg>
            </a>
          </footer>
        </div>
      </main>
    </Document>
  );
}

function renderEditProductPage(
  productId: string,
  images: Array<{ id: string; url: string }>,
  state: NewProductFormState = {},
) {
  const fieldInputMix = [
    u.appearance(),
    u.is("full"),
    u.p(0),
    u.border("none"),
    u.bg("transparent"),
    u.fontSize("16px"),
    u.fg("#141416"),
    u.outline("none"),
  ];

  return (
    <Document title="Mahsulotni tahrirlash — untitled">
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
              u.place({ items: "start" }),
              u.is("full"),
            ]}
          >
            <a
              href={routes.products.show.href({ id: productId })}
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

            <div mix={[u.is("full")]}>
              <ProductImagePicker
                formId="edit-product-form"
                initialImages={images}
                galleryUrl={routes.products.editImages.href({ id: productId })}
              />
            </div>

            <div aria-hidden="true" />
          </header>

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
            id="edit-product-form"
            method="post"
            action={routes.products.update.href({ id: productId })}
            encType="multipart/form-data"
            mix={[u.vstack({ gap: 4 }), u.is("full")]}
          >
            <div
              mix={[
                u.vstack(),
                u.is("full"),
                u.rounded("22px"),
                u.bg("#f2f2f7"),
                u.overflow("hidden"),
              ]}
            >
              <label mix={[u.vstack({ gap: 1 }), u.p(3, 4)]}>
                <span
                  mix={[
                    u.fontSize("12px"),
                    u.weight("medium"),
                    u.fg("#6e6e73"),
                  ]}
                >
                  Nomi
                </span>
                <input
                  type="text"
                  name="title"
                  required
                  value={state.title ?? ""}
                  mix={fieldInputMix}
                />
              </label>

              <div
                mix={[u.bs("1px"), u.is("full"), u.bg("rgba(0, 0, 0, 0.06)")]}
              />

              <label mix={[u.vstack({ gap: 1 }), u.p(3, 4)]}>
                <span
                  mix={[
                    u.fontSize("12px"),
                    u.weight("medium"),
                    u.fg("#6e6e73"),
                  ]}
                >
                  Narxi
                </span>
                <input
                  type="text"
                  name="priceUzs"
                  inputMode="numeric"
                  required
                  value={state.priceUzs ?? ""}
                  mix={fieldInputMix}
                />
              </label>

              <div
                mix={[u.bs("1px"), u.is("full"), u.bg("rgba(0, 0, 0, 0.06)")]}
              />

              <label mix={[u.vstack({ gap: 1 }), u.p(3, 4)]}>
                <span
                  mix={[
                    u.fontSize("12px"),
                    u.weight("medium"),
                    u.fg("#6e6e73"),
                  ]}
                >
                  Tavsif
                </span>
                <input
                  type="text"
                  name="description"
                  value={state.description ?? ""}
                  placeholder="Qisqa ma‘lumot (ixtiyoriy)"
                  mix={fieldInputMix}
                />
              </label>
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
                u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                u.bg("rgba(244, 244, 248, 0.82)"),
                u.backdropBlur("md"),
                u.shadow(
                  "0 4px 16px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                ),
                u.fg("#141416"),
                u.fontSize("16px"),
                u.weight("semibold"),
                u.active(u.scale(0.98)),
                u.transition("transform", { duration: 140 }),
              ]}
            >
              Saqlash
            </button>
          </form>
        </div>
      </main>
    </Document>
  );
}

export const productsController = createController(routes.products, {
  actions: {
    index(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      const products = store
        ? listProductsByStoreSql.runSync(db, { storeId: store.id })
        : [];

      return context.render(renderProductsIndexPage(products));
    },
    new(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      return context.render(renderNewProductPage());
    },
    images(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      return redirect(routes.products.new.href(), 303);
    },
    async create(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const form = await context.request.formData();
      const title = String(form.get("title") ?? "").trim();
      const rawPrice = String(form.get("priceUzs") ?? "").replace(/\D/g, "");
      const rawStock = String(form.get("stock") ?? "").replace(/\D/g, "");
      const description = String(form.get("description") ?? "").trim();

      if (!title) {
        return context.render(
          renderNewProductPage({
            title,
            priceUzs: rawPrice,
            stock: rawStock || "1",
            description,
            error: "Mahsulot nomini kiriting.",
          }),
          { status: 400 },
        );
      }

      if (!rawPrice) {
        return context.render(
          renderNewProductPage({
            title,
            priceUzs: rawPrice,
            stock: rawStock || "1",
            description,
            error: "Mahsulot narxini kiriting.",
          }),
          { status: 400 },
        );
      }

      const priceUzs = Number.parseInt(rawPrice, 10);
      const stock = rawStock ? Number.parseInt(rawStock, 10) : 1;

      let store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      if (!store) {
        const storeId = crypto.randomUUID();
        const slug = `dokon-${storeId.slice(0, 6)}`;
        createStoreSql.runSync(db, {
          id: storeId,
          ownerId: userId,
          slug,
          name: "Do‘kon",
          tagline: "",
        });
        store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      }

      if (!store) {
        return context.render(
          renderNewProductPage({
            title,
            priceUzs: rawPrice,
            stock: rawStock || "1",
            description,
            error: "Do‘kon topilmadi.",
          }),
          { status: 500 },
        );
      }

      const productId = crypto.randomUUID();
      createProductSql.runSync(db, {
        id: productId,
        storeId: store.id,
        title,
        description,
        priceUzs,
        stock,
      });

      const uploadedFiles = form
        .getAll("images")
        .filter(
          (entry): entry is File =>
            entry instanceof File &&
            entry.size > 0 &&
            entry.type.startsWith("image/"),
        );

      if (uploadedFiles.length > 0) {
        await mkdir(UPLOAD_DIR, { recursive: true });
        for (let i = 0; i < uploadedFiles.length; i++) {
          const file = uploadedFiles[i];
          if (!file) continue;
          const imageId = crypto.randomUUID();
          const filename = `${imageId}${getImageExtension(file)}`;
          const buffer = Buffer.from(await file.arrayBuffer());
          await writeFile(path.join(UPLOAD_DIR, filename), buffer);
          createProductImageSql.runSync(db, {
            id: imageId,
            productId,
            url: `/uploads/products/${filename}`,
            position: i,
          });
        }
      }

      return redirect(routes.products.index.href(), 303);
    },
    show(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      if (!store) {
        return redirect(routes.products.index.href(), 303);
      }

      const product = getProductByIdSql.runSync(db, {
        id: context.params.id,
        storeId: store.id,
      });
      if (!product) {
        return redirect(routes.products.index.href(), 303);
      }

      const images = listProductImagesSql.runSync(db, {
        productId: product.id,
      });

      return context.render(renderProductDetailPage(product, images));
    },
    edit(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      if (!store) {
        return redirect(routes.products.index.href(), 303);
      }

      const product = getProductByIdSql.runSync(db, {
        id: context.params.id,
        storeId: store.id,
      });
      if (!product) {
        return redirect(routes.products.index.href(), 303);
      }

      const images = listProductImagesSql.runSync(db, {
        productId: product.id,
      });

      return context.render(
        renderEditProductPage(product.id, images, {
          title: product.title,
          priceUzs: String(product.price_uzs),
          description: product.description,
        }),
      );
    },
    editImages(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      return redirect(
        routes.products.edit.href({ id: context.params.id }),
        303,
      );
    },
    async update(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      if (!store) {
        return redirect(routes.products.index.href(), 303);
      }

      const product = getProductByIdSql.runSync(db, {
        id: context.params.id,
        storeId: store.id,
      });
      if (!product) {
        return redirect(routes.products.index.href(), 303);
      }

      const existingImages = listProductImagesSql.runSync(db, {
        productId: product.id,
      });

      const form = await context.request.formData();
      const title = String(form.get("title") ?? "").trim();
      const rawPrice = String(form.get("priceUzs") ?? "").replace(/\D/g, "");
      const description = String(form.get("description") ?? "").trim();

      if (!title || !rawPrice) {
        return context.render(
          renderEditProductPage(product.id, existingImages, {
            title,
            priceUzs: rawPrice,
            description,
            error: "Mahsulot nomi va narxini kiriting.",
          }),
          { status: 400 },
        );
      }

      updateProductSql.runSync(db, {
        id: product.id,
        storeId: store.id,
        title,
        description,
        priceUzs: Number.parseInt(rawPrice, 10),
      });

      const removeIds = new Set(
        form.getAll("removeImageIds").map((value) => String(value)),
      );
      if (removeIds.size > 0) {
        for (const img of existingImages) {
          if (removeIds.has(img.id)) {
            deleteProductImageSql.runSync(db, {
              id: img.id,
              productId: product.id,
            });
            const filename = path.basename(img.url);
            await unlink(path.join(UPLOAD_DIR, filename)).catch(() => {});
          }
        }
      }

      const uploadedFiles = form
        .getAll("images")
        .filter(
          (entry): entry is File =>
            entry instanceof File &&
            entry.size > 0 &&
            entry.type.startsWith("image/"),
        );

      if (uploadedFiles.length > 0) {
        await mkdir(UPLOAD_DIR, { recursive: true });
        const startPosition =
          existingImages.reduce((max, img) => Math.max(max, img.position), -1) +
          1;
        for (let i = 0; i < uploadedFiles.length; i++) {
          const file = uploadedFiles[i];
          if (!file) continue;
          const imageId = crypto.randomUUID();
          const filename = `${imageId}${getImageExtension(file)}`;
          const buffer = Buffer.from(await file.arrayBuffer());
          await writeFile(path.join(UPLOAD_DIR, filename), buffer);
          createProductImageSql.runSync(db, {
            id: imageId,
            productId: product.id,
            url: `/uploads/products/${filename}`,
            position: startPosition + i,
          });
        }
      }

      return redirect(routes.products.show.href({ id: product.id }), 303);
    },
    async destroy(context) {
      const userId = context.session.get("userId");
      if (typeof userId !== "string") {
        return redirect(routes.auth.home.href(), 303);
      }

      const store = findStoreByOwnerSql.runSync(db, { ownerId: userId });
      if (!store) {
        return redirect(routes.products.index.href(), 303);
      }

      const product = getProductByIdSql.runSync(db, {
        id: context.params.id,
        storeId: store.id,
      });
      if (!product) {
        return redirect(routes.products.index.href(), 303);
      }

      const images = listProductImagesSql.runSync(db, {
        productId: product.id,
      });

      deleteProductSql.runSync(db, {
        id: product.id,
        storeId: store.id,
      });

      for (const image of images) {
        const filename = path.basename(image.url);
        await unlink(path.join(UPLOAD_DIR, filename)).catch(() => {});
      }

      return redirect(routes.products.index.href(), 303);
    },
  },
});
