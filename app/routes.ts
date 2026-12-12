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
    settings: get("/sozlamalar"),
    updateSettings: post("/sozlamalar"),
    show: get("/s/:slug"),
    catalog: get("/s/:slug/mahsulotlar"),
    product: get("/s/:slug/m/:productId"),
    order: post("/s/:slug/m/:productId/buyurtma"),
    cart: get("/s/:slug/savat"),
    cartMap: get("/s/:slug/savat/xarita"),
    cartAdd: post("/s/:slug/savat/qoshish"),
    cartCheckout: post("/s/:slug/savat/buyurtma"),
  },
  domains: {
    index: get("/domen"),
    purchase: post("/domen"),
  },
  orders: {
    index: get("/buyurtmalar"),
  },
  products: {
    index: get("/mahsulotlar"),
    new: get("/mahsulotlar/yangi"),
    images: get("/mahsulotlar/yangi/rasmlar"),
    create: post("/mahsulotlar/yangi"),
    show: get("/mahsulotlar/:id"),
    edit: get("/mahsulotlar/:id/tahrirlash"),
    editImages: get("/mahsulotlar/:id/tahrirlash/rasmlar"),
    update: post("/mahsulotlar/:id/tahrirlash"),
    destroy: post("/mahsulotlar/:id/ochirish"),
  },
  customers: {
    index: get("/mijozlar"),
    show: get("/mijozlar/:id"),
  },
  info: {
    payments: "/tolovlar",
    telegram: "/telegram",
  },
});
