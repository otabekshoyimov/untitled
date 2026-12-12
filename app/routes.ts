import { get, post, route } from "remix/routes";

export const routes = route({
  assets: get("/assets/*path"),
  auth: {
    home: "/",
    login: post("/kirish"),
    signup: post("/royxat"),
    logout: post("/chiqish"),
  },
  stores: {
    index: "/dokonlar",
    start: get("/boshlash"),
    create: post("/boshlash"),
    show: get("/s/:slug"),
  },
  info: {
    payments: "/tolovlar",
    telegram: "/telegram",
  },
});
