import { Module } from '@nestjs/common';
import { AI_PROVIDER } from './interfaces/ai-provider.interface';
import { GeminiProvider } from './providers/gemini.provider';
import { AiService } from './ai.service';
import { AiController } from './ai.controller';

@Module({
  providers: [
    { provide: AI_PROVIDER, useClass: GeminiProvider }, // ← swap provider here
    AiService,
  ],
  controllers: [AiController],
  exports: [AiService],
})
export class AiModule {}
