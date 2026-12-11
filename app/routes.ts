import { get, route } from "remix/routes";

export const routes = route({
  assets: get("/assets/*path"),
  home: "/",
  stores: "/dokonlar",
  payments: "/tolovlar",
  telegram: "/telegram",
  start: "/boshlash",
});
