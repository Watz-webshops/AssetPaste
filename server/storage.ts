// Referenced from blueprint:javascript_database
import { 
  exactTokens, 
  webhookEvents, 
  ogmMismatches,
  type ExactToken, 
  type InsertExactToken,
  type WebhookEvent,
  type InsertWebhookEvent,
  type OgmMismatch,
  type InsertOgmMismatch
} from "@shared/schema";
import { db } from "./db";
import { eq, and, gte, lte, desc, or, like } from "drizzle-orm";

export interface IStorage {
  // Exact Tokens
  getExactToken(division: number): Promise<ExactToken | undefined>;
  upsertExactToken(token: InsertExactToken): Promise<ExactToken>;
  
  // Webhook Events
  createWebhookEvent(event: InsertWebhookEvent): Promise<WebhookEvent>;
  getLatestWebhookEvent(): Promise<WebhookEvent | undefined>;
  markWebhookEventProcessed(id: number): Promise<void>;
  
  // OGM Mismatches
  createMismatch(mismatch: InsertOgmMismatch): Promise<OgmMismatch>;
  getMismatch(id: number): Promise<OgmMismatch | undefined>;
  getAllMismatches(filters?: {
    search?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<OgmMismatch[]>;
  resolveMismatch(id: number): Promise<OgmMismatch | undefined>;
}

export class DatabaseStorage implements IStorage {
  // Exact Tokens
  async getExactToken(division: number): Promise<ExactToken | undefined> {
    const [token] = await db
      .select()
      .from(exactTokens)
      .where(eq(exactTokens.division, division));
    return token || undefined;
  }

  async upsertExactToken(token: InsertExactToken): Promise<ExactToken> {
    const [result] = await db
      .insert(exactTokens)
      .values({
        ...token,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: exactTokens.division,
        set: {
          accessToken: token.accessToken,
          refreshToken: token.refreshToken,
          expiresAt: token.expiresAt,
          updatedAt: new Date(),
        },
      })
      .returning();
    return result;
  }

  // Webhook Events
  async createWebhookEvent(event: InsertWebhookEvent): Promise<WebhookEvent> {
    const [result] = await db
      .insert(webhookEvents)
      .values(event)
      .returning();
    return result;
  }

  async getLatestWebhookEvent(): Promise<WebhookEvent | undefined> {
    const [event] = await db
      .select()
      .from(webhookEvents)
      .orderBy(desc(webhookEvents.receivedAt))
      .limit(1);
    return event || undefined;
  }

  async markWebhookEventProcessed(id: number): Promise<void> {
    await db
      .update(webhookEvents)
      .set({ processedAt: new Date() })
      .where(eq(webhookEvents.id, id));
  }

  // OGM Mismatches
  async createMismatch(mismatch: InsertOgmMismatch): Promise<OgmMismatch> {
    const [result] = await db
      .insert(ogmMismatches)
      .values(mismatch)
      .returning();
    return result;
  }

  async getMismatch(id: number): Promise<OgmMismatch | undefined> {
    const [mismatch] = await db
      .select()
      .from(ogmMismatches)
      .where(eq(ogmMismatches.id, id));
    return mismatch || undefined;
  }

  async getAllMismatches(filters?: {
    search?: string;
    status?: string;
    dateFrom?: string;
    dateTo?: string;
  }): Promise<OgmMismatch[]> {
    let query = db.select().from(ogmMismatches);

    const conditions = [];

    // Status filter
    if (filters?.status === 'pending') {
      conditions.push(eq(ogmMismatches.resolved, false));
    } else if (filters?.status === 'resolved') {
      conditions.push(eq(ogmMismatches.resolved, true));
    }

    // Date filters
    if (filters?.dateFrom) {
      conditions.push(gte(ogmMismatches.createdAt, new Date(filters.dateFrom)));
    }
    if (filters?.dateTo) {
      const toDate = new Date(filters.dateTo);
      toDate.setHours(23, 59, 59, 999);
      conditions.push(lte(ogmMismatches.createdAt, toDate));
    }

    // Search filter (invoice, debtor, OGM)
    if (filters?.search) {
      const searchTerm = `%${filters.search}%`;
      conditions.push(
        or(
          like(ogmMismatches.invoiceNumber, searchTerm),
          like(ogmMismatches.debtorName, searchTerm),
          like(ogmMismatches.ogmExpected, searchTerm),
          like(ogmMismatches.ogmFound, searchTerm)
        )!
      );
    }

    if (conditions.length > 0) {
      query = query.where(and(...conditions)!) as any;
    }

    const results = await query.orderBy(desc(ogmMismatches.createdAt));
    return results;
  }

  async resolveMismatch(id: number): Promise<OgmMismatch | undefined> {
    const [result] = await db
      .update(ogmMismatches)
      .set({ resolved: true })
      .where(eq(ogmMismatches.id, id))
      .returning();
    return result || undefined;
  }
}

export const storage = new DatabaseStorage();
