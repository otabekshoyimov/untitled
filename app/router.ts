import { createCookie } from "remix/cookie";
import { render } from "remix/middleware/render";
import { session } from "remix/middleware/session";
import { staticFiles } from "remix/middleware/static";
import { createRouter, type RouterContext } from "remix/router";
import { createCookieSessionStorage } from "remix/session-storage/cookie";

import { assets } from "./assets.ts";
import { authController } from "./features/auth/controller.tsx";
import { customersController } from "./features/customers/controller.tsx";
import { domainsController } from "./features/domains/controller.tsx";
import { infoController } from "./features/info/controller.tsx";
import { ordersController } from "./features/orders/controller.tsx";
import { productsController } from "./features/products/controller.tsx";
import { storesController } from "./features/stores/controller.tsx";
import { routes } from "./routes.ts";

const sessionCookie = createCookie("__session", {
  secrets: [
    process.env.SESSION_SECRET ?? "untitled-local-dev-secret-change-me",
  ],
  sameSite: "lax",
  maxAge: 60 * 60 * 24 * 30,
});

export const router = createRouter({
  middleware: [
    staticFiles("./public", { index: false }),
    session(sessionCookie, createCookieSessionStorage()),
    render({ assets }),
  ],
});

export type AppContext = RouterContext<typeof router>;

declare module "remix" {
  interface RouterTypes {
    context: AppContext;
  }
}

router.map(routes.assets, async (context) => {
  return (
    (await assets.fetch(context.request)) ??
    new Response("Not Found", { status: 404 })
  );
});
router.map(routes.auth, authController);
router.map(routes.stores, storesController);
router.map(routes.domains, domainsController);
router.map(routes.orders, ordersController);
router.map(routes.products, productsController);
router.map(routes.customers, customersController);
router.map(routes.info, infoController);
