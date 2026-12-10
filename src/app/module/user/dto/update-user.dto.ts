import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  MaxLength,
  ValidateIf,
} from 'class-validator';
import { CreateUserDto } from './create-user.dto';

function parseStringArrayInput(value: unknown): unknown {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : String(item).trim()))
      .filter(Boolean);
  }
  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (!trimmed) return [];
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        if (Array.isArray(parsed)) {
          return parsed
            .map((item) => (typeof item === 'string' ? item.trim() : String(item).trim()))
            .filter(Boolean);
        }
      } catch {
        // Fall back to comma-separated parsing below
      }
    }
    return trimmed
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);
  }
  return value;
}

function parseBooleanInput(value: unknown): unknown {
  if (value === true || value === 'true') return true;
  if (value === false || value === 'false') return false;
  return value;
}

export class UpdateUserDto extends PartialType(
  OmitType(CreateUserDto, ['password'] as const),
  { skipNullProperties: false },
) {
  @ApiPropertyOptional({ type: 'string', format: 'binary' })
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  photo?: string;

  @ApiPropertyOptional({ example: false })
  @Transform(({ value }) => parseBooleanInput(value))
  @IsOptional()
  @IsBoolean()
  removePhoto?: boolean;
}

export class AdminUpdateUserDto {
  @ApiPropertyOptional({ example: 'John' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  firstName?: string;

  @ApiPropertyOptional({ example: 'Doe' })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsString()
  @IsNotEmpty()
  @MaxLength(100)
  lastName?: string;

  @ApiPropertyOptional({ example: 'customer@example.com' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.toLowerCase().trim() : value,
  )
  @ValidateIf((_object, value) => value !== undefined)
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @ApiPropertyOptional({ example: '+1 555 010 9988', nullable: true })
  @Transform(({ value }) => {
    if (value === null || value === undefined) return value;
    if (typeof value === 'string') {
      const trimmed = value.trim();
      return trimmed === '' ? null : trimmed;
    }
    return value;
  })
  @IsOptional()
  @IsString()
  @MaxLength(32)
  phoneNumber?: string | null;

  @ApiPropertyOptional({ type: 'string', format: 'binary', nullable: true })
  @Transform(({ value }) => (value === '' ? null : value))
  @IsOptional()
  @IsUrl({ protocols: ['https'], require_protocol: true })
  @MaxLength(2048)
  photo?: string | null;

  @ApiPropertyOptional({ example: false })
  @Transform(({ value }) => parseBooleanInput(value))
  @IsOptional()
  @IsBoolean()
  removePhoto?: boolean;

  @ApiPropertyOptional({ example: true })
  @Transform(({ value }) => parseBooleanInput(value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  verifiedEmail?: boolean;

  @ApiPropertyOptional({ example: false })
  @Transform(({ value }) => parseBooleanInput(value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsBoolean()
  isSuspended?: boolean;

  @ApiPropertyOptional({ type: [String], example: ['Foreclosure', 'Pre-Foreclosure'] })
  @Transform(({ value }) => parseStringArrayInput(value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  leadTypes?: string[];

  @ApiPropertyOptional({ type: [String], example: ['FL', 'TX'] })
  @Transform(({ value }) => parseStringArrayInput(value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  interestedStates?: string[];

  @ApiPropertyOptional({ type: [String], example: ['Miami', 'Orlando'] })
  @Transform(({ value }) => parseStringArrayInput(value))
  @ValidateIf((_object, value) => value !== undefined)
  @IsArray()
  @IsString({ each: true })
  interestedCities?: string[];
}
