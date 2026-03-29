import Tesseract from "tesseract.js";

/**
 * OCR Service using Tesseract.js
 * Extracts text from a receipt image and attempts to parse the total amount.
 */
export class OcrService {
  static async parseReceipt(receiptUrl?: string) {
    if (!receiptUrl) {
      throw new Error("No receipt URL provided");
    }

    console.log(`Starting OCR on: ${receiptUrl}`);

    // Run Tesseract OCR (this will download language files on first run if needed)
    const { data: { text } } = await Tesseract.recognize(
      receiptUrl,
      'eng',
      { logger: m => console.log(`[Tesseract] ${m.status}: ${Math.round(m.progress * 100)}%`) }
    );

    let parsedAmount = "0.00";

    // 1. Try to find explicit "Total", "Amount Due", or "Balance"
    // Matches patterns like "Total: $15.75" or "AMOUNT DUE 25.00"
    const explicitTotalMatch = text.match(/(?:total|amount due|balance)[\s:$-]*(\d+\.\d{2})/i);
    
    if (explicitTotalMatch && explicitTotalMatch[1]) {
      parsedAmount = explicitTotalMatch[1];
    } else {
      // 2. Fallback: find the largest money-like number (e.g. 15.75)
      // Usually, the total is the largest standard decimal value on a receipt
      let maxAmt = 0;
      const allAmounts = text.match(/\b\d+\.\d{2}\b/g);
      
      if (allAmounts) {
        for (const amt of allAmounts) {
          const val = parseFloat(amt);
          if (val > maxAmt) {
            maxAmt = val;
            parsedAmount = amt;
          }
        }
      }
    }

    return {
      totalAmount: parsedAmount,
      // Returning empty line items to clear out the previous hardcoded mocks 
      // since the user requested to only extract the amount right now.
      lineItems: [], 
      merchant: "Unknown Merchant", 
      currency: "USD"
    };
  }
}
