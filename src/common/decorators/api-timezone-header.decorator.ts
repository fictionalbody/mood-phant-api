import { ApiHeader } from '@nestjs/swagger';
import { applyDecorators } from '@nestjs/common';

export function ApiTimezoneHeader() {
  return applyDecorators(
    ApiHeader({
      name: 'X-Timezone',
      required: false,
      description: 'Client timezone (e.g., Europe/Kyiv)',
      example: 'Europe/Kyiv',
    }),
  );
}
