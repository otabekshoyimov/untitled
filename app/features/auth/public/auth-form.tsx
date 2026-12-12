import * as u from "@sdxc/u";
import { clientEntry, on, type Handle } from "remix/component";

function formatUzLocalPhone(raw: string): string {
  let digits = raw.replace(/\D/g, "");
  if (digits.length > 9 && digits.startsWith("998")) {
    digits = digits.slice(3);
  }
  digits = digits.slice(0, 9);

  const p1 = digits.slice(0, 2);
  const p2 = digits.slice(2, 5);
  const p3 = digits.slice(5, 7);
  const p4 = digits.slice(7, 9);

  return [p1, p2, p3, p4].filter(Boolean).join(" ");
}

function fieldInputStyle(hasError: boolean) {
  return [
    u.p(2.5, 3.5),
    u.rounded("14px"),
    u.border({
      width: 1,
      color: hasError ? "#dc2626" : "rgba(0, 0, 0, 0.12)",
    }),
    u.bg("#ffffff"),
    u.fg("#141416"),
    u.fontSize("15px"),
    u.raw({ fontFamily: "inherit", outline: "none" }),
    u.focusVisible(u.border(hasError ? "#dc2626" : "#007aff")),
  ];
}

export interface AuthFormProps {
  mode: "login" | "signup";
  action: string;
  initialPhone?: string;
  serverError?: string;
}

export const AuthForm = clientEntry(
  import.meta.url,
  function AuthForm(handle: Handle<AuthFormProps>) {
    let phone = formatUzLocalPhone(handle.props.initialPhone ?? "");
    let password = "";
    let passwordConfirm = "";
    let touchedPhone = false;
    let touchedPassword = false;
    let touchedConfirm = false;
    let submitted = false;

    function getErrors(isSignup: boolean) {
      const digits = phone.replace(/\D/g, "");
      const phoneError =
        digits.length !== 9
          ? "9 xonali raqam kiriting (masalan: 90 123 45 67)."
          : undefined;
      const passwordError =
        password.length < 6
          ? "Parol kamida 6 ta belgidan iborat bo‘lishi kerak."
          : undefined;
      const confirmError =
        isSignup && passwordConfirm !== password
          ? "Parollar bir-biriga mos emas."
          : undefined;

      return { phoneError, passwordError, confirmError };
    }

    return () => {
      const { mode, action, serverError } = handle.props;
      const isSignup = mode === "signup";
      const { phoneError, passwordError, confirmError } = getErrors(isSignup);

      const showPhoneError = (touchedPhone || submitted) && Boolean(phoneError);
      const showPasswordError =
        (touchedPassword || submitted) && Boolean(passwordError);
      const showConfirmError =
        isSignup && (touchedConfirm || submitted) && Boolean(confirmError);

      return (
        <form
          method="post"
          action={action}
          noValidate
          mix={[
            u.vstack({ gap: 3 }),
            u.is("full"),
            u.p(4.5),
            u.rounded("22px"),
            u.bg("#f7f7f9"),
            u.border({ width: 1, color: "rgba(0, 0, 0, 0.06)" }),
            u.boxSizing("border-box"),
            on("submit", (event) => {
              const errs = getErrors(handle.props.mode === "signup");
              if (errs.phoneError || errs.passwordError || errs.confirmError) {
                event.preventDefault();
                submitted = true;
                handle.update();
              }
            }),
          ]}
        >
          {serverError ? (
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
              {serverError}
            </div>
          ) : null}

          <label mix={[u.vstack({ gap: 1 })]}>
            <span
              mix={[u.fontSize("12px"), u.weight("medium"), u.fg("#525257")]}
            >
              Telefon raqam
            </span>
            <div
              mix={[
                u.hstack({ align: "center" }),
                u.rounded("14px"),
                u.border({
                  width: 1,
                  color: showPhoneError ? "#dc2626" : "rgba(0, 0, 0, 0.12)",
                }),
                u.bg("#ffffff"),
                u.focusWithin(u.border(showPhoneError ? "#dc2626" : "#007aff")),
              ]}
            >
              <span
                mix={[
                  u.p(2.5, 3),
                  u.fontSize("15px"),
                  u.weight("medium"),
                  u.fg("#525257"),
                  u.tabularNums(),
                  u.userSelect("none"),
                  u.borderEdge("inline-end", {
                    width: 1,
                    color: "rgba(0, 0, 0, 0.08)",
                  }),
                ]}
              >
                +998
              </span>
              <input
                name="phone"
                type="tel"
                inputMode="numeric"
                required
                autoComplete="tel-national"
                value={phone}
                placeholder="90 123 45 67"
                maxLength={12}
                aria-invalid={showPhoneError || undefined}
                mix={[
                  u.grow(1),
                  u.minIs(0),
                  u.p(2.5, 3),
                  u.border("none"),
                  u.bg("transparent"),
                  u.fg("#141416"),
                  u.fontSize("15px"),
                  u.tabularNums(),
                  u.raw({ fontFamily: "inherit", outline: "none" }),
                  on("input", (event) => {
                    const input = event.currentTarget as HTMLInputElement;
                    phone = formatUzLocalPhone(input.value);
                    input.value = phone;
                    handle.update();
                  }),
                  on("blur", () => {
                    touchedPhone = true;
                    handle.update();
                  }),
                ]}
              />
            </div>
            {showPhoneError ? (
              <span mix={[u.fontSize("12px"), u.fg("#dc2626")]}>
                {phoneError}
              </span>
            ) : null}
          </label>

          <label mix={[u.vstack({ gap: 1 })]}>
            <span
              mix={[u.fontSize("12px"), u.weight("medium"), u.fg("#525257")]}
            >
              Parol
            </span>
            <input
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete={isSignup ? "new-password" : "current-password"}
              value={password}
              placeholder="Kamida 6 ta belgi"
              aria-invalid={showPasswordError || undefined}
              mix={[
                ...fieldInputStyle(showPasswordError),
                on("input", (event) => {
                  password = (event.currentTarget as HTMLInputElement).value;
                  handle.update();
                }),
                on("blur", () => {
                  touchedPassword = true;
                  handle.update();
                }),
              ]}
            />
            {showPasswordError ? (
              <span mix={[u.fontSize("12px"), u.fg("#dc2626")]}>
                {passwordError}
              </span>
            ) : null}
          </label>

          {isSignup ? (
            <label mix={[u.vstack({ gap: 1 })]}>
              <span
                mix={[u.fontSize("12px"), u.weight("medium"), u.fg("#525257")]}
              >
                Parolni tasdiqlang
              </span>
              <input
                name="passwordConfirm"
                type="password"
                required
                minLength={6}
                autoComplete="new-password"
                value={passwordConfirm}
                placeholder="Parolni qayta kiriting"
                aria-invalid={showConfirmError || undefined}
                mix={[
                  ...fieldInputStyle(showConfirmError),
                  on("input", (event) => {
                    passwordConfirm = (event.currentTarget as HTMLInputElement)
                      .value;
                    handle.update();
                  }),
                  on("blur", () => {
                    touchedConfirm = true;
                    handle.update();
                  }),
                ]}
              />
              {showConfirmError ? (
                <span mix={[u.fontSize("12px"), u.fg("#dc2626")]}>
                  {confirmError}
                </span>
              ) : null}
            </label>
          ) : null}

          <button
            type="submit"
            mix={[
              u.appearance(),
              u.border("none"),
              u.cursor("pointer"),
              u.p(3, 5),
              u.mbs(1),
              u.rounded("full"),
              u.bg("#007aff"),
              u.fg("#ffffff"),
              u.fontSize("15px"),
              u.weight("semibold"),
              u.raw({ fontFamily: "inherit" }),
              u.active(u.scale(0.98)),
            ]}
          >
            {isSignup ? "Hisob ochish" : "Kirish"}
          </button>
        </form>
      );
    };
  },
);
