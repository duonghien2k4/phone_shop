import { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { DefaultEventsMap, Server, Socket } from 'socket.io';
import { PrismaService } from '../../database/prisma.service';
import { ChatService } from './chat.service';
import { ChatSocketAuthService } from './chat-socket-auth.service';
import { JoinConversationDto, RevokeSupportMessageDto, SendSupportMessageDto, SocketReadDto, TypingConversationDto } from './dto/chat.dto';
interface ChatSocketUser {
    id: number;
    role: string;
}
interface ChatSocketData {
    user?: ChatSocketUser;
    authPromise?: Promise<ChatSocketUser>;
}
type ChatSocket = Socket<DefaultEventsMap, DefaultEventsMap, DefaultEventsMap, ChatSocketData>;
export declare class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
    private readonly chat;
    private readonly prisma;
    private readonly authService;
    private readonly logger;
    server: Server;
    constructor(chat: ChatService, prisma: PrismaService, authService: ChatSocketAuthService);
    handleConnection(client: ChatSocket): Promise<void>;
    handleDisconnect(client: ChatSocket): void;
    join(client: ChatSocket, body: JoinConversationDto): Promise<void>;
    leave(client: ChatSocket, body: JoinConversationDto): Promise<void>;
    typingStart(client: ChatSocket, body: TypingConversationDto): Promise<void>;
    typingStop(client: ChatSocket, body: TypingConversationDto): Promise<void>;
    send(client: ChatSocket, body: SendSupportMessageDto): Promise<{
        success: boolean;
        message: {
            sender: {
                profile: {
                    id: number;
                    createdAt: Date;
                    updatedAt: Date;
                    userId: number;
                    phone: string | null;
                    address: string | null;
                    city: string | null;
                    fullName: string | null;
                    avatarUrl: string | null;
                    dateOfBirth: Date | null;
                } | null;
            } & {
                id: number;
                createdAt: Date;
                updatedAt: Date;
                email: string;
                passwordHash: string;
                role: import("@prisma/client").$Enums.UserRole;
                status: import("@prisma/client").$Enums.UserStatus;
                otpCode: string | null;
                otpExpiresAt: Date | null;
                refreshToken: string | null;
            };
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            conversationId: number;
            senderId: number;
            senderType: import("@prisma/client").$Enums.SupportMessageSenderType;
            clientMessageId: string;
            content: string;
            isRecalled: boolean;
            recalledAt: Date | null;
        };
    }>;
    revoke(client: ChatSocket, body: RevokeSupportMessageDto): Promise<{
        success: boolean;
        message: {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            conversationId: number;
            senderId: number;
            senderType: import("@prisma/client").$Enums.SupportMessageSenderType;
            clientMessageId: string;
            content: string;
            isRecalled: boolean;
            recalledAt: Date | null;
        };
    }>;
    read(client: ChatSocket, body: SocketReadDto): Promise<{
        lastReadMessageId: number;
        unreadCount: number;
        success: boolean;
    }>;
    private ensureAccess;
    private getSocketUser;
}
export {};
