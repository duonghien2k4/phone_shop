import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { IoAdapter } from '@nestjs/platform-socket.io';
import { Server, ServerOptions } from 'socket.io';

export class ChatIoAdapter extends IoAdapter {
  constructor(
    app: INestApplication,
    private readonly configService: ConfigService,
  ) {
    super(app);
  }

  createIOServer(port: number, options?: ServerOptions): Server {
    const frontendUrl =
      this.configService.get<string>('frontendUrl') ?? 'http://localhost:3000';
    const allowedOrigins = this.configService.get<string>(
      'cors.allowedOrigins',
    );
    const origins = allowedOrigins
      ? allowedOrigins.split(',').map((url) => url.trim())
      : [
          frontendUrl,
          'http://localhost:3000',
          'http://127.0.0.1:3000',
          'http://[::1]:3000',
        ];

    return super.createIOServer(port, {
      ...options,
      cors: {
        origin: origins,
        credentials: true,
        methods: ['GET', 'POST'],
      },
    }) as Server;
  }
}
