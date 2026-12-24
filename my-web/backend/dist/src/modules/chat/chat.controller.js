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
Object.defineProperty(exports, "__esModule", { value: true });
exports.AdminChatController = exports.ChatController = void 0;
const common_1 = require("@nestjs/common");
const clerk_auth_guard_1 = require("../../common/guards/clerk-auth.guard");
const roles_guard_1 = require("../../common/guards/roles.guard");
const roles_decorator_1 = require("../../common/decorators/roles.decorator");
const get_user_decorator_1 = require("../../common/decorators/get-user.decorator");
const chat_service_1 = require("./chat.service");
const chat_dto_1 = require("./dto/chat.dto");
let ChatController = class ChatController {
    chat;
    constructor(chat) {
        this.chat = chat;
    }
    open(user) {
        return this.chat.openConversation(user.sub);
    }
    mine(user) {
        return this.chat.getMine(user.sub);
    }
    messages(id, query) {
        return this.chat.getMessages(id, query.beforeId, query.limit);
    }
    read(id, user, body) {
        return this.chat.markRead(id, user.sub, body.lastReadMessageId);
    }
};
exports.ChatController = ChatController;
__decorate([
    (0, common_1.UseGuards)(clerk_auth_guard_1.ClerkAuthGuard),
    (0, common_1.Post)('conversations'),
    __param(0, (0, get_user_decorator_1.GetUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "open", null);
__decorate([
    (0, common_1.UseGuards)(clerk_auth_guard_1.ClerkAuthGuard),
    (0, common_1.Get)('conversations/mine'),
    __param(0, (0, get_user_decorator_1.GetUser)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "mine", null);
__decorate([
    (0, common_1.UseGuards)(clerk_auth_guard_1.ClerkAuthGuard),
    (0, common_1.Get)('conversations/:id/messages'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, chat_dto_1.ListMessagesQueryDto]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "messages", null);
__decorate([
    (0, common_1.UseGuards)(clerk_auth_guard_1.ClerkAuthGuard),
    (0, common_1.Post)('conversations/:id/read'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, get_user_decorator_1.GetUser)()),
    __param(2, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, Object, chat_dto_1.MarkConversationReadDto]),
    __metadata("design:returntype", void 0)
], ChatController.prototype, "read", null);
exports.ChatController = ChatController = __decorate([
    (0, common_1.Controller)('chat'),
    __metadata("design:paramtypes", [chat_service_1.ChatService])
], ChatController);
let AdminChatController = class AdminChatController {
    chat;
    constructor(chat) {
        this.chat = chat;
    }
    list(query) {
        return this.chat.listAdmin(query.status ?? 'ALL', query.search ?? '', query.page, query.limit);
    }
    getOne(id) {
        return this.chat.getAdminConversation(id);
    }
    status(id, body) {
        return this.chat.updateStatus(id, body.status);
    }
    assignment(id, body) {
        return this.chat.assign(id, body.assignedAdminId);
    }
};
exports.AdminChatController = AdminChatController;
__decorate([
    (0, common_1.Get)('conversations'),
    __param(0, (0, common_1.Query)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [chat_dto_1.AdminConversationQueryDto]),
    __metadata("design:returntype", void 0)
], AdminChatController.prototype, "list", null);
__decorate([
    (0, common_1.Get)('conversations/:id'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number]),
    __metadata("design:returntype", void 0)
], AdminChatController.prototype, "getOne", null);
__decorate([
    (0, common_1.Patch)('conversations/:id/status'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, chat_dto_1.UpdateConversationStatusDto]),
    __metadata("design:returntype", void 0)
], AdminChatController.prototype, "status", null);
__decorate([
    (0, common_1.Patch)('conversations/:id/assignment'),
    __param(0, (0, common_1.Param)('id', common_1.ParseIntPipe)),
    __param(1, (0, common_1.Body)()),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Number, chat_dto_1.AssignConversationDto]),
    __metadata("design:returntype", void 0)
], AdminChatController.prototype, "assignment", null);
exports.AdminChatController = AdminChatController = __decorate([
    (0, common_1.UseGuards)(clerk_auth_guard_1.ClerkAuthGuard, roles_guard_1.RolesGuard),
    (0, roles_decorator_1.Roles)('ADMIN'),
    (0, common_1.Controller)('admin/chat'),
    __metadata("design:paramtypes", [chat_service_1.ChatService])
], AdminChatController);
//# sourceMappingURL=chat.controller.js.map