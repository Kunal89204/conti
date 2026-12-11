ALTER TABLE "users" ADD COLUMN "username" varchar(32);
--> statement-breakpoint
UPDATE "users" SET "username" = 'user_' || "id";
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "username" SET NOT NULL;
--> statement-breakpoint
ALTER TABLE "users" ADD CONSTRAINT "users_username_unique" UNIQUE("username");
--> statement-breakpoint
ALTER TABLE "users" ALTER COLUMN "email" DROP NOT NULL;
