import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class SuspendCustomerDto {
  @ApiPropertyOptional({
    description:
      'Set explicit suspension state (true = suspend, false = reactivate). Omit to toggle current state.',
  })
  @IsOptional()
  @IsBoolean()
  isSuspended?: boolean;
}
