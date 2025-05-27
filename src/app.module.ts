import * as Joi from 'joi';

import { ConfigModule, ConfigService } from '@nestjs/config';
import {
  JwtAuthGuard,
  OwnershipGuard,
  RolesGuard,
  UserThrottlerGuard,
} from './common/guards';
import { MiddlewareConsumer, Module } from '@nestjs/common';

import { APP_GUARD } from '@nestjs/core';
import { AppService } from './app.service';
import { AuthModule } from './modules/auth/auth.module';
import { BullModule } from '@nestjs/bullmq';
import { DictionariesModule } from './modules/dictionaries/dictionaries.module';
import { EmotionsModule } from './modules/emotions/emotions.module';
import { FeelingsModule } from './modules/feelings/feelings.module';
import { MoodsModule } from './modules/moods/moods.module';
import { NotificationModule } from './modules/notification/notification.module';
import { OtpModule } from './modules/otp/otp.module';
import { ScheduleModule } from '@nestjs/schedule';
import { SequelizeModule } from '@nestjs/sequelize';
import { ThoughtsModule } from './modules/thoughts/thoughts.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { TimezoneMiddleware } from './common/middleware';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        JWT_ACCESS_SECRET: Joi.string().required(),
        JWT_REFRESH_SECRET: Joi.string().required(),
        BCRYPT_SALT_ROUNDS: Joi.number().required(),
        DB_DIALECT: Joi.string().valid('postgres').required(),
        DB_HOST: Joi.string().hostname().required(),
        DB_PORT: Joi.number().port().required(),
        DB_USER: Joi.string().required(),
        DB_PASSWORD: Joi.string().required(),
        DB_NAME: Joi.string().required(),
        TOKEN_EMAIL_SECRET: Joi.string().required(),
        SMTP_HOST: Joi.string().required(),
        SMTP_PORT: Joi.number().required(),
        SMTP_SECURE: Joi.boolean().required(),
        SMTP_USER: Joi.string().required(),
        SMTP_PASS: Joi.string().required(),
        EMAIL_FROM: Joi.string().required(),
        OATH_GOOGLE_CLIENT_ID: Joi.string().required(),
        OAUTH_GOOGLE_CLIENT_SECRET: Joi.string().required(),
        API_PUBLIC_URL: Joi.string().required(),
        FRONTEND_ORIGINS: Joi.string().required(),
        ALLOWED_REDIRECT_URIS: Joi.string().required(),
        VAPID_PUBLIC_KEY: Joi.string().required(),
        VAPID_PRIVATE_KEY: Joi.string().required(),
        REDIS_HOST: Joi.string().required(),
        REDIS_PORT: Joi.number().required(),
        REDIS_PASSWORD: Joi.string().required(),
        REDIS_URL: Joi.string().required(),
      }),
    }),
    SequelizeModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        dialect: configService.get('DB_DIALECT'),
        host: configService.get('DB_HOST'),
        port: configService.get('DB_PORT'),
        username: configService.get('DB_USER'),
        password: configService.get('DB_PASSWORD'),
        database: configService.get('DB_NAME'),
        autoLoadModels: true,
      }),
      inject: [ConfigService],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: async (configService: ConfigService) => ({
        connection: {
          family: 0,
          url: configService.get('REDIS_URL'),
          host: configService.get('REDIS_HOST'),
          port: configService.get('REDIS_PORT'),
          password: configService.get('REDIS_PASSWORD'),
        },
      }),
      inject: [ConfigService],
    }),
    ScheduleModule.forRoot(),
    ThrottlerModule.forRoot({
      throttlers: [
        {
          ttl: 60000,
          limit: 15,
        },
      ],
    }),
    UsersModule,
    AuthModule,
    MoodsModule,
    ThoughtsModule,
    OtpModule,
    EmotionsModule,
    DictionariesModule,
    FeelingsModule,
    NotificationModule,
  ],
  // controllers: [AppController],
  providers: [
    {
      provide: APP_GUARD,
      useClass: JwtAuthGuard,
    },
    {
      provide: APP_GUARD,
      useClass: UserThrottlerGuard,
    },

    {
      provide: APP_GUARD,
      useClass: RolesGuard,
    },
    {
      provide: APP_GUARD,
      useClass: OwnershipGuard,
    },

    AppService,
  ],
})
export class AppModule {
  configure(consumer: MiddlewareConsumer) {
    consumer.apply(TimezoneMiddleware).forRoutes('*');
  }
}
