import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class ComparisonItemDto {
  @ApiProperty({
    description: 'Short label for the comparison dimension (2-4 words)',
  })
  @IsString()
  @IsNotEmpty()
  label: string;

  @ApiProperty({ description: 'Current state phrase (2-5 words, UI-ready)' })
  @IsString()
  @IsNotEmpty()
  now: string;

  @ApiProperty({ description: 'Goal state phrase (2-5 words, UI-ready)' })
  @IsString()
  @IsNotEmpty()
  goal: string;
}

export class MetricItemDto {
  @ApiProperty({
    description: 'Metric identifier (energy | clarity | resilience | balance)',
  })
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiProperty({ description: 'Short descriptive label (3-5 words)' })
  @IsString()
  @IsNotEmpty()
  label: string;

  @ApiProperty({ description: 'Metric value 0-100' })
  @IsNumber()
  @Min(0)
  @Max(100)
  value: number;

  @ApiProperty({ description: 'Short description of this metric for the user' })
  @IsString()
  @IsNotEmpty()
  description: string;
}

export class PersonalInsightDto {
  @ApiProperty({
    description: 'Personalized insight paragraph (2-3 sentences)',
  })
  @IsString()
  @IsNotEmpty()
  description: string;
}

export class AiResponseDto {
  @ApiPropertyOptional({
    description: 'Short personalized title (optional, legacy)',
  })
  @IsOptional()
  @IsString()
  title?: string;

  @ApiProperty({
    type: [MetricItemDto],
    description: 'Exactly 4 metrics: energy, clarity, resilience, balance',
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => MetricItemDto)
  metrics: MetricItemDto[];

  @ApiProperty({
    type: PersonalInsightDto,
    description: 'Personal insight paragraph',
  })
  @ValidateNested()
  @Type(() => PersonalInsightDto)
  personalInsight: PersonalInsightDto;

  @ApiPropertyOptional({
    type: [ComparisonItemDto],
    description: 'Exactly 3 comparison rows: now vs goal state',
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ComparisonItemDto)
  comparisonItems?: ComparisonItemDto[];
}
