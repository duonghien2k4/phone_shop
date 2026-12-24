import {
  ConnectedSocket,
  MessageBody,
  OnGatewayConnection,
  OnGatewayDisconnect,
  SubscribeMessage,
  WebSocketGateway,
  WebSocketServer,
} from '@nestjs/websockets';
import { Logger } from '@nestjs/common';
import { DefaultEventsMap, Server, Socket } from 'socket.io';
import { PrismaService } from '../../database/prisma.service';
import { ChatService } from './chat.service';
import { ChatSocketAuthService } from './chat-socket-auth.service';
import {
  JoinConversationDto,
  RevokeSupportMessageDto,
  SendSupportMessageDto,
  SocketReadDto,
  TypingConversationDto,
} from './dto/chat.dto';

interface ChatSocketUser {
  id: number;
  role: string;
}

interface ChatSocketData {
  user?: ChatSocketUser;
  authPromise?: Promise<ChatSocketUser>;
}

type ChatSocket = Socket<
  DefaultEventsMap,
  DefaultEventsMap,
  DefaultEventsMap,
  ChatSocketData
>;

@WebSocketGateway({
  namespace: '/chat',
  cors: { origin: true, credentials: true },
})
export class ChatGateway implements OnGatewayConnection, OnGatewayDisconnect {
  private readonly logger = new Logger(ChatGateway.name);

  @WebSocketServer()
  server: Server;

  constructor(
    private readonly chat: ChatService,
    private readonly prisma: PrismaService,
    private readonly authService: ChatSocketAuthService,
  ) {}

  async handleConnection(client: ChatSocket) {
    try {
      const token =
        (client.handshake.auth?.token as string | undefined) ||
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
    } catch (error: unknown) {
      this.logger.warn(
        `Rejected chat socket connection: ${
          error instanceof Error ? error.message : 'authentication failed'
        }`,
      );
      client.disconnect(true);
    }
  }

  handleDisconnect(client: ChatSocket) {
    const user = client.data.user;
    if (user) {
      void this.server.emit('user:offline', {
        userId: user.id,
        userType: user.role === 'ADMIN' ? 'ADMIN' : 'CUSTOMER',
      });
    }
  }

  @SubscribeMessage('chat:join')
  async join(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() body: JoinConversationDto,
  ) {
    await this.ensureAccess(client, body.conversationId);
    await client.join(`conversation:${body.conversationId}`);
  }

  @SubscribeMessage('chat:leave')
  async leave(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() body: JoinConversationDto,
  ) {
    await client.leave(`conversation:${body.conversationId}`);
  }

  @SubscribeMessage('typing:start')
  async typingStart(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() body: TypingConversationDto,
  ) {
    await this.ensureAccess(client, body.conversationId);
    client.to(`conversation:${body.conversationId}`).emit('typing:start', {
      conversationId: body.conversationId,
    });
  }

  @SubscribeMessage('typing:stop')
  async typingStop(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() body: TypingConversationDto,
  ) {
    await this.ensureAccess(client, body.conversationId);
    client.to(`conversation:${body.conversationId}`).emit('typing:stop', {
      conversationId: body.conversationId,
    });
  }

  @SubscribeMessage('message:send')
  async send(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() body: SendSupportMessageDto,
  ) {
    const user = await this.getSocketUser(client);
    const conversation = await this.ensureAccess(client, body.conversationId);
    const senderType =
      user.id === conversation.customerId ? 'CUSTOMER' : 'ADMIN';
    const message = await this.chat.sendMessage(
      body.conversationId,
      user.id,
      senderType,
      body.clientMessageId,
      body.content,
    );
    this.server
      .to(`conversation:${body.conversationId}`)
      .emit('message:new', message);
    this.server.emit('conversation:updated', {
      conversationId: body.conversationId,
      message,
    });
    return { success: true, message };
  }

  @SubscribeMessage('message:revoke')
  async revoke(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() body: RevokeSupportMessageDto,
  ) {
    const user = await this.getSocketUser(client);
    await this.ensureAccess(client, body.conversationId);
    const message = await this.chat.revokeMessage(
      body.conversationId,
      body.messageId,
      user.id,
    );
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

  @SubscribeMessage('chat:read')
  async read(
    @ConnectedSocket() client: ChatSocket,
    @MessageBody() body: SocketReadDto,
  ) {
    const user = await this.getSocketUser(client);
    await this.ensureAccess(client, body.conversationId);
    const result = await this.chat.markRead(
      body.conversationId,
      user.id,
      body.lastReadMessageId,
    );
    this.server.to(`conversation:${body.conversationId}`).emit('message:read', {
      conversationId: body.conversationId,
      lastReadMessageId: result.lastReadMessageId,
    });
    return { success: true, ...result };
  }

  private async ensureAccess(
    client: ChatSocket,
    conversationId: number,
  ): Promise<{ customerId: number }> {
    const user = await this.getSocketUser(client);
    const conversation = await this.prisma.supportConversation.findUnique({
      where: { id: conversationId },
      select: { customerId: true },
    });
    if (
      !conversation ||
      (conversation.customerId !== user.id && user.role !== 'ADMIN')
    ) {
      throw new Error('Không có quyền truy cập hội thoại');
    }
    return conversation;
  }

  private async getSocketUser(client: ChatSocket): Promise<ChatSocketUser> {
    const authenticatedUser = client.data.user;
    if (authenticatedUser) return authenticatedUser;

    const authentication = client.data.authPromise;
    if (!authentication) throw new Error('Chưa xác thực');
    const user = await authentication;
    client.data.user = user;
    return user;
  }
}
