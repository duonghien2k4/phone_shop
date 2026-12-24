import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';

const conversationInclude = {
  customer: { include: { profile: true } },
  assignedAdmin: { include: { profile: true } },
  messages: {
    include: { sender: { include: { profile: true } } },
    orderBy: { id: 'desc' as const },
    take: 1,
  },
} as const;

const messageInclude = {
  sender: { include: { profile: true } },
} as const;

@Injectable()
export class ChatService {
  constructor(private readonly prisma: PrismaService) {}

  async openConversation(customerId: number) {
    const conversation = await this.prisma.supportConversation.upsert({
      where: { customerId },
      create: { customerId, status: 'OPEN' },
      update: { status: 'OPEN' },
      include: conversationInclude,
    });
    return conversation;
  }

  async getMine(customerId: number) {
    return this.prisma.supportConversation.findUnique({
      where: { customerId },
      include: conversationInclude,
    });
  }

  async getMessages(conversationId: number, beforeId?: number, limit = 50) {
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

  async sendMessage(
    conversationId: number,
    senderId: number,
    senderType: 'CUSTOMER' | 'ADMIN',
    clientMessageId: string,
    content: string,
  ) {
    const cleanContent = content.trim();
    if (!cleanContent) throw new BadRequestException('Tin nhắn không được để trống');

    const conversation = await this.prisma.supportConversation.findUnique({
      where: { id: conversationId },
    });
    if (!conversation) throw new NotFoundException('Không tìm thấy hội thoại');
    if (senderType === 'CUSTOMER' && conversation.customerId !== senderId) {
      throw new NotFoundException('Không tìm thấy hội thoại');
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

  async revokeMessage(
    conversationId: number,
    messageId: number,
    senderId: number,
  ) {
    const message = await this.prisma.supportMessage.findFirst({
      where: { id: messageId, conversationId },
    });
    if (!message) throw new NotFoundException('Không tìm thấy tin nhắn');
    if (message.senderId !== senderId) {
      throw new ForbiddenException('Bạn chỉ có thể thu hồi tin nhắn của mình');
    }
    if (message.isRecalled) return message;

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

  async markRead(conversationId: number, userId: number, lastReadMessageId: number) {
    const message = await this.prisma.supportMessage.findFirst({
      where: { id: lastReadMessageId, conversationId },
    });
    if (!message) throw new NotFoundException('Không tìm thấy tin nhắn');

    await this.prisma.supportReadCursor.upsert({
      where: { conversationId_userId: { conversationId, userId } },
      create: { conversationId, userId, lastReadMessageId, lastReadAt: new Date() },
      update: { lastReadMessageId, lastReadAt: new Date() },
    });
    return { lastReadMessageId, unreadCount: 0 };
  }

  async listAdmin(status: 'OPEN' | 'CLOSED' | 'ALL', search: string, page: number, limit: number) {
    const where = {
      ...(status !== 'ALL' ? { status } : {}),
      ...(search
        ? {
            OR: [
              { customer: { email: { contains: search, mode: 'insensitive' as const } } },
              { customer: { profile: { fullName: { contains: search, mode: 'insensitive' as const } } } },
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

  getAdminConversation(id: number) {
    return this.prisma.supportConversation.findUnique({
      where: { id },
      include: conversationInclude,
    });
  }

  async updateStatus(id: number, status: 'OPEN' | 'CLOSED') {
    return this.prisma.supportConversation.update({
      where: { id },
      data: { status },
      include: conversationInclude,
    });
  }

  async assign(id: number, assignedAdminId: number | null) {
    return this.prisma.supportConversation.update({
      where: { id },
      data: { assignedAdminId },
      include: conversationInclude,
    });
  }
}
