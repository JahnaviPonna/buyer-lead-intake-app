import { sql } from "drizzle-orm";
import { 
  pgTable, 
  varchar, 
  text, 
  integer, 
  timestamp, 
  jsonb,
  pgEnum,
  index
} from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { createInsertSchema, createSelectSchema } from "drizzle-zod";
import { z } from "zod";

// Enums
export const cityEnum = pgEnum("city", ["Chandigarh", "Mohali", "Zirakpur", "Panchkula", "Other"]);
export const propertyTypeEnum = pgEnum("property_type", ["Apartment", "Villa", "Plot", "Office", "Retail"]);
export const bhkEnum = pgEnum("bhk", ["1", "2", "3", "4", "Studio"]);
export const purposeEnum = pgEnum("purpose", ["Buy", "Rent"]);
export const timelineEnum = pgEnum("timeline", ["0-3m", "3-6m", ">6m", "Exploring"]);
export const sourceEnum = pgEnum("source", ["Website", "Referral", "Walk-in", "Call", "Other"]);
export const statusEnum = pgEnum("status", ["New", "Qualified", "Contacted", "Visited", "Negotiation", "Converted", "Dropped"]);

// Session storage table (required for auth)
export const sessions = pgTable(
  "sessions",
  {
    sid: varchar("sid").primaryKey(),
    sess: jsonb("sess").notNull(),
    expire: timestamp("expire").notNull(),
  },
  (table) => [index("IDX_session_expire").on(table.expire)],
);

// Users table (required for auth)
export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: varchar("username", { length: 100 }).notNull().unique(),
  password: text("password").notNull(),
  email: varchar("email", { length: 255 }),
  firstName: varchar("first_name", { length: 100 }),
  lastName: varchar("last_name", { length: 100 }),
  profileImageUrl: varchar("profile_image_url", { length: 500 }),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Buyers table
export const buyers = pgTable("buyers", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fullName: varchar("full_name", { length: 80 }).notNull(),
  email: varchar("email", { length: 255 }),
  phone: varchar("phone", { length: 15 }).notNull(),
  city: cityEnum("city").notNull(),
  propertyType: propertyTypeEnum("property_type").notNull(),
  bhk: bhkEnum("bhk"),
  purpose: purposeEnum("purpose").notNull(),
  budgetMin: integer("budget_min"),
  budgetMax: integer("budget_max"),
  timeline: timelineEnum("timeline").notNull(),
  source: sourceEnum("source").notNull(),
  status: statusEnum("status").notNull().default("New"),
  notes: text("notes"),
  tags: text("tags").array(),
  ownerId: varchar("owner_id").notNull().references(() => users.id),
  createdAt: timestamp("created_at").defaultNow(),
  updatedAt: timestamp("updated_at").defaultNow(),
});

// Buyer history table for audit trail
export const buyerHistory = pgTable("buyer_history", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  buyerId: varchar("buyer_id").notNull().references(() => buyers.id, { onDelete: "cascade" }),
  changedBy: varchar("changed_by").notNull().references(() => users.id),
  changedAt: timestamp("changed_at").defaultNow(),
  diff: jsonb("diff").notNull(), // JSON of changed fields with old and new values
});

// Relations
export const usersRelations = relations(users, ({ many }) => ({
  ownedBuyers: many(buyers),
  historyEntries: many(buyerHistory),
}));

export const buyersRelations = relations(buyers, ({ one, many }) => ({
  owner: one(users, {
    fields: [buyers.ownerId],
    references: [users.id],
  }),
  history: many(buyerHistory),
}));

export const buyerHistoryRelations = relations(buyerHistory, ({ one }) => ({
  buyer: one(buyers, {
    fields: [buyerHistory.buyerId],
    references: [buyers.id],
  }),
  changedByUser: one(users, {
    fields: [buyerHistory.changedBy],
    references: [users.id],
  }),
}));

// Zod schemas
export const insertUserSchema = createInsertSchema(users, {
  username: z.string().min(2).max(100),
  password: z.string().min(6),
  email: z.string().email().optional(),
}).pick({
  username: true,
  password: true,
});

// Base buyer schema without refine validation
const baseBuyerSchema = createInsertSchema(buyers, {
  fullName: z.string().min(2).max(80),
  email: z.string().email().optional().or(z.literal("")),
  phone: z.string().min(10).max(15).regex(/^\+?[\d\s-()]+$/, "Invalid phone format"),
  budgetMin: z.number().int().positive().optional(),
  budgetMax: z.number().int().positive().optional(),
  notes: z.string().max(1000).optional().or(z.literal("")),
  tags: z.array(z.string()).optional(),
}).omit({
  id: true,
  createdAt: true,
  updatedAt: true,
});

export const insertBuyerSchema = baseBuyerSchema.refine((data) => {
  // BHK required for Apartment/Villa
  if ((data.propertyType === "Apartment" || data.propertyType === "Villa") && !data.bhk) {
    return false;
  }
  // BHK not allowed for other property types
  if (data.propertyType !== "Apartment" && data.propertyType !== "Villa" && data.bhk) {
    return false;
  }
  // Budget max >= budget min
  if (data.budgetMin && data.budgetMax && data.budgetMax < data.budgetMin) {
    return false;
  }
  return true;
}, {
  message: "Invalid property/BHK combination or budget range",
});

export const updateBuyerSchema = baseBuyerSchema.partial().extend({
  updatedAt: z.date().optional(),
});

export const insertBuyerHistorySchema = createInsertSchema(buyerHistory).omit({
  id: true,
  changedAt: true,
});

// Types
export type User = typeof users.$inferSelect;
export type InsertUser = z.infer<typeof insertUserSchema>;
export type Buyer = typeof buyers.$inferSelect;
export type InsertBuyer = z.infer<typeof insertBuyerSchema>;
export type UpdateBuyer = z.infer<typeof updateBuyerSchema>;
export type BuyerHistory = typeof buyerHistory.$inferSelect;
export type InsertBuyerHistory = z.infer<typeof insertBuyerHistorySchema>;

// Search params type
export type BuyerSearchParams = {
  page?: number;
  search?: string;
  city?: string;
  propertyType?: string;
  status?: string;
  timeline?: string;
  sortBy?: string;
  sortOrder?: "asc" | "desc";
};

// CSV import types
export type CSVBuyerRow = {
  fullName: string;
  email?: string;
  phone: string;
  city: string;
  propertyType: string;
  bhk?: string;
  purpose: string;
  budgetMin?: string;
  budgetMax?: string;
  timeline: string;
  source: string;
  notes?: string;
  tags?: string;
  status?: string;
};

export type CSVImportResult = {
  rowIndex: number;
  isValid: boolean;
  errors: string[];
  data?: InsertBuyer;
};
