import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma.service';
import { ChatService } from './chat.service';

describe('ChatService', () => {
  const createService = () => {
    const prisma = {
      supportConversation: {
        findUnique: jest.fn(),
        update: jest.fn(),
      },
      supportMessage: {
        upsert: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
      },
      supportReadCursor: {
        upsert: jest.fn(),
      },
    };

    return {
      service: new ChatService(prisma as unknown as PrismaService),
      prisma,
    };
  };

  it('does not let a customer send a message to another customer conversation', async () => {
    const { service, prisma } = createService();
    prisma.supportConversation.findUnique.mockResolvedValue({
      id: 21,
      customerId: 99,
    });

    await expect(
      service.sendMessage(
        21,
        11,
        'CUSTOMER',
        '38fa02be-5c0a-4a46-9551-e7a8ef6c20a2',
        'Hello',
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.supportMessage.upsert).not.toHaveBeenCalled();
  });

  it('trims and stores a message idempotently by client message id', async () => {
    const { service, prisma } = createService();
    const storedMessage = { id: 5, content: 'Xin chào' };
    prisma.supportConversation.findUnique.mockResolvedValue({
      id: 21,
      customerId: 11,
    });
    prisma.supportMessage.upsert.mockResolvedValue(storedMessage);
    prisma.supportConversation.update.mockResolvedValue({});

    const result = await service.sendMessage(
      21,
      11,
      'CUSTOMER',
      '38fa02be-5c0a-4a46-9551-e7a8ef6c20a2',
      '  Xin chào  ',
    );

    expect(result).toBe(storedMessage);
    expect(prisma.supportMessage.upsert).toHaveBeenCalledWith({
      where: {
        conversationId_senderId_clientMessageId: {
          conversationId: 21,
          senderId: 11,
          clientMessageId: '38fa02be-5c0a-4a46-9551-e7a8ef6c20a2',
        },
      },
      create: {
        conversationId: 21,
        senderId: 11,
        senderType: 'CUSTOMER',
        clientMessageId: '38fa02be-5c0a-4a46-9551-e7a8ef6c20a2',
        content: 'Xin chào',
      },
      update: {},
      include: { sender: { include: { profile: true } } },
    });
    expect(prisma.supportConversation.update).toHaveBeenCalled();
  });

  it('rejects empty message content before accessing the database', async () => {
    const { service, prisma } = createService();

    await expect(
      service.sendMessage(
        21,
        11,
        'CUSTOMER',
        '38fa02be-5c0a-4a46-9551-e7a8ef6c20a2',
        '   ',
      ),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.supportConversation.findUnique).not.toHaveBeenCalled();
  });

  it('lets a sender revoke their own message and removes its content', async () => {
    const { service, prisma } = createService();
    prisma.supportMessage.findFirst.mockResolvedValue({
      id: 5,
      conversationId: 21,
      senderId: 11,
      isRecalled: false,
    });
    const recalledMessage = { id: 5, content: '', isRecalled: true };
    prisma.supportMessage.update.mockResolvedValue(recalledMessage);

    const result = await service.revokeMessage(21, 5, 11);

    expect(result).toBe(recalledMessage);
    expect(prisma.supportMessage.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 5 },
        data: expect.objectContaining({ content: '', isRecalled: true }),
      }),
    );
  });

  it('does not let a user revoke another sender’s message', async () => {
    const { service, prisma } = createService();
    prisma.supportMessage.findFirst.mockResolvedValue({
      id: 5,
      conversationId: 21,
      senderId: 99,
      isRecalled: false,
    });

    await expect(service.revokeMessage(21, 5, 11)).rejects.toBeInstanceOf(
      ForbiddenException,
    );
    expect(prisma.supportMessage.update).not.toHaveBeenCalled();
  });

  it('returns an already-recalled own message without updating it again', async () => {
    const { service, prisma } = createService();
    const recalledMessage = {
      id: 5,
      conversationId: 21,
      senderId: 11,
      isRecalled: true,
    };
    prisma.supportMessage.findFirst.mockResolvedValue(recalledMessage);

    await expect(service.revokeMessage(21, 5, 11)).resolves.toBe(
      recalledMessage,
    );
    expect(prisma.supportMessage.update).not.toHaveBeenCalled();
  });

  it('does not advance a read cursor when the message is not in the conversation', async () => {
    const { service, prisma } = createService();
    prisma.supportMessage.findFirst.mockResolvedValue(null);

    await expect(service.markRead(21, 11, 99)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.supportReadCursor.upsert).not.toHaveBeenCalled();
  });
});
