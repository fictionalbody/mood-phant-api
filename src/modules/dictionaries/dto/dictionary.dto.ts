import { ApiProperty } from '@nestjs/swagger';
import { IsUUID } from 'class-validator';

export class DictionaryDto {
  @ApiProperty()
  @IsUUID()
  id: string;

  @ApiProperty()
  name: string;
}
