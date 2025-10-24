import { storage } from '../storage';
import { exactOnlineClient } from './exact-online';
import { notifyMismatch } from './slack';
import { extractOGM, normalizeOGM, isValidOGM } from '../utils/ogm';
import type { ExactOnlineWebhookPayload, InsertOgmMismatch } from '@shared/schema';

// Transaction source codes for matching/reconciliation
// These indicate a payment has been matched to an invoice
const MATCHING_SOURCE_CODES = [15, 16]; // 15 = Matching, 16 = Reconciliation

/**
 * Process webhook event and detect OGM mismatches
 */
export async function processWebhookEvent(payload: ExactOnlineWebhookPayload): Promise<void> {
  const { Content } = payload;
  const { Division, ExactOnlineEndpoint, Topic } = Content;

  console.log(`Processing webhook: ${Topic} for division ${Division}`);

  // Store webhook event
  const webhookEvent = await storage.createWebhookEvent({
    topic: Topic,
    division: Division,
    keyGuid: Content.Key ? Content.Key : undefined,
    payload: payload as any,
  });

  try {
    // Get access token for this division
    const tokenData = await storage.getExactToken(Division);
    if (!tokenData) {
      console.error(`No access token found for division ${Division}`);
      return;
    }

    // Check if token is expired and refresh if needed
    const now = new Date();
    let currentAccessToken = tokenData.accessToken;
    
    if (new Date(tokenData.expiresAt) <= now) {
      console.log('Access token expired, refreshing...');
      const newTokens = await exactOnlineClient.refreshAccessToken(tokenData.refreshToken);
      const expiresAt = new Date(now.getTime() + newTokens.expires_in * 1000);
      
      await storage.upsertExactToken({
        division: Division,
        accessToken: newTokens.access_token,
        refreshToken: newTokens.refresh_token,
        expiresAt,
      });
      
      currentAccessToken = newTokens.access_token;
      exactOnlineClient.setAuth(newTokens.access_token, Division);
    } else {
      exactOnlineClient.setAuth(tokenData.accessToken, Division);
    }

    // Fetch the transaction line from the endpoint using the current (potentially refreshed) token
    const transactionLineData = await fetchDataFromEndpoint(ExactOnlineEndpoint, currentAccessToken);
    
    if (!transactionLineData) {
      console.log('No transaction data returned');
      await storage.markWebhookEventProcessed(webhookEvent.id);
      return;
    }

    // Check if this is a matching/reconciliation transaction
    const source = transactionLineData.Source || transactionLineData.d?.Source;
    if (!MATCHING_SOURCE_CODES.includes(source)) {
      console.log(`Transaction source ${source} is not a matching transaction, skipping`);
      await storage.markWebhookEventProcessed(webhookEvent.id);
      return;
    }

    // Extract payment OGM from transaction description
    const description = transactionLineData.Description || transactionLineData.d?.Description || '';
    const ogmFound = extractOGM(description);

    // Get invoice details
    const invoiceId = transactionLineData.InvoiceID || transactionLineData.d?.InvoiceID;
    if (!invoiceId) {
      console.log('No invoice ID found in transaction');
      await storage.markWebhookEventProcessed(webhookEvent.id);
      return;
    }

    // Fetch invoice to get expected OGM
    const invoice = await exactOnlineClient.getSalesInvoice(invoiceId);
    const invoiceData = invoice.d || invoice;
    
    const ogmExpected = invoiceData.PaymentReference || invoiceData.YourRef || '';

    // Validate and compare OGMs
    await detectMismatch({
      division: Division,
      invoiceGuid: invoiceId,
      invoiceNumber: invoiceData.InvoiceNumber?.toString(),
      debtorId: invoiceData.DebtorCode,
      debtorName: invoiceData.DebtorName,
      txnLineId: transactionLineData.ID || transactionLineData.d?.ID,
      amountFc: transactionLineData.AmountFC || transactionLineData.d?.AmountFC,
      currency: transactionLineData.Currency || transactionLineData.d?.Currency || 'EUR',
      ogmExpected,
      ogmFound,
    });

    await storage.markWebhookEventProcessed(webhookEvent.id);
  } catch (error) {
    console.error('Error processing webhook event:', error);
    throw error;
  }
}

/**
 * Fetch data from Exact Online endpoint
 */
async function fetchDataFromEndpoint(endpoint: string, accessToken: string): Promise<any> {
  try {
    const response = await fetch(endpoint, {
      headers: {
        'Authorization': `Bearer ${accessToken}`,
        'Accept': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error('Error fetching from endpoint:', error);
    throw error;
  }
}

/**
 * Detect OGM mismatch and create record if needed
 */
async function detectMismatch(data: {
  division: number;
  invoiceGuid: string;
  invoiceNumber?: string;
  debtorId?: string;
  debtorName?: string;
  txnLineId: string;
  amountFc?: number;
  currency?: string;
  ogmExpected: string;
  ogmFound: string | null;
}): Promise<void> {
  let reason: string | null = null;
  let hasMismatch = false;

  // Check if OGM was found in payment
  if (!data.ogmFound) {
    reason = 'MISSING_PAYMENT_OGM';
    hasMismatch = true;
  } else if (!isValidOGM(data.ogmFound)) {
    reason = 'INVALID_OGM';
    hasMismatch = true;
  } else {
    // Compare normalized OGMs
    const normalizedExpected = normalizeOGM(data.ogmExpected);
    const normalizedFound = normalizeOGM(data.ogmFound);

    if (normalizedExpected !== normalizedFound) {
      reason = 'DIFFERENT_OGM';
      hasMismatch = true;
    }
  }

  if (hasMismatch && reason) {
    console.log(`OGM Mismatch detected: ${reason}`);
    
    const mismatchData: InsertOgmMismatch = {
      division: data.division,
      invoiceGuid: data.invoiceGuid,
      invoiceNumber: data.invoiceNumber,
      debtorId: data.debtorId,
      debtorName: data.debtorName,
      txnLineId: data.txnLineId,
      amountFc: data.amountFc?.toString(),
      currency: data.currency,
      ogmExpected: data.ogmExpected,
      ogmFound: data.ogmFound,
      reason,
      resolved: false,
    };

    const mismatch = await storage.createMismatch(mismatchData);
    
    // Send Slack notification
    const baseUrl = process.env.APP_BASE_URL || process.env.REPLIT_DEV_DOMAIN 
      ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
      : 'http://localhost:5000';
    const detailUrl = `${baseUrl}/mismatch/${mismatch.id}`;
    
    await notifyMismatch(mismatch, detailUrl);
  } else {
    console.log('OGMs match, no mismatch detected');
  }
}
