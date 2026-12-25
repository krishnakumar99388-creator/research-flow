import { sqliteTable,text,integer } from "drizzle-orm/sqlite-core";
export const studies=sqliteTable("studies",{id:text("id").primaryKey(),owner:text("owner").notNull(),payload:text("payload").notNull(),revision:integer("revision").notNull()});
export const members=sqliteTable("members",{id:text("id").primaryKey(),study:text("study").notNull(),email:text("email").notNull()});
