import Anthropic from "@anthropic-ai/sdk";
import type { AIProvider } from "./AIProvider";

export class ClaudeProvider implements AIProvider {
  private client: Anthropic;
  private model: string;

  constructor(model: string = "claude-sonnet-4-6") {
    this.client = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });
    this.model = model;
  }

  async generate(prompt: string): Promise<string> {
    const response = await this.client.messages.create({
      model: this.model,
      max_tokens: 1024,
      messages: [{ role: "user", content: prompt }],
    });

    const block = response.content[0];
    if (block.type !== "text") {
      throw new Error("Unexpected response type from Claude");
    }

    return block.text;
  }
}