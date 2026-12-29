import { integer, jsonb, pgTable, serial, text, timestamp } from "drizzle-orm/pg-core";

/** Papan Produksi: shot/adegan yang disimpan dari Studio (karakter + kostum + latar + properti + cerita). */
export const shots = pgTable("shots", {
  id: serial("id").primaryKey(),
  title: text("title").notNull(),
  note: text("note").notNull().default(""),
  state: jsonb("state").notNull(),
  thumb: text("thumb").notNull().default(""),
  storyNo: integer("story_no"),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export type ShotRow = typeof shots.$inferSelect;
