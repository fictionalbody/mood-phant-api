export const AI_PROVIDER = Symbol('AI_PROVIDER');

export interface IAiProvider {
  generate(prompt: string, systemPrompt?: string): Promise<string>;
}
