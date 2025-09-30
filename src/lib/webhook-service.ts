// Webhook delivery service for external notifications
import { prisma } from './prisma';

export interface WebhookPayload {
  event: string;
  data: {
    item?: {
      id: string;
      title: string;
      status: string;
      assignedTo?: string;
      riskScore?: number;
    };
    user?: {
      id: string;
      name?: string;
      email?: string;
    };
    timestamp: string;
  };
}

export class WebhookService {
  private static instance: WebhookService;

  public static getInstance(): WebhookService {
    if (!WebhookService.instance) {
      WebhookService.instance = new WebhookService();
    }
    return WebhookService.instance;
  }

  /**
   * Trigger webhooks for a specific event
   */
  async triggerWebhooks(event: string, payload: WebhookPayload): Promise<void> {
    try {
      // Get all active webhooks that listen to this event
      const webhooks = await prisma.webhook.findMany({
        where: {
          active: true,
          events: {
            has: event
          }
        },
        include: {
          user: true
        }
      });

      if (webhooks.length === 0) {
        console.log(`No active webhooks found for event: ${event}`);
        return;
      }

      // Send webhook to each registered endpoint
      const deliveryPromises = webhooks.map(webhook => 
        this.deliverWebhook(webhook, payload)
      );

      await Promise.allSettled(deliveryPromises);
    } catch (error) {
      console.error('Error triggering webhooks:', error);
    }
  }

  /**
   * Deliver webhook to a specific endpoint
   */
  private async deliverWebhook(webhook: {
    id: string;
    url: string;
    secret?: string | null;
  }, payload: WebhookPayload): Promise<void> {
    const delivery = await prisma.webhookDelivery.create({
      data: {
        webhookId: webhook.id,
        event: payload.event,
        payload: JSON.parse(JSON.stringify(payload)),
        url: webhook.url
      }
    });

    try {
      const response = await fetch(webhook.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'User-Agent': 'ReviewBoard-Webhook/1.0',
          ...(webhook.secret && {
            'X-Webhook-Signature': await this.generateSignature(
              JSON.stringify(payload),
              webhook.secret
            )
          })
        },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30000) // 30 second timeout
      });

      if (response.ok) {
        await prisma.webhookDelivery.update({
          where: { id: delivery.id },
          data: {
            httpStatus: response.status,
            responseBody: (await response.text()).substring(0, 1000),
            deliveredAt: new Date()
          }
        });
        console.log(`Webhook delivered successfully to ${webhook.url}`);
      } else {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      
      await prisma.webhookDelivery.update({
        where: { id: delivery.id },
        data: {
          errorMessage,
          retryCount: { increment: 1 }
        }
      });

      console.error(`Webhook delivery failed to ${webhook.url}:`, errorMessage);

      // Schedule retry if under retry limit
      if (delivery.retryCount < 3) {
        await this.scheduleRetry(delivery.id, delivery.retryCount + 1);
      }
    }
  }

  /**
   * Generate HMAC signature for webhook security
   */
  private async generateSignature(payload: string, secret: string): Promise<string> {
    const encoder = new TextEncoder();
    const key = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['sign']
    );
    
    const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payload));
    const hashArray = Array.from(new Uint8Array(signature));
    const hashHex = hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
    
    return `sha256=${hashHex}`;
  }

  /**
   * Schedule webhook retry (in a real app, you'd use a job queue)
   */
  private async scheduleRetry(deliveryId: string, retryCount: number): Promise<void> {
    // Exponential backoff: 1min, 5min, 15min
    const delayMinutes = Math.pow(5, retryCount - 1);
    
    console.log(`Scheduling webhook retry ${retryCount} in ${delayMinutes} minutes for delivery ${deliveryId}`);
    
    // In a production app, you would use a proper job queue like Bull, Agenda, or cloud functions
    // For demo purposes, we'll just log the retry scheduling
    setTimeout(async () => {
      try {
        const delivery = await prisma.webhookDelivery.findUnique({
          where: { id: deliveryId },
          include: { webhook: true }
        });

        if (delivery && delivery.errorMessage && delivery.retryCount < 3) {
          console.log(`Retrying webhook delivery ${deliveryId} (attempt ${retryCount})`);
          // Re-trigger the webhook
          await this.deliverWebhook(delivery.webhook, delivery.payload as unknown as WebhookPayload);
        }
      } catch (error) {
        console.error(`Retry failed for delivery ${deliveryId}:`, error);
      }
    }, delayMinutes * 60 * 1000);
  }

  /**
   * Convenience methods for common events
   */
  async triggerItemStatusChange(
    itemId: string,
    oldStatus: string,
    newStatus: string,
    userId: string
  ): Promise<void> {
    // Get item details
    const item = await prisma.item.findUnique({
      where: { id: itemId },
      include: {
        user: true
      }
    });

    if (!item) {
      console.error(`Item not found: ${itemId}`);
      return;
    }

    const payload: WebhookPayload = {
      event: `item.${newStatus.toLowerCase()}`,
      data: {
        item: {
          id: item.id,
          title: item.title,
          status: item.status,
          riskScore: item.riskScore || undefined
        },
        user: {
          id: userId,
          name: item.user?.name || undefined,
          email: item.user?.email || undefined
        },
        timestamp: new Date().toISOString()
      }
    };

    await this.triggerWebhooks(`item.${newStatus.toLowerCase()}`, payload);
  }

  async triggerItemRejected(itemId: string, userId: string): Promise<void> {
    await this.triggerItemStatusChange(itemId, 'pending', 'rejected', userId);
  }

  async triggerItemApproved(itemId: string, userId: string): Promise<void> {
    await this.triggerItemStatusChange(itemId, 'pending', 'approved', userId);
  }

  async triggerItemRequiresChanges(itemId: string, userId: string): Promise<void> {
    await this.triggerItemStatusChange(itemId, 'pending', 'requires_changes', userId);
  }
}

// Export singleton instance
export const webhookService = WebhookService.getInstance();