import {
  Body,
  Controller,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ClerkAuthGuard } from '../../common/guards/clerk-auth.guard';
import { RolesGuard } from '../../common/guards/roles.guard';
import { Roles } from '../../common/decorators/roles.decorator';
import { GetUser } from '../../common/decorators/get-user.decorator';
import type { UserPayload } from '../../common/decorators/get-user.decorator';
import { ChatService } from './chat.service';
import {
  AdminConversationQueryDto,
  AssignConversationDto,
  ListMessagesQueryDto,
  MarkConversationReadDto,
  UpdateConversationStatusDto,
} from './dto/chat.dto';

@Controller('chat')
export class ChatController {
  constructor(private readonly chat: ChatService) {}

  @UseGuards(ClerkAuthGuard)
  @Post('conversations')
  open(@GetUser() user: UserPayload) {
    return this.chat.openConversation(user.sub);
  }

  @UseGuards(ClerkAuthGuard)
  @Get('conversations/mine')
  mine(@GetUser() user: UserPayload) {
    return this.chat.getMine(user.sub);
  }

  @UseGuards(ClerkAuthGuard)
  @Get('conversations/:id/messages')
  messages(
    @Param('id', ParseIntPipe) id: number,
    @Query() query: ListMessagesQueryDto,
  ) {
    return this.chat.getMessages(id, query.beforeId, query.limit);
  }

  @UseGuards(ClerkAuthGuard)
  @Post('conversations/:id/read')
  read(
    @Param('id', ParseIntPipe) id: number,
    @GetUser() user: UserPayload,
    @Body() body: MarkConversationReadDto,
  ) {
    return this.chat.markRead(id, user.sub, body.lastReadMessageId);
  }
}

@UseGuards(ClerkAuthGuard, RolesGuard)
@Roles('ADMIN')
@Controller('admin/chat')
export class AdminChatController {
  constructor(private readonly chat: ChatService) {}

  @Get('conversations')
  list(@Query() query: AdminConversationQueryDto) {
    return this.chat.listAdmin(
      query.status ?? 'ALL',
      query.search ?? '',
      query.page,
      query.limit,
    );
  }

  @Get('conversations/:id')
  getOne(@Param('id', ParseIntPipe) id: number) {
    return this.chat.getAdminConversation(id);
  }

  @Patch('conversations/:id/status')
  status(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: UpdateConversationStatusDto,
  ) {
    return this.chat.updateStatus(id, body.status);
  }

  @Patch('conversations/:id/assignment')
  assignment(
    @Param('id', ParseIntPipe) id: number,
    @Body() body: AssignConversationDto,
  ) {
    return this.chat.assign(id, body.assignedAdminId);
  }
}
