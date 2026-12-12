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

export const PhoneInput = clientEntry(
  import.meta.url,
  function PhoneInput(
    handle: Handle<{ defaultValue?: string; autoComplete?: string }>,
  ) {
    let value = formatUzLocalPhone(handle.props.defaultValue ?? "");

    return () => (
      <div
        mix={[
          u.hstack({ align: "center" }),
          u.rounded("14px"),
          u.border({ width: 1, color: "rgba(0, 0, 0, 0.12)" }),
          u.bg("#ffffff"),
          u.focusWithin(u.border("#007aff")),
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
          autoComplete={handle.props.autoComplete ?? "tel-national"}
          value={value}
          placeholder="90 123 45 67"
          maxLength={12}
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
              value = formatUzLocalPhone(input.value);
              input.value = value;
              handle.update();
            }),
          ]}
        />
      </div>
    );
  },
);
