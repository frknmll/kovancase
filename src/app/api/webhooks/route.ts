// API endpoint for webhook management
import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import { rateLimit } from '@/lib/rate-limit';

const webhookSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  url: z.string().url('Valid URL is required'),
  events: z.array(z.string()).min(1, 'At least one event is required'),
  secret: z.string().optional()
});

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const webhooks = await prisma.webhook.findMany({
      where: {
        userId: session.user.id
      },
      include: {
        deliveries: {
          orderBy: { createdAt: 'desc' },
          take: 5 // Last 5 deliveries
        }
      },
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json(webhooks);
  } catch (error) {
    console.error('Error fetching webhooks:', error);
    return NextResponse.json(
      { error: 'Failed to fetch webhooks' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  const limitRes = rateLimit(request);
  if (limitRes) return limitRes;

  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validation = webhookSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid webhook data', details: validation.error.issues },
        { status: 400 }
      );
    }

    const { name, url, events, secret } = validation.data;

    // Create webhook
    const webhook = await prisma.webhook.create({
      data: {
        name,
        url,
        events,
        secret,
        userId: session.user.id
      }
    });

    return NextResponse.json(webhook, { status: 201 });
  } catch (error) {
    console.error('Error creating webhook:', error);
    return NextResponse.json(
      { error: 'Failed to create webhook' },
      { status: 500 }
    );
  }
}

export async function PUT(request: NextRequest) {
  const limitRes = rateLimit(request);
  if (limitRes) return limitRes;

  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const { id, ...updateData } = body;
    const validation = webhookSchema.safeParse(updateData);
    if (!validation.success) {
      return NextResponse.json(
        { error: 'Invalid webhook data', details: validation.error.issues },
        { status: 400 }
      );
    }
    const webhook = await prisma.webhook.update({
      where: { id, userId: session.user.id },
      data: validation.data
    });
    return NextResponse.json(webhook);
  } catch {
    return NextResponse.json({ error: 'Failed to update webhook' }, { status: 500 });
  }
}

export async function DELETE(request: NextRequest) {
  const limitRes = rateLimit(request);
  if (limitRes) return limitRes;

  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }
    const body = await request.json();
    const { id } = body;
    await prisma.webhook.delete({
      where: { id, userId: session.user.id }
    });
    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Failed to delete webhook' }, { status: 500 });
  }
}