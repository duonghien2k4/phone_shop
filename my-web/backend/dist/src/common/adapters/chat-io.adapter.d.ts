import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { Server, ServerOptions } from 'socket.io';
export declare class ChatIoAdapter extends IoAdapter {
    private readonly configService;
    constructor(app: INestApplication, configService: ConfigService);
    createIOServer(port: number, options?: ServerOptions): Server;
}
