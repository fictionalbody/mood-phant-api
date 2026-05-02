import { IsEmail, IsNotEmpty, IsObject } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class CreateOnboardingActivationDto {
  @IsEmail()
  @IsNotEmpty()
  @ApiProperty({ example: 'user@example.com' })
  email: string;

  @IsObject()
  @IsNotEmpty()
  @ApiProperty({
    type: 'object',
    additionalProperties: true,
    example: { goal: 'reduce stress', frequency: 'daily' },
  })
  onboardingChoices: Record<string, unknown>;
}
