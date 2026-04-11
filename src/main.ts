import * as cookieParser from 'cookie-parser';
import * as dayjs from 'dayjs';
import * as timezone from 'dayjs/plugin/timezone';
import * as utc from 'dayjs/plugin/utc';

import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import { MikroORM } from '@mikro-orm/core';
import { EntityManager } from '@mikro-orm/postgresql';

import { AppModule } from './app.module';
import { NestFactory } from '@nestjs/core';
import { ValidationPipe } from '@nestjs/common';
import { initSeeds } from './seeds';

dayjs.extend(utc);
dayjs.extend(timezone);

async function bootstrap() {
  const app = await NestFactory.create(AppModule, { rawBody: true });
  const origins = process.env.FRONTEND_ORIGINS?.split(',') ?? [];

  app.enableCors({
    origin: origins,
    allowedHeaders: 'Content-Type,Authorization,X-Timezone',
    credentials: true,
  });
  app.useGlobalPipes(
    new ValidationPipe({
      whitelist: true,
      forbidNonWhitelisted: true,
      skipMissingProperties: false,
    }),
  );
  app.setGlobalPrefix('api/v1.0');
  app.use(cookieParser());

  const config = new DocumentBuilder()
    .setTitle('API Docs')
    .setDescription('API documentation')
    .setVersion('1.0')
    .addBearerAuth({
      type: 'http',
      scheme: 'bearer',
      bearerFormat: 'JWT',
      name: 'JWT',
      description: 'Enter JWT token',
      in: 'header',
    })
    .addGlobalParameters()
    .build();
  const document = SwaggerModule.createDocument(app, config);
  SwaggerModule.setup('api/docs', app, document, {
    swaggerOptions: {
      persistAuthorization: true,
    },
  });

  const orm = app.get(MikroORM);
  await orm.getMigrator().up();

  const em = app.get(EntityManager).fork();
  await initSeeds(em);

  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
