import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';

// Validation schema for Rule creation
const createRuleSchema = z.object({
  name: z.string().min(1, 'Name is required'),
  description: z.string().optional(),
  condition: z.object({
    field: z.string().min(1, 'Field is required'),
    operator: z.enum(['gte', 'lte', 'eq', 'contains', 'in']),
    value: z.union([z.string(), z.number(), z.boolean(), z.array(z.string())])
  }),
  score: z.number().min(0).max(100),
  active: z.boolean().default(true)
});

// GET /api/rules - List all rules
export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const rules = await prisma.rule.findMany({
      orderBy: { createdAt: 'desc' }
    });

    return NextResponse.json({ rules });

  } catch (error) {
    console.error('Rules fetch error:', error);
    return NextResponse.json({ error: 'Failed to fetch rules' }, { status: 500 });
  }
}

// POST /api/rules - Create new rule
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = await request.json();
    const validatedData = createRuleSchema.parse(body);

    const rule = await prisma.rule.create({
      data: {
        name: validatedData.name,
        description: validatedData.description,
        condition: validatedData.condition,
        score: validatedData.score,
        active: validatedData.active
      }
    });

    return NextResponse.json({ 
      success: true, 
      rule,
      message: 'Rule created successfully'
    }, { status: 201 });

  } catch (error) {
    console.error('Rule creation error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ 
        error: 'Validation failed', 
        details: error.issues 
      }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to create rule' }, { status: 500 });
  }
}