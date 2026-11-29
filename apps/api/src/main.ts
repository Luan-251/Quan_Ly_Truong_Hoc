import { Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AppModule } from './app.module';
import type { Env } from './config/env';

async function bootstrap(): Promise<void> {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);
  const config = app.get<ConfigService<Env, true>>(ConfigService);

  // Mọi route có tiền tố /api, VD: /api/auth/login
  app.setGlobalPrefix('api');
  // Lấy đúng IP người dùng khi chạy sau reverse proxy (nginx) — cần cho rate limit
  app.set('trust proxy', 1);
  app.use(helmet());

  // CORS: chỉ cho các origin liệt kê trong CORS_ORIGINS (.env)
  const origins = config
    .get('CORS_ORIGINS', { infer: true })
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  app.enableCors({ origin: origins, credentials: true });

  // Swagger: http://localhost:3000/api/docs
  const doc = new DocumentBuilder()
    .setTitle('Quản Lý Trường Học API')
    .setDescription('API cổng thông tin THPT Sao Mai')
    .setVersion('0.1.0')
    .addBearerAuth()
    .build();
  SwaggerModule.setup('api/docs', app, SwaggerModule.createDocument(app, doc));

  app.enableShutdownHooks();
  const port = config.get('API_PORT', { infer: true });
  await app.listen(port);
  Logger.log(`API chạy tại http://localhost:${port}/api — Swagger: /api/docs`, 'Bootstrap');
}

void bootstrap();
