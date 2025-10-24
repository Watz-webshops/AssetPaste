import axios from 'axios';
import type { OgmMismatch } from '@shared/schema';

const SLACK_WEBHOOK_URL = process.env.NOTIFY_SLACK_WEBHOOK;

export interface SlackNotification {
  text: string;
  blocks?: any[];
}

/**
 * Send notification to Slack about OGM mismatch
 */
export async function notifyMismatch(mismatch: OgmMismatch, detailUrl?: string): Promise<void> {
  if (!SLACK_WEBHOOK_URL) {
    console.warn('NOTIFY_SLACK_WEBHOOK not configured, skipping Slack notification');
    return;
  }

  const amount = mismatch.amountFc 
    ? `${mismatch.currency || 'EUR'} ${Number(mismatch.amountFc).toFixed(2)}`
    : 'N/A';

  const message: SlackNotification = {
    text: `🚨 OGM Mismatch Detected - Invoice ${mismatch.invoiceNumber}`,
    blocks: [
      {
        type: 'header',
        text: {
          type: 'plain_text',
          text: '🚨 OGM Payment Reference Mismatch',
        },
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Invoice:*\n${mismatch.invoiceNumber || 'N/A'}`,
          },
          {
            type: 'mrkdwn',
            text: `*Debtor:*\n${mismatch.debtorName || 'N/A'}`,
          },
          {
            type: 'mrkdwn',
            text: `*Amount:*\n${amount}`,
          },
          {
            type: 'mrkdwn',
            text: `*Division:*\n${mismatch.division}`,
          },
        ],
      },
      {
        type: 'section',
        fields: [
          {
            type: 'mrkdwn',
            text: `*Expected OGM:*\n\`${mismatch.ogmExpected || 'N/A'}\``,
          },
          {
            type: 'mrkdwn',
            text: `*Found OGM:*\n\`${mismatch.ogmFound || 'N/A'}\``,
          },
        ],
      },
      {
        type: 'section',
        text: {
          type: 'mrkdwn',
          text: `*Reason:* ${mismatch.reason?.replace(/_/g, ' ') || 'Unknown'}`,
        },
      },
    ],
  };

  if (detailUrl) {
    message.blocks!.push({
      type: 'actions',
      elements: [
        {
          type: 'button',
          text: {
            type: 'plain_text',
            text: 'View Details',
          },
          url: detailUrl,
          style: 'primary',
        },
      ],
    });
  }

  try {
    await axios.post(SLACK_WEBHOOK_URL, message);
  } catch (error) {
    console.error('Failed to send Slack notification:', error);
    // Don't throw - notification failure shouldn't break the flow
  }
}

/**
 * Send general notification to Slack
 */
export async function sendSlackMessage(text: string, blocks?: any[]): Promise<void> {
  if (!SLACK_WEBHOOK_URL) {
    console.warn('NOTIFY_SLACK_WEBHOOK not configured, skipping Slack notification');
    return;
  }

  const message: SlackNotification = { text, blocks };

  try {
    await axios.post(SLACK_WEBHOOK_URL, message);
  } catch (error) {
    console.error('Failed to send Slack notification:', error);
  }
}
