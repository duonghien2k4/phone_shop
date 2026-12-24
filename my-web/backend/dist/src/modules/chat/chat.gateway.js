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
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
var ChatGateway_1;
Object.defineProperty(exports, "__esModule", { value: true });
exports.ChatGateway = void 0;
const websockets_1 = require("@nestjs/websockets");
const common_1 = require("@nestjs/common");
const socket_io_1 = require("socket.io");
const prisma_service_1 = require("../../database/prisma.service");
const chat_service_1 = require("./chat.service");
const chat_socket_auth_service_1 = require("./chat-socket-auth.service");
const chat_dto_1 = require("./dto/chat.dto");
let ChatGateway = ChatGateway_1 = class ChatGateway {
    chat;
    prisma;
    authService;
    logger = new common_1.Logger(ChatGateway_1.name);
    server;
    constructor(chat, prisma, authService) {
        this.chat = chat;
        this.prisma = prisma;
        this.authService = authService;
    }
    async handleConnection(client) {
        try {
            const token = client.handshake.auth?.token ||
                (client.handshake.headers.authorization?.replace(/^Bearer\s+/i, '') ??
                    '');
            const authentication = this.authService
                .authenticate(token)
                .then((user) => ({ id: user.sub, role: user.role }));
            client.data.authPromise = authentication;
            const user = await authentication;
            client.data.user = user;
            await client.join(`user:${user.id}`);
            this.server.to(`user:${user.id}`).emit('user:online', {
                userId: user.id,
                userType: user.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER',
                online: true,
            });
        }
        catch (error) {
            this.logger.warn(`Rejected chat socket connection: ${error instanceof Error ? error.message : 'authentication failed'}`);
            client.disconnect(true);
        }
    }
    handleDisconnect(client) {
        const user = client.data.user;
        if (user) {
            void this.server.emit('user:offline', {
                userId: user.id,
                userType: user.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER',
            });
        }
    }
    async join(client, body) {
        await this.ensureAccess(client, body.conversationId);
        await client.join(`conversation:${body.conversationId}`);
    }
    async leave(client, body) {
        await client.leave(`conversation:${body.conversationId}`);
    }
    async typingStart(client, body) {
        await this.ensureAccess(client, body.conversationId);
        client.to(`conversation:${body.conversationId}`).emit('typing:start', {
            conversationId: body.conversationId,
        });
    }
    async typingStop(client, body) {
        await this.ensureAccess(client, body.conversationId);
        client.to(`conversation:${body.conversationId}`).emit('typing:stop', {
            conversationId: body.conversationId,
        });
    }
    async send(client, body) {
        const user = await this.getSocketUser(client);
        const conversation = await this.ensureAccess(client, body.conversationId);
        const senderType = user.id === conversation.customerId ? 'CUSTOMER' : 'ADMIN';
        const message = await this.chat.sendMessage(body.conversationId, user.id, senderType, body.clientMessageId, body.content);
        this.server
            .to(`conversation:${body.conversationId}`)
            .emit('message:new', message);
        this.server.emit('conversation:updated', {
            conversationId: body.conversationId,
            message,
        });
        return { success: true, message };
    }
    async revoke(client, body) {
        const user = await this.getSocketUser(client);
        await this.ensureAccess(client, body.conversationId);
        const message = await this.chat.revokeMessage(body.conversationId, body.messageId, user.id);
        this.server
            .to(`conversation:${body.conversationId}`)
            .emit('message:recalled', message);
        this.server.emit('conversation:updated', {
            conversationId: body.conversationId,
            message,
            recalled: true,
        });
        return { success: true, message };
    }
    async read(client, body) {
        const user = await this.getSocketUser(client);
        await this.ensureAccess(client, body.conversationId);
        const result = await this.chat.markRead(body.conversationId, user.id, body.lastReadMessageId);
        this.server.to(`conversation:${body.conversationId}`).emit('message:read', {
            conversationId: body.conversationId,
            lastReadMessageId: result.lastReadMessageId,
        });
        return { success: true, ...result };
    }
    async ensureAccess(client, conversationId) {
        const user = await this.getSocketUser(client);
        const conversation = await this.prisma.supportConversation.findUnique({
            where: { id: conversationId },
            select: { customerId: true },
        });
        if (!conversation ||
            (conversation.customerId !== user.id && user.role !== 'ADMIN')) {
            throw new Error('Không có quyền truy cập hội thoại');
        }
        return conversation;
    }
    async getSocketUser(client) {
        const authenticatedUser = client.data.user;
        if (authenticatedUser)
            return authenticatedUser;
        const authentication = client.data.authPromise;
        if (!authentication)
            throw new Error('Chưa xác thực');
        const user = await authentication;
        client.data.user = user;
        return user;
    }
};
exports.ChatGateway = ChatGateway;
__decorate([
    (0, websockets_1.WebSocketServer)(),
    __metadata("design:type", socket_io_1.Server)
], ChatGateway.prototype, "server", void 0);
__decorate([
    (0, websockets_1.SubscribeMessage)('chat:join'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, chat_dto_1.JoinConversationDto]),
    __metadata("design:returntype", Promise)
], ChatGateway.prototype, "join", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('chat:leave'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, chat_dto_1.JoinConversationDto]),
    __metadata("design:returntype", Promise)
], ChatGateway.prototype, "leave", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('typing:start'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, chat_dto_1.TypingConversationDto]),
    __metadata("design:returntype", Promise)
], ChatGateway.prototype, "typingStart", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('typing:stop'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, chat_dto_1.TypingConversationDto]),
    __metadata("design:returntype", Promise)
], ChatGateway.prototype, "typingStop", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('message:send'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, chat_dto_1.SendSupportMessageDto]),
    __metadata("design:returntype", Promise)
], ChatGateway.prototype, "send", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('message:revoke'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, chat_dto_1.RevokeSupportMessageDto]),
    __metadata("design:returntype", Promise)
], ChatGateway.prototype, "revoke", null);
__decorate([
    (0, websockets_1.SubscribeMessage)('chat:read'),
    __param(0, (0, websockets_1.ConnectedSocket)()),
    __param(1, (0, websockets_1.MessageBody)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object, chat_dto_1.SocketReadDto]),
    __metadata("design:returntype", Promise)
], ChatGateway.prototype, "read", null);
exports.ChatGateway = ChatGateway = ChatGateway_1 = __decorate([
    (0, websockets_1.WebSocketGateway)({
        namespace: '/chat',
        cors: { origin: true, credentials: true },
    }),
    __metadata("design:paramtypes", [chat_service_1.ChatService,
        prisma_service_1.PrismaService,
        chat_socket_auth_service_1.ChatSocketAuthService])
], ChatGateway);
//# sourceMappingURL=chat.gateway.js.map