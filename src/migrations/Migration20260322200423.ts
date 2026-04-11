import { Migration } from '@mikro-orm/migrations';

export class Migration20260322200423 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table "emotions_dict" ("id" uuid not null, "name" varchar(255) not null, constraint "emotions_dict_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "emotions_dict" add constraint "emotions_dict_name_unique" unique ("name");`,
    );

    this.addSql(
      `create table "feelings_dict" ("id" uuid not null, "name" varchar(255) not null, "score" int not null default 0, constraint "feelings_dict_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "feelings_dict" add constraint "feelings_dict_name_unique" unique ("name");`,
    );

    this.addSql(
      `create table "otps" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "email" varchar(255) not null, "code" varchar(255) not null, "attempts" int not null default 0, "expires_at" timestamptz not null, constraint "otps_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "users" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "role" varchar(255) not null default 'guest', "first_name" varchar(255) null, "last_name" varchar(255) null, "password" varchar(255) null, "email" varchar(255) not null, "refresh_token" varchar(255) null, "provider" varchar(255) not null default 'local', "provider_id" varchar(255) null, constraint "users_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "thoughts" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "content" text not null, "user_id" uuid not null, constraint "thoughts_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "push_subscriptions" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "endpoint" varchar(255) not null, "keys" text not null, "user_id" uuid null, constraint "push_subscriptions_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "moods" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "rating" int not null, "user_id" uuid not null, constraint "moods_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "feelings" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "user_id" uuid not null, "feeling_id" uuid not null, constraint "feelings_pkey" primary key ("id"));`,
    );

    this.addSql(
      `create table "emotions" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "user_id" uuid not null, "emotion_id" uuid not null, constraint "emotions_pkey" primary key ("id"));`,
    );

    this.addSql(
      `alter table "thoughts" add constraint "thoughts_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "push_subscriptions" add constraint "push_subscriptions_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade on delete set null;`,
    );

    this.addSql(
      `alter table "moods" add constraint "moods_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "feelings" add constraint "feelings_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade;`,
    );
    this.addSql(
      `alter table "feelings" add constraint "feelings_feeling_id_foreign" foreign key ("feeling_id") references "feelings_dict" ("id") on update cascade;`,
    );

    this.addSql(
      `alter table "emotions" add constraint "emotions_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade;`,
    );
    this.addSql(
      `alter table "emotions" add constraint "emotions_emotion_id_foreign" foreign key ("emotion_id") references "emotions_dict" ("id") on update cascade;`,
    );
  }
}
