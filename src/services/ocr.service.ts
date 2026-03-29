/**
 * Mock OCR Service.
 * Returns simulated line items parsed from a receipt.
 * Replace this with actual Tesseract.js or Google Cloud Vision integration.
 */
export class OcrService {
  static async parseReceipt(_receiptUrl?: string) {
    // Simulate OCR processing delay
    await new Promise((resolve) => setTimeout(resolve, 200));

    return {
      merchant: "Starbucks Coffee",
      date: new Date().toISOString().split("T")[0],
      currency: "USD",
      totalAmount: "15.75",
      lineItems: [
        {
          description: "Caffè Latte - Grande",
          amount: "5.75",
          type: "beverage",
        },
        {
          description: "Avocado Toast",
          amount: "7.50",
          type: "food",
        },
        {
          description: "Bottled Water",
          amount: "2.50",
          type: "beverage",
        },
      ],
    };
  }
}
