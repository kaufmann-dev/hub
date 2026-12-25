ALTER TABLE "city" ADD COLUMN "favorite" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "market_watchlist" ADD COLUMN "favorite" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "website" ADD COLUMN "favorite" boolean DEFAULT false NOT NULL;