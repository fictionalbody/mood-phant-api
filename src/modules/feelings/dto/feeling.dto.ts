import { ApiProperty } from '@nestjs/swagger';
import { DictionaryDto } from 'src/modules/dictionaries/dto';
import { IsUUID } from 'class-validator';
import { Type } from 'class-transformer';

export class FeelingDto {
  @ApiProperty()
  @IsUUID()
  id: string;

  @ApiProperty()
  @IsUUID()
  userId: string;

  @ApiProperty()
  @IsUUID()
  feelingId: string;

  @ApiProperty()
  createdAt: Date;

  @ApiProperty()
  updatedAt: Date;

  @ApiProperty({ type: () => DictionaryDto })
  @Type(() => DictionaryDto)
  feeling_dict: DictionaryDto;
}
