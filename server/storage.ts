import {
  users,
  buyers,
  buyerHistory,
  type User,
  type InsertUser,
  type Buyer,
  type InsertBuyer,
  type UpdateBuyer,
  type BuyerHistory,
  type InsertBuyerHistory,
  type BuyerSearchParams,
} from "@shared/schema";
import { db } from "./db";
import { eq, and, desc, asc, ilike, or, count, sql } from "drizzle-orm";
import session from "express-session";
import connectPg from "connect-pg-simple";

const PostgresSessionStore = connectPg(session);

export interface IStorage {
  // User operations
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;

  // Buyer operations
  getBuyers(params: BuyerSearchParams, userId?: string): Promise<{
    buyers: Buyer[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }>;
  getBuyer(id: string): Promise<Buyer | undefined>;
  createBuyer(buyer: InsertBuyer): Promise<Buyer>;
  updateBuyer(id: string, buyer: UpdateBuyer, userId: string): Promise<Buyer | null>;
  deleteBuyer(id: string, userId: string): Promise<boolean>;
  getBuyersByIds(ids: string[]): Promise<Buyer[]>;

  // History operations
  getBuyerHistory(buyerId: string, limit?: number): Promise<BuyerHistory[]>;
  createHistoryEntry(entry: InsertBuyerHistory): Promise<BuyerHistory>;

  // Session store
  sessionStore: session.Store;
}

export class DatabaseStorage implements IStorage {
  public sessionStore: session.Store;

  constructor() {
    this.sessionStore = new PostgresSessionStore({
      conString: process.env.DATABASE_URL,
      createTableIfMissing: false,
    });
  }

  // User operations
  async getUser(id: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    const [user] = await db.select().from(users).where(eq(users.username, username));
    return user;
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const [user] = await db
      .insert(users)
      .values(insertUser)
      .returning();
    return user;
  }

  // Buyer operations
  async getBuyers(params: BuyerSearchParams, userId?: string): Promise<{
    buyers: Buyer[];
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const page = params.page || 1;
    const pageSize = 10;
    const offset = (page - 1) * pageSize;

    let query = db.select().from(buyers);
    let countQuery = db.select({ count: count() }).from(buyers);

    // Build where conditions
    const conditions = [];

    if (params.search) {
      const searchCondition = or(
        ilike(buyers.fullName, `%${params.search}%`),
        ilike(buyers.phone, `%${params.search}%`),
        ilike(buyers.email, `%${params.search}%`)
      );
      if (searchCondition) conditions.push(searchCondition);
    }

    if (params.city) {
      conditions.push(eq(buyers.city, params.city as any));
    }

    if (params.propertyType) {
      conditions.push(eq(buyers.propertyType, params.propertyType as any));
    }

    if (params.status) {
      conditions.push(eq(buyers.status, params.status as any));
    }

    if (params.timeline) {
      conditions.push(eq(buyers.timeline, params.timeline as any));
    }

    if (userId) {
      conditions.push(eq(buyers.ownerId, userId));
    }

    if (conditions.length > 0) {
      const whereCondition = conditions.reduce((acc, condition) => 
        acc ? and(acc, condition) : condition
      );
      query = query.where(whereCondition);
      countQuery = countQuery.where(whereCondition);
    }

    // Add sorting
    const sortBy = params.sortBy || 'updatedAt';
    const sortOrder = params.sortOrder || 'desc';
    
    if (sortOrder === 'asc') {
      query = query.orderBy(asc(buyers[sortBy as keyof typeof buyers] as any));
    } else {
      query = query.orderBy(desc(buyers[sortBy as keyof typeof buyers] as any));
    }

    // Add pagination
    query = query.limit(pageSize).offset(offset);

    const [buyerResults, totalResults] = await Promise.all([
      query,
      countQuery
    ]);

    const total = totalResults[0]?.count || 0;
    const totalPages = Math.ceil(total / pageSize);

    return {
      buyers: buyerResults,
      total,
      page,
      pageSize,
      totalPages,
    };
  }

  async getBuyer(id: string): Promise<Buyer | undefined> {
    const [buyer] = await db.select().from(buyers).where(eq(buyers.id, id));
    return buyer;
  }

  async createBuyer(buyer: InsertBuyer): Promise<Buyer> {
    const [newBuyer] = await db
      .insert(buyers)
      .values({
        ...buyer,
        updatedAt: new Date(),
      })
      .returning();
    return newBuyer;
  }

  async updateBuyer(id: string, buyerUpdate: UpdateBuyer, userId: string): Promise<Buyer | null> {
    // First check if the buyer exists and belongs to the user
    const existingBuyer = await this.getBuyer(id);
    if (!existingBuyer || existingBuyer.ownerId !== userId) {
      return null;
    }

    // Check for concurrency conflict if updatedAt is provided
    if (buyerUpdate.updatedAt && existingBuyer.updatedAt) {
      const existingTime = new Date(existingBuyer.updatedAt).getTime();
      const providedTime = new Date(buyerUpdate.updatedAt).getTime();
      if (providedTime < existingTime) {
        throw new Error("Record has been modified by another user. Please refresh and try again.");
      }
    }

    const [updatedBuyer] = await db
      .update(buyers)
      .set({
        ...buyerUpdate,
        updatedAt: new Date(),
      })
      .where(and(eq(buyers.id, id), eq(buyers.ownerId, userId)))
      .returning();

    return updatedBuyer || null;
  }

  async deleteBuyer(id: string, userId: string): Promise<boolean> {
    const result = await db
      .delete(buyers)
      .where(and(eq(buyers.id, id), eq(buyers.ownerId, userId)))
      .returning();

    return result.length > 0;
  }

  async getBuyersByIds(ids: string[]): Promise<Buyer[]> {
    if (ids.length === 0) return [];
    
    return await db
      .select()
      .from(buyers)
      .where(sql`${buyers.id} = ANY(${ids})`);
  }

  // History operations
  async getBuyerHistory(buyerId: string, limit: number = 10): Promise<BuyerHistory[]> {
    return await db
      .select()
      .from(buyerHistory)
      .where(eq(buyerHistory.buyerId, buyerId))
      .orderBy(desc(buyerHistory.changedAt))
      .limit(limit);
  }

  async createHistoryEntry(entry: InsertBuyerHistory): Promise<BuyerHistory> {
    const [historyEntry] = await db
      .insert(buyerHistory)
      .values(entry)
      .returning();
    return historyEntry;
  }
}

export const storage = new DatabaseStorage();
