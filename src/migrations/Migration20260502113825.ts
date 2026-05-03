import { Migration } from '@mikro-orm/migrations';

export class Migration20260502113825 extends Migration {
  override async up(): Promise<void> {
    this.addSql(
      `create table "onboarding_activations" ("id" uuid not null, "created_at" timestamptz not null, "updated_at" timestamptz not null, "deleted_at" timestamptz null, "email" varchar(255) not null, "status" varchar(255) not null default 'created', "onboarding_choices" jsonb not null, "paid_at" timestamptz null, "claimed_at" timestamptz null, "superseded_at" timestamptz null, "access_email_sent_at" timestamptz null, "user_id" uuid null, constraint "onboarding_activations_pkey" primary key ("id"));`,
    );
    this.addSql(
      `create index "onboarding_activations_email_index" on "onboarding_activations" ("email");`,
    );

    this.addSql(
      `alter table "onboarding_activations" add constraint "onboarding_activations_user_id_foreign" foreign key ("user_id") references "users" ("id") on update cascade on delete set null;`,
    );
  }

  override async down(): Promise<void> {
    this.addSql(`drop table if exists "onboarding_activations" cascade;`);
  }
}
