import axios, { AxiosInstance } from 'axios';
import type { ExactOnlineTokenResponse, ExactOnlineMeResponse } from '@shared/schema';

const BASE_URL = process.env.EXACT_BASE_URL || 'https://start.exactonline.be';
const CLIENT_ID = process.env.EXACT_CLIENT_ID;
const CLIENT_SECRET = process.env.EXACT_CLIENT_SECRET;
const REDIRECT_URI = process.env.EXACT_REDIRECT_URI;

export class ExactOnlineClient {
  private client: AxiosInstance;
  private accessToken: string | null = null;
  private division: number | null = null;

  constructor() {
    this.client = axios.create({
      baseURL: BASE_URL,
      headers: {
        'Accept': 'application/json',
        'Content-Type': 'application/json',
      },
    });
  }

  /**
   * Set access token and division for API calls
   */
  setAuth(accessToken: string, division: number) {
    this.accessToken = accessToken;
    this.division = division;
  }

  /**
   * Get OAuth authorization URL
   */
  getAuthUrl(): string {
    if (!CLIENT_ID || !REDIRECT_URI) {
      throw new Error('EXACT_CLIENT_ID and EXACT_REDIRECT_URI must be set');
    }

    const params = new URLSearchParams({
      client_id: CLIENT_ID,
      redirect_uri: REDIRECT_URI,
      response_type: 'code',
      force_login: '0',
    });

    return `${BASE_URL}/api/oauth2/auth?${params.toString()}`;
  }

  /**
   * Exchange authorization code for tokens
   */
  async exchangeCodeForTokens(code: string): Promise<ExactOnlineTokenResponse> {
    if (!CLIENT_ID || !CLIENT_SECRET || !REDIRECT_URI) {
      throw new Error('OAuth credentials not configured');
    }

    const params = new URLSearchParams({
      grant_type: 'authorization_code',
      code,
      redirect_uri: REDIRECT_URI,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    });

    const response = await axios.post(
      `${BASE_URL}/api/oauth2/token`,
      params.toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    return response.data;
  }

  /**
   * Refresh access token using refresh token
   */
  async refreshAccessToken(refreshToken: string): Promise<ExactOnlineTokenResponse> {
    if (!CLIENT_ID || !CLIENT_SECRET) {
      throw new Error('OAuth credentials not configured');
    }

    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: CLIENT_ID,
      client_secret: CLIENT_SECRET,
    });

    const response = await axios.post(
      `${BASE_URL}/api/oauth2/token`,
      params.toString(),
      {
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded',
        },
      }
    );

    return response.data;
  }

  /**
   * Get current user and division info
   */
  async getCurrentDivision(accessToken: string): Promise<number> {
    const response = await this.client.get<ExactOnlineMeResponse>(
      '/api/v1/current/Me',
      {
        headers: {
          Authorization: `Bearer ${accessToken}`,
        },
      }
    );

    const results = response.data.d.results;
    if (!results || results.length === 0) {
      throw new Error('No user information returned');
    }

    return results[0].CurrentDivision;
  }

  /**
   * Make authenticated API request
   */
  private async makeRequest<T>(endpoint: string): Promise<T> {
    if (!this.accessToken || !this.division) {
      throw new Error('Client not authenticated. Call setAuth() first.');
    }

    const response = await this.client.get<T>(endpoint, {
      headers: {
        Authorization: `Bearer ${this.accessToken}`,
      },
    });

    return response.data;
  }

  /**
   * Get transaction line details
   */
  async getTransactionLine(transactionLineId: string): Promise<any> {
    const endpoint = `/api/v1/${this.division}/financial/TransactionLines(guid'${transactionLineId}')`;
    return this.makeRequest(endpoint);
  }

  /**
   * Get sales invoice details
   */
  async getSalesInvoice(invoiceId: string): Promise<any> {
    const endpoint = `/api/v1/${this.division}/salesinvoice/SalesInvoices(guid'${invoiceId}')`;
    return this.makeRequest(endpoint);
  }

  /**
   * Subscribe to webhooks
   */
  async subscribeWebhook(callbackUrl: string, topic: string = 'FinancialTransactionLines'): Promise<any> {
    if (!this.accessToken || !this.division) {
      throw new Error('Client not authenticated');
    }

    const payload = {
      Topic: topic,
      CallbackURL: callbackUrl,
    };

    const response = await this.client.post(
      `/api/v1/${this.division}/webhooks/Subscriptions`,
      payload,
      {
        headers: {
          Authorization: `Bearer ${this.accessToken}`,
          'Content-Type': 'application/json',
        },
      }
    );

    return response.data;
  }

  /**
   * Get webhook subscriptions
   */
  async getWebhookSubscriptions(): Promise<any> {
    if (!this.accessToken || !this.division) {
      throw new Error('Client not authenticated');
    }

    const endpoint = `/api/v1/${this.division}/webhooks/Subscriptions`;
    return this.makeRequest(endpoint);
  }
}

export const exactOnlineClient = new ExactOnlineClient();
