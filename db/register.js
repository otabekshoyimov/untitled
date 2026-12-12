import "reylo/register";
import { registerHooks } from "node:module";

// Remix test & HMR append cache-busting query strings (e.g. foo.sql?remix-node-tsx-...).
// Strip the query before handing off to reylo/register's `.endsWith(".sql")` hook.
registerHooks({
  load(url, context, nextLoad) {
    if (url.includes(".sql?")) {
      return nextLoad(url.slice(0, url.indexOf("?")), context);
    }
    return nextLoad(url, context);
  },
});
