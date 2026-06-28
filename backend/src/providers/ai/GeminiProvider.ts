import { GoogleGenAI } from "@google/genai";
import type { AIProvider } from "./AIProvider";

export class GeminiProvider implements AIProvider {
  private client: GoogleGenAI;
  private model: string;

  constructor(model: string = "gemini-2.5-flash") {
    this.client = new GoogleGenAI({
      apiKey: process.env.GEMINI_API_KEY!,
    });

    this.model = model;
  }

  async generate(prompt: string): Promise<string> {
    const response = await this.client.models.generateContent({
      model: this.model,
      contents: prompt,
    });

    const content = response.text;
    console.log("content->",content);

    if (!content) {
      throw new Error("Empty response from Gemini");
    }

    return content;
  }
}