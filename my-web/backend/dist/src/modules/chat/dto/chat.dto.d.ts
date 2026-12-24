import { SupportConversationStatus } from '@prisma/client';
export declare class AdminConversationQueryDto {
    page: number;
    limit: number;
    status?: SupportConversationStatus | 'ALL';
    search?: string;
}
export declare class ListMessagesQueryDto {
    beforeId?: number;
    limit: number;
}
export declare class SendSupportMessageDto {
    conversationId: number;
    clientMessageId: string;
    content: string;
}
export declare class MarkConversationReadDto {
    lastReadMessageId: number;
}
export declare class UpdateConversationStatusDto {
    status: SupportConversationStatus;
}
export declare class AssignConversationDto {
    assignedAdminId: number | null;
}
export declare class JoinConversationDto {
    conversationId: number;
}
export declare class TypingConversationDto extends JoinConversationDto {
}
export declare class SocketReadDto extends JoinConversationDto {
    lastReadMessageId: number;
}
export declare class RevokeSupportMessageDto extends JoinConversationDto {
    messageId: number;
}
