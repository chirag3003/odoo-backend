import axios from "axios";

interface CachedRates {
  base: string;
  rates: Record<string, number>;
  fetchedAt: number;
}

const rateCache = new Map<string, CachedRates>();
const CACHE_TTL = 24 * 60 * 60 * 1000; // 24 hours in ms

/**
 * In-memory rate cacher.
 * Fetches rates from exchangerate-api.com and caches them for 24 hours.
 */
export class RateCacherService {
  /**
   * Get exchange rates for a base currency.
   * Returns cached data if still valid, otherwise fetches fresh rates.
   */
  static async getRates(baseCurrency: string): Promise<Record<string, number>> {
    const key = baseCurrency.toUpperCase();
    const cached = rateCache.get(key);

    if (cached && Date.now() - cached.fetchedAt < CACHE_TTL) {
      return cached.rates;
    }

    try {
      const response = await axios.get(
        `https://api.exchangerate-api.com/v4/latest/${key}`,
      );
      const rates = response.data.rates as Record<string, number>;

      rateCache.set(key, {
        base: key,
        rates,
        fetchedAt: Date.now(),
      });

      return rates;
    } catch (error) {
      // If we have stale cache, fallback to it
      if (cached) {
        console.warn(`[RateCacher] Failed to refresh rates for ${key}, using stale cache`);
        return cached.rates;
      }
      throw error;
    }
  }

  /**
   * Convert an amount from one currency to another.
   */
  static async convert(
    amount: number,
    fromCurrency: string,
    toCurrency: string,
  ): Promise<{ convertedAmount: number; rate: number }> {
    const rates = await RateCacherService.getRates(fromCurrency.toUpperCase());
    const rate = rates[toCurrency.toUpperCase()];

    if (!rate) {
      throw new Error(`Rate not found for ${toCurrency}`);
    }

    return {
      convertedAmount: Math.round(amount * rate * 100) / 100,
      rate,
    };
  }

  /**
   * Pre-warm the cache on server start.
   */
  static async warmCache(baseCurrency: string = "USD") {
    try {
      await RateCacherService.getRates(baseCurrency);
      console.log(`✅ Exchange rates cached for ${baseCurrency}`);
    } catch (error) {
      console.warn(`⚠️ Failed to warm rate cache:`, error);
    }
  }
}
