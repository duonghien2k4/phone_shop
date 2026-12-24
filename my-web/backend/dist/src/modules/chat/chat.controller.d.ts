import type { UserPayload } from '../../common/decorators/get-user.decorator';
import { ChatService } from './chat.service';
import { AdminConversationQueryDto, AssignConversationDto, ListMessagesQueryDto, MarkConversationReadDto, UpdateConversationStatusDto } from './dto/chat.dto';
export declare class ChatController {
    private readonly chat;
    constructor(chat: ChatService);
    open(user: UserPayload): Promise<{
        customer: {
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
        assignedAdmin: ({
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
        }) | null;
        messages: ({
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
        })[];
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.SupportConversationStatus;
        customerId: number;
        assignedAdminId: number | null;
        lastMessageAt: Date | null;
    }>;
    mine(user: UserPayload): Promise<({
        customer: {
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
        assignedAdmin: ({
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
        }) | null;
        messages: ({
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
        })[];
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.SupportConversationStatus;
        customerId: number;
        assignedAdminId: number | null;
        lastMessageAt: Date | null;
    }) | null>;
    messages(id: number, query: ListMessagesQueryDto): Promise<{
        items: ({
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
        })[];
        pageInfo: {
            hasMore: boolean;
            nextBeforeId: number;
        };
    }>;
    read(id: number, user: UserPayload, body: MarkConversationReadDto): Promise<{
        lastReadMessageId: number;
        unreadCount: number;
    }>;
}
export declare class AdminChatController {
    private readonly chat;
    constructor(chat: ChatService);
    list(query: AdminConversationQueryDto): Promise<{
        items: ({
            customer: {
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
            assignedAdmin: ({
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
            }) | null;
            messages: ({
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
            })[];
        } & {
            id: number;
            createdAt: Date;
            updatedAt: Date;
            status: import("@prisma/client").$Enums.SupportConversationStatus;
            customerId: number;
            assignedAdminId: number | null;
            lastMessageAt: Date | null;
        })[];
        pagination: {
            page: number;
            limit: number;
            total: number;
            totalPages: number;
        };
    }>;
    getOne(id: number): import("@prisma/client").Prisma.Prisma__SupportConversationClient<({
        customer: {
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
        assignedAdmin: ({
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
        }) | null;
        messages: ({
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
        })[];
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.SupportConversationStatus;
        customerId: number;
        assignedAdminId: number | null;
        lastMessageAt: Date | null;
    }) | null, null, import("@prisma/client/runtime/client").DefaultArgs, import("@prisma/client").Prisma.PrismaClientOptions>;
    status(id: number, body: UpdateConversationStatusDto): Promise<{
        customer: {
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
        assignedAdmin: ({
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
        }) | null;
        messages: ({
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
        })[];
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.SupportConversationStatus;
        customerId: number;
        assignedAdminId: number | null;
        lastMessageAt: Date | null;
    }>;
    assignment(id: number, body: AssignConversationDto): Promise<{
        customer: {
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
        assignedAdmin: ({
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
        }) | null;
        messages: ({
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
        })[];
    } & {
        id: number;
        createdAt: Date;
        updatedAt: Date;
        status: import("@prisma/client").$Enums.SupportConversationStatus;
        customerId: number;
        assignedAdminId: number | null;
        lastMessageAt: Date | null;
    }>;
}
