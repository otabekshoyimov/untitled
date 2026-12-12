import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import * as u from "@sdxc/u";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { db } from "../../db.ts";
import { routes } from "../../routes.ts";
import { Document } from "../../shared/document.tsx";
import { BrandMark } from "../../shared/ui.tsx";
import findStoreByOwnerSql from "../stores/find-by-owner.sql";
import createUserSql from "./create.sql";
import findUserByIdSql from "./find-by-id.sql";
import findUserByPhoneSql from "./find-by-phone.sql";
import { AuthForm } from "./public/auth-form.tsx";

type AuthTab = "login" | "signup";

interface AuthFormState {
  tab: AuthTab;
  phone?: string;
  error?: string;
}

export function normalizePhone(raw: string): string {
  const digits = raw.replace(/\D/g, "");
  if (digits.length === 9) return `+998${digits}`;
  if (digits.length === 12 && digits.startsWith("998")) return `+${digits}`;
  return digits ? `+998${digits}` : "";
}

export function isValidUzPhone(phone: string): boolean {
  return /^\+998\d{9}$/.test(phone);
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const hash = scryptSync(password, salt, 64).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const [salt, expectedHex] = stored.split(":");
  if (!salt || !expectedHex) return false;
  const actual = scryptSync(password, salt, 64);
  const expected = Buffer.from(expectedHex, "hex");
  if (actual.length !== expected.length) return false;
  return timingSafeEqual(actual, expected);
}

function renderAuthHome(state: AuthFormState) {
  const isSignup = state.tab === "signup";

  return (
    <Document title="untitled — Kirish">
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
          ]}
        >
          <header
            mix={[u.vstack({ gap: 2, align: "center" }), u.textAlign("center")]}
          >
            <BrandMark size={48} />
            <h1
              mix={[
                u.m(0),
                u.fontSize("20px"),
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
                u.fontSize("14px"),
                u.leading(1.45),
                u.fg("#5e5e63"),
                u.balance(),
              ]}
            >
              O‘zbekiston uchun mahalliy tijorat platformasi.
            </p>
          </header>

          <nav
            aria-label="Kirish yoki ro‘yxatdan o‘tish"
            mix={[
              u.grid(),
              u.gridTemplate({ columns: "1fr 1fr" }),
              u.gap(1),
              u.is("full"),
              u.p(1),
              u.rounded("full"),
              u.bg("#f2f2f7"),
            ]}
          >
            <a
              href="/?tab=login"
              aria-current={!isSignup ? "page" : undefined}
              mix={[
                u.center(),
                u.p(2, 3),
                u.rounded("full"),
                u.fontSize("14px"),
                u.weight("medium"),
                u.textDecoration("none"),
                u.if(!isSignup, [
                  u.bg("#ffffff"),
                  u.fg("#141416"),
                  u.shadow("0 1px 3px rgba(0, 0, 0, 0.08)"),
                ]),
                u.if(isSignup, [u.bg("transparent"), u.fg("#5e5e63")]),
              ]}
            >
              Kirish
            </a>
            <a
              href="/?tab=signup"
              aria-current={isSignup ? "page" : undefined}
              mix={[
                u.center(),
                u.p(2, 3),
                u.rounded("full"),
                u.fontSize("14px"),
                u.weight("medium"),
                u.textDecoration("none"),
                u.if(isSignup, [
                  u.bg("#ffffff"),
                  u.fg("#141416"),
                  u.shadow("0 1px 3px rgba(0, 0, 0, 0.08)"),
                ]),
                u.if(!isSignup, [u.bg("transparent"), u.fg("#5e5e63")]),
              ]}
            >
              Ro‘yxatdan o‘tish
            </a>
          </nav>

          <AuthForm
            mode={state.tab}
            action={
              isSignup ? routes.auth.signup.href() : routes.auth.login.href()
            }
            initialPhone={state.phone}
            serverError={state.error}
          />

          <a
            href={routes.stores.index.href()}
            mix={[
              u.fontSize("13px"),
              u.fg("#68686d"),
              u.textDecoration("none"),
            ]}
          >
            Do‘konlarni ko‘rish →
          </a>
        </div>
      </main>
    </Document>
  );
}

function renderLoggedInHome(user: { id: string; phone: string }) {
  const store = findStoreByOwnerSql.runSync(db, { ownerId: user.id });
  const storeName = store?.name ?? "Do‘kon";
  const apps = [
    {
      label: "Buyurtmalar",
      href: routes.orders.index.href(),
      bg: "linear-gradient(180deg, #62f27a 0%, #22c744 100%)",
      glow: "0 10px 24px rgba(34, 199, 68, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.14)",
      icon: (
        <svg
          width={52}
          height={52}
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
      ),
    },
    {
      label: "Mahsulotlar",
      href: routes.products.index.href(),
      bg: "linear-gradient(180deg, #52b4ff 0%, #0073f5 100%)",
      glow: "0 10px 24px rgba(0, 115, 245, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.14)",
      icon: (
        <svg
          width={52}
          height={52}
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
      ),
    },
    {
      label: "Mijozlar",
      href: routes.customers.index.href(),
      bg: "linear-gradient(180deg, #ffb940 0%, #ff7300 100%)",
      glow: "0 10px 24px rgba(255, 115, 0, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.14)",
      icon: (
        <svg
          width={52}
          height={52}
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
      ),
    },
    {
      label: "Statistika",
      href: "#",
      bg: "linear-gradient(180deg, #b366ff 0%, #7a28ff 100%)",
      glow: "0 10px 24px rgba(122, 40, 255, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.14)",
      icon: (
        <svg
          width={52}
          height={52}
          viewBox="5 4 22 24"
          fill="none"
          aria-hidden="true"
        >
          <rect
            x="7"
            y="16.5"
            width="4.4"
            height="8.5"
            rx="2"
            fill="#ffffff"
            fill-opacity="0.78"
          />
          <rect
            x="13.8"
            y="11.5"
            width="4.4"
            height="13.5"
            rx="2"
            fill="#ffffff"
            fill-opacity="0.9"
          />
          <rect x="20.6" y="7" width="4.4" height="18" rx="2" fill="#ffffff" />
        </svg>
      ),
    },
    {
      label: "Chegirmalar",
      href: "#",
      bg: "linear-gradient(180deg, #ff5e8a 0%, #ff2d55 100%)",
      glow: "0 10px 24px rgba(255, 45, 85, 0.28), inset 0 1.5px 1px rgba(255, 255, 255, 0.45), inset 0 -2px 4px rgba(0, 0, 0, 0.14)",
      icon: (
        <svg
          width={52}
          height={52}
          viewBox="5 4 22 24"
          fill="none"
          aria-hidden="true"
        >
          <path
            d="M15.4 6.6a2.4 2.4 0 0 1 1.7-.7h6.5a2.4 2.4 0 0 1 2.4 2.4v6.5a2.4 2.4 0 0 1-.7 1.7l-8.9 8.9a2.4 2.4 0 0 1-3.4 0l-6.4-6.4a2.4 2.4 0 0 1 0-3.4l8.8-9Z"
            fill="#ffffff"
          />
          <circle cx="21.5" cy="10.5" r="1.8" fill="#ff2d55" />
        </svg>
      ),
    },
  ];

  return (
    <Document title="untitled — Boshqaruv">
      <main
        mix={[
          u.vstack({ align: "center" }),
          u.minBs("100dvh"),
          u.is("full"),
          u.maxIs("100%"),
          u.bg("#ffffff"),
          u.fg("#141416"),
          u.pi(4),
          u.pbs("calc(env(safe-area-inset-top, 0px) + 48px)"),
          u.pbe("calc(env(safe-area-inset-bottom, 0px) + 28px)"),
          u.boxSizing("border-box"),
        ]}
      >
        <div
          mix={[
            u.vstack({ gap: 8, align: "center" }),
            u.is("full"),
            u.maxIs("360px"),
          ]}
        >
          {/* iMessage / iOS 26 Overlapping Glass Pill Header — opens Store Settings */}
          <header mix={[u.vstack({ align: "center" })]}>
            <a
              href={routes.stores.settings.href()}
              aria-label={`${storeName} sozlamalari`}
              mix={[
                u.vstack({ align: "center" }),
                u.textDecoration("none"),
                u.active(u.scale(0.96)),
                u.transition("transform", { duration: 140 }),
              ]}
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
              <div
                mix={[
                  u.relative(),
                  u.z(2),
                  u.mbs("-14px"),
                  u.hstack({ gap: 1.5, align: "center" }),
                  u.p(1.5, 3.5),
                  u.rounded("full"),
                  u.bg("rgba(244, 244, 248, 0.82)"),
                  u.backdropBlur("md"),
                  u.border({ width: 1, color: "rgba(0, 0, 0, 0.08)" }),
                  u.shadow(
                    "0 4px 16px rgba(0, 0, 0, 0.08), inset 0 1px 0 rgba(255, 255, 255, 0.9)",
                  ),
                ]}
              >
                <span
                  mix={[
                    u.fontSize("15px"),
                    u.weight("semibold"),
                    u.tracking("-0.015em"),
                    u.fg("#141416"),
                  ]}
                >
                  {storeName}
                </span>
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
              </div>
            </a>
          </header>

          {/* watchOS 3-Icon SpringBoard Row */}
          <nav
            aria-label="Boshqaruv bo‘limlari"
            mix={[
              u.grid(),
              u.gridTemplate({ columns: "repeat(3, minmax(0, 1fr))" }),
              u.gap(4),
              u.is("full"),
            ]}
          >
            {apps.map((app) => (
              <a
                key={app.label}
                href={app.href}
                mix={[
                  u.vstack({ gap: 2, align: "center" }),
                  u.textDecoration("none"),
                  u.fg("#141416"),
                  u.userSelect("none"),
                  u.active(u.scale(0.93)),
                  u.transition("transform", { duration: 140 }),
                ]}
              >
                <div
                  mix={[
                    u.center(),
                    u.is("76px"),
                    u.bs("76px"),
                    u.rounded("full"),
                    u.bg({ image: app.bg }),
                    u.shadow(app.glow),
                  ]}
                >
                  {app.icon}
                </div>
                <span
                  mix={[
                    u.fontSize("13px"),
                    u.weight("medium"),
                    u.tracking("-0.01em"),
                    u.fg("#141416"),
                    u.textAlign("center"),
                  ]}
                >
                  {app.label}
                </span>
              </a>
            ))}
          </nav>
        </div>
      </main>
    </Document>
  );
}

export const authController = createController(routes.auth, {
  actions: {
    home(context) {
      const userId = context.session.get("userId");
      if (typeof userId === "string") {
        const user = findUserByIdSql.runSync(db, { id: userId });
        if (user) {
          return context.render(renderLoggedInHome(user));
        }
      }

      const tab: AuthTab =
        context.url.searchParams.get("tab") === "signup" ? "signup" : "login";
      return context.render(renderAuthHome({ tab }));
    },
    async login(context) {
      const form = await context.request.formData();
      const phone = normalizePhone(String(form.get("phone") ?? ""));
      const password = String(form.get("password") ?? "");

      if (!phone || !password) {
        return context.render(
          renderAuthHome({
            tab: "login",
            phone,
            error: "Telefon raqam va parolni kiriting.",
          }),
          { status: 400 },
        );
      }

      const user = findUserByPhoneSql.runSync(db, { phone });
      if (!user || !verifyPassword(password, user.password_hash)) {
        return context.render(
          renderAuthHome({
            tab: "login",
            phone,
            error: "Telefon raqam yoki parol noto‘g‘ri.",
          }),
          { status: 401 },
        );
      }

      context.session.regenerateId();
      context.session.set("userId", user.id);
      return redirect(routes.auth.home.href(), 303);
    },
    async signup(context) {
      const form = await context.request.formData();
      const phone = normalizePhone(String(form.get("phone") ?? ""));
      const password = String(form.get("password") ?? "");
      const passwordConfirm = String(form.get("passwordConfirm") ?? "");

      if (!isValidUzPhone(phone)) {
        return context.render(
          renderAuthHome({
            tab: "signup",
            phone,
            error:
              "9 xonali telefon raqamini kiriting (masalan: 90 123 45 67).",
          }),
          { status: 400 },
        );
      }

      if (password.length < 6) {
        return context.render(
          renderAuthHome({
            tab: "signup",
            phone,
            error: "Parol kamida 6 ta belgidan iborat bo‘lishi kerak.",
          }),
          { status: 400 },
        );
      }

      if (password !== passwordConfirm) {
        return context.render(
          renderAuthHome({
            tab: "signup",
            phone,
            error: "Parollar bir-biriga mos emas.",
          }),
          { status: 400 },
        );
      }

      const userId = crypto.randomUUID();
      const created = createUserSql.trySync(db, {
        id: userId,
        phone,
        passwordHash: hashPassword(password),
      });

      if (created.error) {
        return context.render(
          renderAuthHome({
            tab: "signup",
            phone,
            error: "Bu telefon raqam allaqachon ro‘yxatdan o‘tgan.",
          }),
          { status: 409 },
        );
      }

      context.session.regenerateId();
      context.session.set("userId", userId);
      return redirect(routes.auth.home.href(), 303);
    },
    logout(context) {
      context.session.destroy();
      return redirect(routes.auth.home.href(), 303);
    },
  },
});
