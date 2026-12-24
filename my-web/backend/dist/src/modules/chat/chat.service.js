"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatService = void 0;
const common_1 = require("@nestjs/common");
const prisma_service_1 = require("../../database/prisma.service");
const conversationInclude = {
    customer: { include: { profile: true } },
    assignedAdmin: { include: { profile: true } },
    messages: {
        include: { sender: { include: { profile: true } } },
        orderBy: { id: 'desc' },
        take: 1,
    },
};
const messageInclude = {
    sender: { include: { profile: true } },
};
let ChatService = class ChatService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async openConversation(customerId) {
        const conversation = await this.prisma.supportConversation.upsert({
            where: { customerId },
            create: { customerId, status: 'OPEN' },
            update: { status: 'OPEN' },
            include: conversationInclude,
        });
        return conversation;
    }
    async getMine(customerId) {
        return this.prisma.supportConversation.findUnique({
            where: { customerId },
            include: conversationInclude,
        });
    }
    async getMessages(conversationId, beforeId, limit = 50) {
        const items = await this.prisma.supportMessage.findMany({
            where: {
                conversationId,
                ...(beforeId ? { id: { lt: beforeId } } : {}),
            },
            include: messageInclude,
            orderBy: { id: 'desc' },
            take: Math.min(Math.max(limit, 1), 100),
        });
        items.reverse();
        return {
            items,
            pageInfo: {
                hasMore: items.length === Math.min(Math.max(limit, 1), 100),
                nextBeforeId: items[0]?.id ?? null,
            },
        };
    }
    async sendMessage(conversationId, senderId, senderType, clientMessageId, content) {
        const cleanContent = content.trim();
        if (!cleanContent)
            throw new common_1.BadRequestException('Tin nhắn không được để trống');
        const conversation = await this.prisma.supportConversation.findUnique({
            where: { id: conversationId },
        });
        if (!conversation)
            throw new common_1.NotFoundException('Không tìm thấy hội thoại');
        if (senderType === 'CUSTOMER' && conversation.customerId !== senderId) {
            throw new common_1.NotFoundException('Không tìm thấy hội thoại');
        }
        const message = await this.prisma.supportMessage.upsert({
            where: {
                conversationId_senderId_clientMessageId: {
                    conversationId,
                    senderId,
                    clientMessageId,
                },
            },
            create: {
                conversationId,
                senderId,
                senderType,
                clientMessageId,
                content: cleanContent,
            },
            update: {},
            include: messageInclude,
        });
        await this.prisma.supportConversation.update({
            where: { id: conversationId },
            data: { lastMessageAt: new Date(), status: 'OPEN' },
        });
        return message;
    }
    async revokeMessage(conversationId, messageId, senderId) {
        const message = await this.prisma.supportMessage.findFirst({
            where: { id: messageId, conversationId },
        });
        if (!message)
            throw new common_1.NotFoundException('Không tìm thấy tin nhắn');
        if (message.senderId !== senderId) {
            throw new common_1.ForbiddenException('Bạn chỉ có thể thu hồi tin nhắn của mình');
        }
        if (message.isRecalled)
            return message;
        return this.prisma.supportMessage.update({
            where: { id: messageId },
            data: {
                content: '',
                isRecalled: true,
                recalledAt: new Date(),
            },
            include: messageInclude,
        });
    }
    async markRead(conversationId, userId, lastReadMessageId) {
        const message = await this.prisma.supportMessage.findFirst({
            where: { id: lastReadMessageId, conversationId },
        });
        if (!message)
            throw new common_1.NotFoundException('Không tìm thấy tin nhắn');
        await this.prisma.supportReadCursor.upsert({
            where: { conversationId_userId: { conversationId, userId } },
            create: { conversationId, userId, lastReadMessageId, lastReadAt: new Date() },
            update: { lastReadMessageId, lastReadAt: new Date() },
        });
        return { lastReadMessageId, unreadCount: 0 };
    }
    async listAdmin(status, search, page, limit) {
        const where = {
            ...(status !== 'ALL' ? { status } : {}),
            ...(search
                ? {
                    OR: [
                        { customer: { email: { contains: search, mode: 'insensitive' } } },
                        { customer: { profile: { fullName: { contains: search, mode: 'insensitive' } } } },
                    ],
                }
                : {}),
        };
        const [items, total] = await Promise.all([
            this.prisma.supportConversation.findMany({
                where,
                include: conversationInclude,
                orderBy: [{ lastMessageAt: 'desc' }, { updatedAt: 'desc' }],
                skip: (page - 1) * limit,
                take: limit,
            }),
            this.prisma.supportConversation.count({ where }),
        ]);
        return {
            items,
            pagination: { page, limit, total, totalPages: Math.ceil(total / limit) },
        };
    }
    getAdminConversation(id) {
        return this.prisma.supportConversation.findUnique({
            where: { id },
            include: conversationInclude,
        });
    }
    async updateStatus(id, status) {
        return this.prisma.supportConversation.update({
            where: { id },
            data: { status },
            include: conversationInclude,
        });
    }
    async assign(id, assignedAdminId) {
        return this.prisma.supportConversation.update({
            where: { id },
            data: { assignedAdminId },
            include: conversationInclude,
        });
    }
};
exports.ChatService = ChatService;
exports.ChatService = ChatService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], ChatService);
//# sourceMappingURL=chat.service.js.map