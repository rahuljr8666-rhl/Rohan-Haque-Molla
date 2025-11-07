import { GoogleGenAI, Type } from "@google/genai";
import { ProcessedTransaction } from '../types';

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY as string });

const transactionSchema = {
  type: Type.OBJECT,
  properties: {
    type: {
      type: Type.STRING,
      enum: ["income", "expense"],
      description: "The type of the transaction.",
    },
    amount: {
      type: Type.NUMBER,
      description: "The monetary value of the transaction.",
    },
    description: {
      type: Type.STRING,
      description: "A brief description of the transaction.",
    },
    currency: {
      type: Type.STRING,
      description: "The ISO 4217 currency code for the transaction, e.g., 'USD', 'EUR', 'JPY'."
    },
    category: {
      type: Type.STRING,
      description: "A category for the transaction, e.g., 'Food & Dining', 'Salary', 'Transportation', 'Entertainment', 'Utilities', 'Shopping', 'Health & Wellness', 'Housing', 'Travel', or 'Other'."
    }
  },
  required: ["type", "amount", "description", "currency", "category"],
};

export const parseTranscriptToTransaction = async (
  transcript: string,
  defaultCurrency: string,
  language: string,
  userCategories: string[]
): Promise<ProcessedTransaction | null> => {
  try {
    const userCategoriesString = userCategories.length > 0
        ? `The user often uses these categories: ${userCategories.slice(0, 15).join(', ')}. Prioritize using one of these if it fits the context.`
        : "";

    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: `As a top-tier financial assistant AI, parse the transaction from the text below.
- **User Context:**
  - Language: ${language}
  - Default Currency: ${defaultCurrency} (Use this ONLY if no currency is mentioned in the text).
- **Extraction Rules:**
  1. **Currency:** Prioritize detecting currency from the text (e.g., 'dollars', 'euros'). For ambiguous terms like 'dollars', use context to infer the correct ISO code. If no currency is mentioned, use the default.
  2. **Category:** Assign a relevant category. ${userCategoriesString} If none of the user's categories are suitable, infer a new, specific category based on the description (e.g., 'Groceries', 'Gas', 'Rent').
  3. **Description:** The description must be in the user's language (${language}).
- **Text to parse:** "${transcript}"`,
      config: {
        responseMimeType: "application/json",
        responseSchema: transactionSchema,
      },
    });

    const jsonString = response.text.trim();
    if (!jsonString) {
        console.error("Gemini returned an empty response.");
        return null;
    }

    const parsedData = JSON.parse(jsonString);

    if (
      parsedData.type &&
      typeof parsedData.amount === 'number' &&
      parsedData.description &&
      parsedData.currency &&
      parsedData.category
    ) {
      return {
        id: crypto.randomUUID(),
        type: parsedData.type,
        amount: parsedData.amount,
        description: parsedData.description,
        date: new Date().toISOString(),
        currency: parsedData.currency.toUpperCase(),
        category: parsedData.category,
        status: 'processed',
      };
    }
    return null;
  } catch (error) {
    console.error("Error parsing transcript with Gemini:", error);
    return null;
  }
};