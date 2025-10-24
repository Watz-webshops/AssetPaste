import type { Express } from "express";
import { createServer, type Server } from "http";
import { storage } from "./storage";
import { exactOnlineClient } from "./services/exact-online";
import { processWebhookEvent } from "./services/webhook-processor";
import { createHmac } from "crypto";
import type { ExactOnlineWebhookPayload } from "@shared/schema";

const WEBHOOK_SECRET = process.env.EXACT_WEBHOOK_SECRET;
const EXACT_DIVISION = process.env.EXACT_DIVISION ? parseInt(process.env.EXACT_DIVISION) : null;

/**
 * Verify webhook HMAC signature
 */
function verifyWebhookSignature(body: string, signature: string): boolean {
  if (!WEBHOOK_SECRET) {
    console.warn('EXACT_WEBHOOK_SECRET not configured, skipping HMAC validation');
    return true; // Allow in development
  }

  const hmac = createHmac('sha256', WEBHOOK_SECRET);
  hmac.update(body);
  const expectedSignature = hmac.digest('hex');

  return signature === expectedSignature;
}

export async function registerRoutes(app: Express): Promise<Server> {
  // Health check
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", timestamp: new Date().toISOString() });
  });

  // OAuth: Start authentication flow
  app.get("/api/auth/exact", (req, res) => {
    try {
      const authUrl = exactOnlineClient.getAuthUrl();
      res.redirect(authUrl);
    } catch (error) {
      console.error('Error starting OAuth:', error);
      res.status(500).json({ error: 'Failed to start authentication' });
    }
  });

  // OAuth: Handle callback
  app.get("/api/auth/exact/callback", async (req, res) => {
    const { code, error } = req.query;

    if (error) {
      console.error('OAuth error:', error);
      return res.redirect('/oauth/error');
    }

    if (!code || typeof code !== 'string') {
      return res.redirect('/oauth/error');
    }

    try {
      // Exchange code for tokens
      const tokens = await exactOnlineClient.exchangeCodeForTokens(code);
      
      // Get current division
      const division = await exactOnlineClient.getCurrentDivision(tokens.access_token);
      
      // Store tokens
      const expiresAt = new Date(Date.now() + tokens.expires_in * 1000);
      await storage.upsertExactToken({
        division,
        accessToken: tokens.access_token,
        refreshToken: tokens.refresh_token,
        expiresAt,
      });

      console.log(`OAuth successful for division ${division}`);
      res.redirect('/oauth/success');
    } catch (error) {
      console.error('OAuth callback error:', error);
      res.redirect('/oauth/error');
    }
  });

  // Webhook endpoint - receive Exact Online events
  app.post("/api/webhooks/exact", async (req, res) => {
    try {
      // Get raw body for HMAC validation (captured by express.json verify function)
      const signature = req.headers['x-exact-signature'] as string;
      const rawBody = (req as any).rawBody ? (req as any).rawBody.toString('utf8') : JSON.stringify(req.body);

      // Verify HMAC signature
      if (signature && !verifyWebhookSignature(rawBody, signature)) {
        console.warn('Invalid webhook signature');
        return res.status(401).json({ error: 'Invalid signature' });
      }

      const payload = req.body as ExactOnlineWebhookPayload;

      // Filter by division if configured
      if (EXACT_DIVISION && payload.Content.Division !== EXACT_DIVISION) {
        console.log(`Ignoring webhook for division ${payload.Content.Division}`);
        return res.status(200).json({ message: 'Ignored - different division' });
      }

      // Process webhook asynchronously (don't block response)
      processWebhookEvent(payload).catch(error => {
        console.error('Error processing webhook:', error);
      });

      // Respond immediately to Exact Online
      res.status(200).json({ message: 'Webhook received' });
    } catch (error) {
      console.error('Webhook endpoint error:', error);
      res.status(500).json({ error: 'Internal server error' });
    }
  });

  // Get all mismatches with optional filters
  app.get("/api/mismatches", async (req, res) => {
    try {
      const { search, status, dateFrom, dateTo } = req.query;
      
      const mismatches = await storage.getAllMismatches({
        search: search as string,
        status: status as string,
        dateFrom: dateFrom as string,
        dateTo: dateTo as string,
      });

      res.json(mismatches);
    } catch (error) {
      console.error('Error fetching mismatches:', error);
      res.status(500).json({ error: 'Failed to fetch mismatches' });
    }
  });

  // Get single mismatch by ID
  app.get("/api/mismatches/:id", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid mismatch ID' });
      }

      const mismatch = await storage.getMismatch(id);
      if (!mismatch) {
        return res.status(404).json({ error: 'Mismatch not found' });
      }

      res.json(mismatch);
    } catch (error) {
      console.error('Error fetching mismatch:', error);
      res.status(500).json({ error: 'Failed to fetch mismatch' });
    }
  });

  // Mark mismatch as resolved
  app.patch("/api/mismatches/:id/resolve", async (req, res) => {
    try {
      const id = parseInt(req.params.id);
      if (isNaN(id)) {
        return res.status(400).json({ error: 'Invalid mismatch ID' });
      }

      const mismatch = await storage.resolveMismatch(id);
      if (!mismatch) {
        return res.status(404).json({ error: 'Mismatch not found' });
      }

      res.json(mismatch);
    } catch (error) {
      console.error('Error resolving mismatch:', error);
      res.status(500).json({ error: 'Failed to resolve mismatch' });
    }
  });

  // Admin: Subscribe to webhooks
  app.post("/api/admin/webhook/subscribe", async (req, res) => {
    try {
      if (!EXACT_DIVISION) {
        return res.status(400).json({ error: 'EXACT_DIVISION not configured' });
      }

      // Get token for division
      const tokenData = await storage.getExactToken(EXACT_DIVISION);
      if (!tokenData) {
        return res.status(400).json({ error: 'Not authenticated with Exact Online' });
      }

      // Check if token is expired
      if (new Date(tokenData.expiresAt) <= new Date()) {
        return res.status(401).json({ error: 'Access token expired, please re-authenticate' });
      }

      exactOnlineClient.setAuth(tokenData.accessToken, EXACT_DIVISION);

      // Subscribe to webhooks
      const baseUrl = process.env.APP_BASE_URL || process.env.REPLIT_DEV_DOMAIN 
        ? `https://${process.env.REPLIT_DEV_DOMAIN}` 
        : 'http://localhost:5000';
      const callbackUrl = `${baseUrl}/api/webhooks/exact`;

      const subscription = await exactOnlineClient.subscribeWebhook(callbackUrl);
      
      res.json({
        success: true,
        subscription,
        callbackUrl,
      });
    } catch (error) {
      console.error('Error subscribing to webhooks:', error);
      res.status(500).json({ error: 'Failed to subscribe to webhooks' });
    }
  });

  // Admin: Get webhook status
  app.get("/api/admin/webhook/status", async (req, res) => {
    try {
      const latestEvent = await storage.getLatestWebhookEvent();
      
      let subscriptions = null;
      if (EXACT_DIVISION) {
        const tokenData = await storage.getExactToken(EXACT_DIVISION);
        if (tokenData && new Date(tokenData.expiresAt) > new Date()) {
          try {
            exactOnlineClient.setAuth(tokenData.accessToken, EXACT_DIVISION);
            subscriptions = await exactOnlineClient.getWebhookSubscriptions();
          } catch (error) {
            console.error('Error fetching webhook subscriptions:', error);
          }
        }
      }

      res.json({
        connected: !!latestEvent,
        lastEvent: latestEvent?.receivedAt,
        subscriptionId: subscriptions?.d?.results?.[0]?.ID,
        division: EXACT_DIVISION,
      });
    } catch (error) {
      console.error('Error fetching webhook status:', error);
      res.status(500).json({ error: 'Failed to fetch webhook status' });
    }
  });

  const httpServer = createServer(app);
  return httpServer;
}
