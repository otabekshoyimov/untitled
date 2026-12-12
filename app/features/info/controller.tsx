import * as u from "@sdxc/u";
import { createController } from "remix/router";

import { routes } from "../../routes.ts";
import { SectionShell } from "../../shared/ui.tsx";

function renderChips(chips: readonly string[]) {
  return (
    <div mix={[u.flex(), u.flexWrap("wrap"), u.gap(2), u.pbs(1)]}>
      {chips.map((chip) => (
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
  );
}

export const infoController = createController(routes.info, {
  actions: {
    payments(context) {
      return context.render(
        <SectionShell
          current="payments"
          title="Mahalliy To‘lovlar"
          subtitle="So‘mda tezkor qabul"
          messages={[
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
          ]}
        >
          {renderChips([
            "Payme",
            "Click",
            "Uzum Pay",
            "Humo",
            "Uzcard",
            "Naqd",
          ])}
        </SectionShell>,
      );
    },
    telegram(context) {
      return context.render(
        <SectionShell
          current="telegram"
          title="Telegram va Yetkazish"
          subtitle="Mijozlaringiz bor joyda soting"
          messages={[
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
          ]}
        >
          {renderChips([
            "Telegram Mini App",
            "Buyurtma Boti",
            "Yandex Delivery",
            "BTS Express",
            "Fargo",
          ])}
        </SectionShell>,
      );
    },
  },
});
