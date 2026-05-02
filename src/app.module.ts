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
import { MikroOrmModule } from '@mikro-orm/nestjs';
import { Migrator } from '@mikro-orm/migrations';
import { TsMorphMetadataProvider } from '@mikro-orm/reflection';
import { MoodsModule } from './modules/moods/moods.module';
import { NotificationModule } from './modules/notification/notification.module';
import { OtpModule } from './modules/otp/otp.module';
import { PostgreSqlDriver } from '@mikro-orm/postgresql';
import { ScheduleModule } from '@nestjs/schedule';
import { ThoughtsModule } from './modules/thoughts/thoughts.module';
import { ThrottlerModule } from '@nestjs/throttler';
import { TimezoneMiddleware } from './common/middleware';
import { AiModule } from './modules/ai/ai.module';
import { OnboardingActivationsModule } from './modules/onboarding-activations/onboarding-activations.module';
import { SubscribersModule } from './modules/subscribers/subscribers.module';
import { UsersModule } from './modules/users/users.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validationSchema: Joi.object({
        JWT_ACCESS_SECRET: Joi.string().required(),
        JWT_REFRESH_SECRET: Joi.string().required(),
        BCRYPT_SALT_ROUNDS: Joi.number().required(),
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
        PADDLE_API_KEY: Joi.string().required(),
        PADDLE_WEBHOOK_SECRET: Joi.string().allow('').required(),
        PADDLE_ENVIRONMENT: Joi.string()
          .valid('sandbox', 'production')
          .required(),
        GEMINI_API_KEY: Joi.string().required(),
        GEMINI_MODEL: Joi.string().default('gemini-2.5-flash'),
      }),
    }),
    MikroOrmModule.forRootAsync({
      imports: [ConfigModule],
      driver: PostgreSqlDriver,
      useFactory: (configService: ConfigService) => ({
        driver: PostgreSqlDriver,
        host: configService.get<string>('DB_HOST'),
        port: configService.get<number>('DB_PORT'),
        user: configService.get<string>('DB_USER'),
        password: configService.get<string>('DB_PASSWORD'),
        dbName: configService.get<string>('DB_NAME'),
        autoLoadEntities: true,
        metadataProvider: TsMorphMetadataProvider,
        extensions: [Migrator],
        migrations: {
          path: './dist/migrations',
          pathTs: './src/migrations',
          tableName: 'mikro_orm_migrations',
          glob: '!(*.d).{js,ts}',
        },
      }),
      inject: [ConfigService],
    }),
    BullModule.forRootAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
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
          limit: 25,
        },
        {
          name: 'ai',
          ttl: 60000,
          limit: 5,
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
    SubscribersModule,
    AiModule,
    OnboardingActivationsModule,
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
