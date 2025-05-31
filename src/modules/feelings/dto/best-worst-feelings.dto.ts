import { ApiProperty } from '@nestjs/swagger';

export class BestWorstFeelingDto {
  @ApiProperty() id: string;
  @ApiProperty() feelingId: string;
  @ApiProperty() name: string;
  @ApiProperty() score: number;
  @ApiProperty() date: string;
}

export class BestWorstFeelingsDto {
  @ApiProperty({ type: BestWorstFeelingDto, required: false })
  best: BestWorstFeelingDto | null;
  @ApiProperty({ type: BestWorstFeelingDto, required: false })
  worst: BestWorstFeelingDto | null;
}
