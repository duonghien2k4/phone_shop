/**
 * main.ts — Bootstrap NestJS Application
 * Sets up: Helmet, CORS, ValidationPipe, Global Filter, Global Interceptor, Cookie Parser.
 *
 * Related: src/app.module.ts, src/common/filters/, src/common/interceptors/
 * Pattern: NestJS bootstrap with security hardening
 */
import { ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import cookieParser from 'cookie-parser';
import * as express from 'express';
import helmet from 'helmet';
import { join } from 'path';
import { AppModule } from './app.module';
import { AllExceptionsFilter } from './common/filters/all-exceptions.filter';
import { ResponseInterceptor } from './common/interceptors/response.interceptor';
import { ChatIoAdapter } from './common/adapters/chat-io.adapter';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create(AppModule, { bodyParser: false });

  const configService = app.get(ConfigService);
  app.useWebSocketAdapter(new ChatIoAdapter(app, configService));
  const port = configService.get<number>('port') ?? 3001;
  const frontendUrl =
    configService.get<string>('frontendUrl') ?? 'http://localhost:3000';

  const allowedOriginsStr = configService.get<string>('cors.allowedOrigins');
  const allowedOrigins = allowedOriginsStr
    ? allowedOriginsStr.split(',').map((url) => url.trim())
    : [
        frontendUrl,
        'http://localhost:3000',
        'http://127.0.0.1:3000',
        'http://[::1]:3000',
      ];

  // Security
  app.use(
    helmet({
      crossOriginResourcePolicy: { policy: 'cross-origin' },
    }),
  );

  // Large payload for image upload/signature base64
  app.use(express.json({
    limit: '20mb',
    verify: (request: express.Request & { rawBody?: Buffer }, _response, buffer) => {
      if (request.originalUrl === '/api/payments/stripe/webhook') {
        request.rawBody = Buffer.from(buffer);
      }
    },
  }));
  app.use(express.urlencoded({ limit: '20mb', extended: true }));

  // Static files for uploaded documents
  app.use('/uploads', express.static(join(process.cwd(), 'uploads')));

  // CORS
  app.enableCors({
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Idempotency-Key'],
  });

  // Cookie Parser
  app.use(cookieParser());

  // Global pipes, filters, interceptors
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      transform: true,
      transformOptions: { enableImplicitConversion: true },
    }),
  );
  app.useGlobalFilters(new AllExceptionsFilter());
  app.useGlobalInterceptors(new ResponseInterceptor());

  // API prefix
  app.setGlobalPrefix('api');

  await app.listen(port);
  console.log(`PHONE_SHOP Backend running on: http://localhost:${port}/api`);
}

void bootstrap();
