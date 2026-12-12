import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";
import * as u from "@sdxc/u";
import { redirect } from "remix/response/redirect";
import { createController } from "remix/router";

import { db } from "../../db.ts";
import { routes } from "../../routes.ts";
import { Document } from "../../shared/document.tsx";
import { DpadIsland, type DpadItem } from "../../shared/public/dpad.tsx";
import { BrandMark } from "../../shared/ui.tsx";
import listStoresSql from "../stores/list.sql";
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
  const liveStores = listStoresSql.runSync(db);
  const dpadItems: DpadItem[] = [
    {
      id: "stores",
      href: routes.stores.index.href(),
      label: "Do‘konlar",
      badge: liveStores.length > 0 ? liveStores.length : undefined,
    },
    {
      id: "payments",
      href: routes.info.payments.href(),
      label: "To‘lovlar",
    },
    {
      id: "telegram",
      href: routes.info.telegram.href(),
      label: "Telegram",
    },
    {
      id: "start",
      href: routes.stores.start.href(),
      label: "Boshlash",
    },
  ];

  return (
    <Document title="untitled — O‘zbekiston uchun mahalliy tijorat">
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
        <div
          mix={[
            u.absolute(),
            u.insTop(5),
            u.insRight(5),
            u.hstack({ gap: 2, align: "center" }),
          ]}
        >
          <span mix={[u.fontSize("13px"), u.fg("#5e5e63")]}>{user.phone}</span>
          <form method="post" action={routes.auth.logout.href()}>
            <button
              type="submit"
              mix={[
                u.appearance(),
                u.border("none"),
                u.cursor("pointer"),
                u.p(1.5, 3),
                u.rounded("full"),
                u.bg("#f2f2f7"),
                u.fg("#141416"),
                u.fontSize("12px"),
                u.weight("medium"),
                u.raw({ fontFamily: "inherit" }),
                u.active(u.scale(0.96)),
              ]}
            >
              Chiqish
            </button>
          </form>
        </div>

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
          <DpadIsland homeHref={routes.auth.home.href()} items={dpadItems} />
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
