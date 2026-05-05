import { Migration } from '@mikro-orm/migrations';

export class Migration20260505191648 extends Migration {

  override async up(): Promise<void> {
    this.addSql(`drop index "onboarding_activations_email_index";`);

    this.addSql(`alter table "onboarding_activations" add constraint "onboarding_activations_email_unique" unique ("email");`);
  }

  override async down(): Promise<void> {
    this.addSql(`alter table "onboarding_activations" drop constraint "onboarding_activations_email_unique";`);

    this.addSql(`create index "onboarding_activations_email_index" on "onboarding_activations" ("email");`);
  }

}
