import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

function trimString(value: unknown): unknown {
  return typeof value === 'string' ? value.trim() : value;
}

function trimNullableString(value: unknown): unknown {
  if (typeof value !== 'string') return value;
  return value.trim() || null;
}

export class UpdateAppointmentDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => trimString(value))
  customerName?: string;

  @IsOptional()
  @IsString()
  @Matches(/^[0-9+()\s.-]{8,20}$/)
  @Transform(({ value }) => trimString(value))
  customerPhone?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  @Transform(({ value }) => trimNullableString(value))
  customerEmail?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  @Transform(({ value }) => trimString(value))
  deviceModel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(({ value }) => trimNullableString(value))
  deviceCondition?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @Transform(({ value }) => trimNullableString(value))
  customerNote?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  @Transform(({ value }) => trimNullableString(value))
  adminNote?: string | null;

  @IsOptional()
  @IsString()
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  date?: string;

  @IsOptional()
  @IsString()
  @Matches(/^([01]\d|2[0-3]):[0-5]\d$/)
  time?: string;
}
