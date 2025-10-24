import { sql } from "drizzle-orm";
import { pgTable, text, varchar, integer, timestamp, boolean, numeric, jsonb, uuid, bigserial } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

// OAuth tokens per division (only 1 division for this app)
export const exactTokens = pgTable("exact_tokens", {
  division: integer("division").primaryKey(),
  accessToken: text("access_token").notNull(),
  refreshToken: text("refresh_token").notNull(),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).notNull().defaultNow(),
});

// Webhook events log (for debugging and audit)
export const webhookEvents = pgTable("webhook_events", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  topic: text("topic").notNull(),
  division: integer("division").notNull(),
  keyGuid: uuid("key_guid"),
  payload: jsonb("payload").notNull(),
  receivedAt: timestamp("received_at", { withTimezone: true }).notNull().defaultNow(),
  processedAt: timestamp("processed_at", { withTimezone: true }),
});

// OGM mismatches detected
export const ogmMismatches = pgTable("ogm_mismatches", {
  id: bigserial("id", { mode: "number" }).primaryKey(),
  division: integer("division").notNull(),
  invoiceGuid: uuid("invoice_guid").notNull(),
  invoiceNumber: text("invoice_number"),
  debtorId: uuid("debtor_id"),
  debtorName: text("debtor_name"),
  txnLineId: uuid("txn_line_id").notNull(),
  amountFc: numeric("amount_fc", { precision: 18, scale: 2 }),
  currency: text("currency"),
  ogmExpected: text("ogm_expected"),
  ogmFound: text("ogm_found"),
  reason: text("reason"), // 'DIFFERENT_OGM' | 'MISSING_PAYMENT_OGM' | 'INVALID_OGM'
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  resolved: boolean("resolved").notNull().default(false),
});

// Insert schemas
export const insertExactTokenSchema = createInsertSchema(exactTokens).omit({
  updatedAt: true,
});

export const insertWebhookEventSchema = createInsertSchema(webhookEvents).omit({
  id: true,
  receivedAt: true,
});

export const insertOgmMismatchSchema = createInsertSchema(ogmMismatches).omit({
  id: true,
  createdAt: true,
});

// Types
export type ExactToken = typeof exactTokens.$inferSelect;
export type InsertExactToken = z.infer<typeof insertExactTokenSchema>;

export type WebhookEvent = typeof webhookEvents.$inferSelect;
export type InsertWebhookEvent = z.infer<typeof insertWebhookEventSchema>;

export type OgmMismatch = typeof ogmMismatches.$inferSelect;
export type InsertOgmMismatch = z.infer<typeof insertOgmMismatchSchema>;

// API Response types for Exact Online
export type ExactOnlineTokenResponse = {
  access_token: string;
  refresh_token: string;
  expires_in: number;
  token_type: string;
};

export type ExactOnlineMeResponse = {
  d: {
    results: Array<{
      CurrentDivision: number;
      UserName: string;
    }>;
  };
};

export type ExactOnlineWebhookPayload = {
  Content: {
    Topic: string;
    Action: string;
    Division: number;
    Key: string;
    ExactOnlineEndpoint: string;
  };
};

export type ExactOnlineTransactionLine = {
  ID: string;
  Description: string;
  AmountFC: number;
  Source: number;
  EntryID: string;
  InvoiceNumber?: string;
  Currency: string;
};

export type ExactOnlineSalesInvoice = {
  InvoiceID: string;
  InvoiceNumber: number;
  DebtorCode: string;
  DebtorName: string;
  AmountFC: number;
  Currency: string;
  PaymentReference: string;
  YourRef: string;
};
