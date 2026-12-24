import { Module } from '@nestjs/common';
import { ClerkAuthGuard } from '../../common/guards/clerk-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { AdminChatController, ChatController } from './chat.controller';
import { ChatGateway } from './chat.gateway';
import { ChatSocketAuthService } from './chat-socket-auth.service';
import { ChatService } from './chat.service';

@Module({
  controllers: [ChatController, AdminChatController],
  providers: [
    ChatService,
    ChatGateway,
    ChatSocketAuthService,
    ClerkAuthGuard,
    RolesGuard,
  ],
})
export class ChatModule {}
