import OpenAI from "openai";
import type { AIProvider } from "./AIProvider";

export class OpenRouterProvider implements AIProvider {
  private client: OpenAI;
  private model: string;

  constructor(
    model: string = "cohere/north-mini-code:free"
  ) {
    this.client = new OpenAI({
      apiKey: process.env.OPENROUTER_API_KEY,
      baseURL: "https://openrouter.ai/api/v1",
    });

    this.model = model;
  }

  async generate(prompt: string): Promise<string> {
    try {
      console.log("[OpenRouter] Calling AI...");

      const response = await this.client.chat.completions.create({
        model: this.model,
        messages: [{ role: "user", content: prompt }],
        max_tokens: 4096,
      });

      console.log("[OpenRouter] AI returned successfully");

      console.log(JSON.stringify(response, null, 2));

      const content = response.choices[0]?.message?.content;

      if (!content) {
        throw new Error("Empty response from OpenRouter");
      }

      return content;
    } catch (err: any) {
      console.error("========== OPENROUTER ERROR ==========");

      console.error("message:", err.message);
      console.error("name:", err.name);
      console.error("status:", err.status);
      console.error("code:", err.code);

      if (err.response) {
        console.error(
          "response:",
          JSON.stringify(err.response.data, null, 2)
        );
      }

      console.error(err);

      console.error("======================================");

      throw err;
    }
  }
}