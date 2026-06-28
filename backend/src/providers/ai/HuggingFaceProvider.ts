import { InferenceClient } from "@huggingface/inference";
import type { AIProvider } from "./AIProvider";

export class HuggingFaceProvider implements AIProvider {
  private client: InferenceClient;
  private model: string;

  constructor(
    model: string = "meta-llama/Llama-3.1-8B-Instruct"
  ) {
    this.client = new InferenceClient(
      process.env.HUGGINGFACE_API_KEY!
    );

    this.model = model;
  }

  async generate(prompt: string): Promise<string> {
    const response = await this.client.chatCompletion({
      model: this.model,
      max_tokens: 1024,
      messages: [
        {
          role: "user",
          content: prompt,
        },
      ],
    });

    const content = response.choices?.[0]?.message?.content;

    if (!content) {
      throw new Error("Empty response from Hugging Face");
    }

    return content;
  }
}