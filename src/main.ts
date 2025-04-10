import * as cookieParser from 'cookie-parser';
import * as dayjs from 'dayjs';
import * as timezone from 'dayjs/plugin/timezone';
import * as utc from 'dayjs/plugin/utc';

import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';

import { AppModule } from './app.module';
import { NestFactory } from '@nestjs/core';
import { Sequelize } from 'sequelize-typescript';
import { ValidationPipe } from '@nestjs/common';
import { initSeeds } from './seeds';
import { runMigrations } from './migration-runner';

dayjs.extend(utc);
dayjs.extend(timezone);
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  const origins = process.env.FRONTEND_ORIGINS?.split(',') ?? [];

  app.enableCors({
    origin: origins,
    // methods: 'GET,POST,PUT,DELETE',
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

  const sequelize = app.get(Sequelize);
  await runMigrations(sequelize);

  await initSeeds();
  await app.listen(process.env.PORT ?? 3000);
}
bootstrap();
