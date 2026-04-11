import { Migration } from '@mikro-orm/migrations';

export class Migration20260322212810 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table "subscribers" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "user_id" uuid not null, "paddle_subscription_id" varchar(255) not null, "paddle_customer_id" varchar(255) not null, "status" varchar(255) not null, constraint "subscribers_pkey" primary key ("id"));`,
    );
    this.addSql(
      `alter table "subscribers" add constraint "subscribers_paddle_subscription_id_unique" unique ("paddle_subscription_id");`,
    );

    this.addSql(
      `alter table "subscribers" add constraint "subscribers_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "subscribers" cascade;`);
  }
}
