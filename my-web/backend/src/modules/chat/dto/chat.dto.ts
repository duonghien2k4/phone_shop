import { Transform, Type } from 'class-transformer';
import {
  IsEnum,
  IsIn,
  IsInt,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Max,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';
import { SupportConversationStatus } from '@prisma/client';

export class AdminConversationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 30;

  @IsOptional()
  @IsIn(['OPEN', 'CLOSED', 'ALL'])
  status?: SupportConversationStatus | 'ALL';

  @IsOptional()
  @IsString()
  @MaxLength(100)
  search?: string;
}

export class ListMessagesQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  beforeId?: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 50;
}

export class SendSupportMessageDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  conversationId!: number;

  @IsUUID()
  clientMessageId!: string;

  @IsString()
  @MaxLength(2000)
  @Matches(/\S/, { message: 'Tin nhắn không được để trống' })
  content!: string;
}

export class MarkConversationReadDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  lastReadMessageId!: number;
}

export class UpdateConversationStatusDto {
  @IsEnum(SupportConversationStatus)
  status!: SupportConversationStatus;
}

export class AssignConversationDto {
  @Transform(({ value }) => (value === null ? null : Number(value)))
  @ValidateIf((_object, value) => value !== null)
  @IsInt()
  @Min(1)
  assignedAdminId!: number | null;
}

export class JoinConversationDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  conversationId!: number;
}

export class TypingConversationDto extends JoinConversationDto {}

export class SocketReadDto extends JoinConversationDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  lastReadMessageId!: number;
}

export class RevokeSupportMessageDto extends JoinConversationDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  messageId!: number;
}
