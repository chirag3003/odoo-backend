import type { Context } from "hono";
import { RateCacherService } from "../services/rate-cacher.service.ts";
import { ApiResponse } from "../lib/api-response.ts";
import { ApiError } from "../lib/api-error.ts";
import axios from "axios";

export class CurrencyController {
  /** GET /api/currencies — Proxy for RestCountries API */
  static async getCountryCurrencies(c: Context) {
    try {
      const response = await axios.get(
        "https://restcountries.com/v3.1/all?fields=name,currencies",
      );
      return ApiResponse.success(c, response.data);
    } catch (error) {
      throw ApiError.internal("Failed to fetch currency data from RestCountries API");
    }
  }

  /** GET /api/currencies/convert?from=USD&to=EUR&amount=100 */
  static async convert(c: Context) {
    const from = c.req.query("from");
    const to = c.req.query("to");
    const amount = Number(c.req.query("amount"));

    if (!from || !to || isNaN(amount)) {
      throw ApiError.badRequest("Query params 'from', 'to', and 'amount' are required");
    }

    const result = await RateCacherService.convert(amount, from, to);
    return ApiResponse.success(c, {
      from,
      to,
      amount,
      ...result,
    });
  }
}
