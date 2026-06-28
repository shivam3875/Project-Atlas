import type { AIProvider } from "./AIProvider";
import { ClaudeProvider } from "./ClaudeProvider";
import { OpenAIProvider } from "./OpenAIProvider";
import { GeminiProvider } from "./GeminiProvider"
import { HuggingFaceProvider } from "./HuggingFaceProvider";
import { OpenRouterProvider } from "./OpenRouterProvider";

export const createAIProvider = (): AIProvider => {
  const provider = process.env.AI_PROVIDER || "claude";

  switch (provider) {
    case "openai":
      return new OpenAIProvider();
    case "gemini":
      return new GeminiProvider();
    case "hugging":
      return new HuggingFaceProvider();
    case "openrouter":
      return new OpenRouterProvider();
    case "claude":
    default:
      return new ClaudeProvider();
  }
};