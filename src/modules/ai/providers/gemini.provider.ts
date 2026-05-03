import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GoogleGenerativeAI } from '@google/generative-ai';
import { IAiProvider } from '../interfaces/ai-provider.interface';

@Injectable()
export class GeminiProvider implements IAiProvider {
  private readonly client: GoogleGenerativeAI;
  private readonly modelName: string;

  constructor(private readonly config: ConfigService) {
    this.client = new GoogleGenerativeAI(
      config.getOrThrow<string>('GEMINI_API_KEY'),
    );
    this.modelName = config.get<string>('GEMINI_MODEL', 'gemini-2.5-flash');
  }

  async generate(prompt: string, systemPrompt?: string): Promise<string> {
    const model = this.client.getGenerativeModel({
      model: this.modelName,
      ...(systemPrompt && { systemInstruction: systemPrompt }),
      generationConfig: { temperature: 0 },
    });
    const result = await model.generateContent(prompt);
    return result.response.text();
  }
}
