import { Hono } from "hono";
import { CurrencyController } from "../controllers/currency.controller.ts";
import { authMiddleware, loadUser } from "../middlewares/auth.middleware.ts";

const currencyRoutes = new Hono();

// All currency routes require authentication
currencyRoutes.use("*", authMiddleware, loadUser);

currencyRoutes.get("/", CurrencyController.getCountryCurrencies);
currencyRoutes.get("/convert", CurrencyController.convert);

export { currencyRoutes };
