import { IsString, IsUUID } from 'class-validator';

import { ApiProperty } from '@nestjs/swagger';

export class DictionaryDto {
  @ApiProperty()
  @IsUUID()
  id: string;

  @IsString()
  name: string;
}
