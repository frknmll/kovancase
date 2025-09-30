import { NextRequest, NextResponse } from 'next/server';
import { auth } from '@/auth';
import { prisma } from '@/lib/prisma';
import { z } from 'zod';
import type { JsonValue } from '@prisma/client/runtime/library';

// Risk calculation engine interface
interface RuleCondition {
  field: string;
  operator: 'gte' | 'lte' | 'eq' | 'contains' | 'in';
  value: string | number | boolean | string[];
}

interface Rule {
  id: string;
  name: string;
  description: string | null;
  condition: RuleCondition;
  score: number;
  active: boolean;
}

interface ItemData {
  id: string;
  title: string;
  description: string;
  amount: number;
  tags: string[];
  priority: string;
  status: string;
  riskScore: number | null;
  [key: string]: unknown;
}

// Parse JSON condition safely
function parseCondition(condition: JsonValue): RuleCondition {
  if (typeof condition === 'object' && condition !== null && !Array.isArray(condition)) {
    const cond = condition as Record<string, unknown>;
    return {
      field: String(cond.field || ''),
      operator: String(cond.operator || 'eq') as RuleCondition['operator'],
      value: cond.value as string | number | boolean | string[]
    };
  }
  // Default fallback
  return { field: '', operator: 'eq', value: '' };
}

// Calculate risk score for an item
function calculateRiskScore(item: ItemData, rules: Rule[]): { score: number; appliedRules: string[] } {
  let totalScore = 0;
  const appliedRules: string[] = [];

  for (const rule of rules) {
    if (!rule.active) continue;

    const { field, operator, value } = rule.condition;
    const itemValue = item[field];

    let ruleApplies = false;

    switch (operator) {
      case 'gte':
        ruleApplies = Number(itemValue || 0) >= Number(value);
        break;
      case 'lte':
        ruleApplies = Number(itemValue || 0) <= Number(value);
        break;
      case 'eq':
        ruleApplies = itemValue === value;
        break;
      case 'contains':
        ruleApplies = String(itemValue || '').toLowerCase().includes(String(value).toLowerCase());
        break;
      case 'in':
        ruleApplies = Array.isArray(value) && value.includes(String(itemValue));
        break;
    }

    if (ruleApplies) {
      totalScore += rule.score;
      appliedRules.push(rule.name);
    }
  }

  return { score: Math.max(0, Math.min(100, totalScore)), appliedRules };
}

// GET /api/score/[id] - Calculate risk score for specific item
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

    // Validate item ID - accept CUID format
    const idSchema = z.string().min(1);
    const validatedId = idSchema.parse(id);

    // Get item
    const item = await prisma.item.findUnique({
      where: { id: validatedId },
      include: {
        user: {
          select: { name: true, email: true }
        }
      }
    });

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    // Get active rules
    const dbRules = await prisma.rule.findMany({
      where: { active: true }
    });

    // Convert database rules to Rule interface
    const rules: Rule[] = dbRules.map(rule => ({
      id: rule.id,
      name: rule.name,
      description: rule.description,
      condition: parseCondition(rule.condition),
      score: rule.score,
      active: rule.active
    }));

    // Prepare item data for calculation
    const itemData: ItemData = {
      id: item.id,
      title: item.title,
      description: item.description,
      amount: item.amount,
      tags: item.tags,
      priority: item.priority,
      status: item.status,
      riskScore: item.riskScore
    };

    // Calculate risk score
    const riskResult = calculateRiskScore(itemData, rules);

    // Update item with calculated score
    await prisma.item.update({
      where: { id: validatedId },
      data: { riskScore: riskResult.score }
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        itemId: validatedId,
        userId: session.user.id,
        action: 'RISK_CALCULATED',
        details: `Risk score calculated: ${riskResult.score}. Applied rules: ${riskResult.appliedRules.join(', ')}`,
        newValue: { riskScore: riskResult.score }
      }
    });

    return NextResponse.json({
      item: {
        id: item.id,
        title: item.title,
        description: item.description,
        status: item.status,
        amount: item.amount,
        tags: item.tags,
        priority: item.priority,
        riskScore: riskResult.score
      },
      riskCalculation: {
        score: riskResult.score,
        appliedRules: riskResult.appliedRules,
        totalRules: rules.length
      }
    });

  } catch (error) {
    console.error('Risk score calculation error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to calculate risk score' }, { status: 500 });
  }
}

// POST /api/score/[id] - Recalculate risk score for item
export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { id } = await params;

    // Validate item ID - accept CUID format
    const idSchema = z.string().min(1);
    const validatedId = idSchema.parse(id);

    // Get item
    const item = await prisma.item.findUnique({
      where: { id: validatedId }
    });

    if (!item) {
      return NextResponse.json({ error: 'Item not found' }, { status: 404 });
    }

    // Get active rules
    const dbRules = await prisma.rule.findMany({
      where: { active: true }
    });

    // Convert database rules to Rule interface
    const rules: Rule[] = dbRules.map(rule => ({
      id: rule.id,
      name: rule.name,
      description: rule.description,
      condition: parseCondition(rule.condition),
      score: rule.score,
      active: rule.active
    }));

    // Prepare item data for calculation
    const itemData: ItemData = {
      id: item.id,
      title: item.title,
      description: item.description,
      amount: item.amount,
      tags: item.tags,
      priority: item.priority,
      status: item.status,
      riskScore: item.riskScore
    };

    // Calculate risk score
    const riskResult = calculateRiskScore(itemData, rules);

    // Update item with calculated score
    const updatedItem = await prisma.item.update({
      where: { id: validatedId },
      data: { riskScore: riskResult.score }
    });

    // Create audit log
    await prisma.auditLog.create({
      data: {
        itemId: validatedId,
        userId: session.user.id,
        action: 'RISK_RECALCULATED',
        details: `Risk score recalculated: ${riskResult.score}. Applied rules: ${riskResult.appliedRules.join(', ')}`,
        newValue: { riskScore: riskResult.score }
      }
    });

    return NextResponse.json({
      success: true,
      item: {
        id: updatedItem.id,
        title: updatedItem.title,
        riskScore: updatedItem.riskScore
      },
      riskCalculation: {
        score: riskResult.score,
        appliedRules: riskResult.appliedRules,
        totalRules: rules.length
      }
    });

  } catch (error) {
    console.error('Risk score recalculation error:', error);
    if (error instanceof z.ZodError) {
      return NextResponse.json({ error: 'Invalid item ID' }, { status: 400 });
    }
    return NextResponse.json({ error: 'Failed to recalculate risk score' }, { status: 500 });
  }
}