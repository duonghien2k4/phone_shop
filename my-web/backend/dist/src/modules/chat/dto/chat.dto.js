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
exports.RevokeSupportMessageDto = exports.SocketReadDto = exports.TypingConversationDto = exports.JoinConversationDto = exports.AssignConversationDto = exports.UpdateConversationStatusDto = exports.MarkConversationReadDto = exports.SendSupportMessageDto = exports.ListMessagesQueryDto = exports.AdminConversationQueryDto = void 0;
const class_transformer_1 = require("class-transformer");
const class_validator_1 = require("class-validator");
const client_1 = require("@prisma/client");
class AdminConversationQueryDto {
    page = 1;
    limit = 30;
    status;
    search;
}
exports.AdminConversationQueryDto = AdminConversationQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Object)
], AdminConversationQueryDto.prototype, "page", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Object)
], AdminConversationQueryDto.prototype, "limit", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsIn)(['OPEN', 'CLOSED', 'ALL']),
    __metadata("design:type", String)
], AdminConversationQueryDto.prototype, "status", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(100),
    __metadata("design:type", String)
], AdminConversationQueryDto.prototype, "search", void 0);
class ListMessagesQueryDto {
    beforeId;
    limit = 50;
}
exports.ListMessagesQueryDto = ListMessagesQueryDto;
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], ListMessagesQueryDto.prototype, "beforeId", void 0);
__decorate([
    (0, class_validator_1.IsOptional)(),
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    (0, class_validator_1.Max)(100),
    __metadata("design:type", Object)
], ListMessagesQueryDto.prototype, "limit", void 0);
class SendSupportMessageDto {
    conversationId;
    clientMessageId;
    content;
}
exports.SendSupportMessageDto = SendSupportMessageDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], SendSupportMessageDto.prototype, "conversationId", void 0);
__decorate([
    (0, class_validator_1.IsUUID)(),
    __metadata("design:type", String)
], SendSupportMessageDto.prototype, "clientMessageId", void 0);
__decorate([
    (0, class_validator_1.IsString)(),
    (0, class_validator_1.MaxLength)(2000),
    (0, class_validator_1.Matches)(/\S/, { message: 'Tin nhắn không được để trống' }),
    __metadata("design:type", String)
], SendSupportMessageDto.prototype, "content", void 0);
class MarkConversationReadDto {
    lastReadMessageId;
}
exports.MarkConversationReadDto = MarkConversationReadDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], MarkConversationReadDto.prototype, "lastReadMessageId", void 0);
class UpdateConversationStatusDto {
    status;
}
exports.UpdateConversationStatusDto = UpdateConversationStatusDto;
__decorate([
    (0, class_validator_1.IsEnum)(client_1.SupportConversationStatus),
    __metadata("design:type", String)
], UpdateConversationStatusDto.prototype, "status", void 0);
class AssignConversationDto {
    assignedAdminId;
}
exports.AssignConversationDto = AssignConversationDto;
__decorate([
    (0, class_transformer_1.Transform)(({ value }) => (value === null ? null : Number(value))),
    (0, class_validator_1.ValidateIf)((_object, value) => value !== null),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Object)
], AssignConversationDto.prototype, "assignedAdminId", void 0);
class JoinConversationDto {
    conversationId;
}
exports.JoinConversationDto = JoinConversationDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], JoinConversationDto.prototype, "conversationId", void 0);
class TypingConversationDto extends JoinConversationDto {
}
exports.TypingConversationDto = TypingConversationDto;
class SocketReadDto extends JoinConversationDto {
    lastReadMessageId;
}
exports.SocketReadDto = SocketReadDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], SocketReadDto.prototype, "lastReadMessageId", void 0);
class RevokeSupportMessageDto extends JoinConversationDto {
    messageId;
}
exports.RevokeSupportMessageDto = RevokeSupportMessageDto;
__decorate([
    (0, class_transformer_1.Type)(() => Number),
    (0, class_validator_1.IsInt)(),
    (0, class_validator_1.Min)(1),
    __metadata("design:type", Number)
], RevokeSupportMessageDto.prototype, "messageId", void 0);
//# sourceMappingURL=chat.dto.js.map