import { PrismaService } from '../../database/prisma.service';
export declare class ChatService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    openConversation(customerId: number): Promise<{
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
    getMine(customerId: number): Promise<({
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
    getMessages(conversationId: number, beforeId?: number, limit?: number): Promise<{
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
    sendMessage(conversationId: number, senderId: number, senderType: 'CUSTOMER' | 'ADMIN', clientMessageId: string, content: string): Promise<{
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
    }>;
    revokeMessage(conversationId: number, messageId: number, senderId: number): Promise<{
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
    }>;
    markRead(conversationId: number, userId: number, lastReadMessageId: number): Promise<{
        lastReadMessageId: number;
        unreadCount: number;
    }>;
    listAdmin(status: 'OPEN' | 'CLOSED' | 'ALL', search: string, page: number, limit: number): Promise<{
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
    getAdminConversation(id: number): import("@prisma/client").Prisma.Prisma__SupportConversationClient<({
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
    updateStatus(id: number, status: 'OPEN' | 'CLOSED'): Promise<{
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
    assign(id: number, assignedAdminId: number | null): Promise<{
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
