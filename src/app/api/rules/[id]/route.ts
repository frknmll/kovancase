import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Validation schema for Rule update
const updateRuleSchema = z.object({
  name: z.string().min(1, 'Name is required').optional(),
  description: z.string().optional(),
  condition: z.object({
    field: z.string().min(1, 'Field is required'),
    operator: z.enum(['gte', 'lte', 'eq', 'contains', 'in']),
    value: z.union([z.string(), z.number(), z.boolean(), z.array(z.string())])
  }).optional(),
  score: z.number().min(0).max(100).optional(),
  active: z.boolean().optional()
});

// GET /api/rules/[id] - Get single rule
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    
    const rule = await prisma.rule.findUnique({
      where: { id }
    });

    if (!rule) {
      return NextResponse.json({ error: 'Rule not found' }, { status: 404 });
    }

    return NextResponse.json({ rule });

  } catch (error) {
    console.error('Rule fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch rule' }, { status: 500 });
  }
}

// PUT /api/rules/[id] - Update rule
export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;
    const body = await request.json();
    const validatedData = updateRuleSchema.parse(body);

    // Check if rule exists
    const existingRule = await prisma.rule.findUnique({
      where: { id }
    });

    if (!existingRule) {
      return NextResponse.json({ error: 'Rule not found' }, { status: 404 });
    }

    // Update rule
    const updatedRule = await prisma.rule.update({
      where: { id },
      data: {
        ...(validatedData.name !== undefined && { name: validatedData.name }),
        ...(validatedData.description !== undefined && { description: validatedData.description }),
        ...(validatedData.condition !== undefined && { condition: validatedData.condition }),
        ...(validatedData.score !== undefined && { score: validatedData.score }),
        ...(validatedData.active !== undefined && { active: validatedData.active })
      }
    });

    return NextResponse.json({ 
      success: true, 
      rule: updatedRule,
      message: 'Rule updated successfully'
    });

  } catch (error) {
    console.error('Rule update error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: 'Validation failed', 
        details: error.issues 
      }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to update rule' }, { status: 500 });
  }
}

// DELETE /api/rules/[id] - Delete rule
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Check if rule exists
    const existingRule = await prisma.rule.findUnique({
      where: { id }
    });

    if (!existingRule) {
      return NextResponse.json({ error: 'Rule not found' }, { status: 404 });
    }

    // Delete rule
    await prisma.rule.delete({
      where: { id }
    });

    return NextResponse.json({ 
      success: true,
      message: 'Rule deleted successfully'
    });

  } catch (error) {
    console.error('Rule deletion error:', error);
    return NextResponse.json({ error: 'Failed to delete rule' }, { status: 500 });
  }
}