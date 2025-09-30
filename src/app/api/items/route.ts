import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"

// Validation schema
const itemSchema = z.object({
  title: z.string().min(1, "Title is required").max(200),
  description: z.string().min(1, "Description is required").max(1000),
  amount: z.number().positive("Amount must be positive"),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).default("MEDIUM"),
  tags: z.array(z.string()).optional().default([]),
})

// GET /api/items - List items with authentication and filtering
export async function GET(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get("status")
    const tag = searchParams.get("tag")
    const minRiskScore = searchParams.get("minRiskScore")
    const maxRiskScore = searchParams.get("maxRiskScore")
    const priority = searchParams.get("priority")
    const search = searchParams.get("search")

    // Build dynamic where clause
    const where = {
      userId: session.user.id,
    }

    // Status filter
    if (status && ["NEW", "IN_REVIEW", "APPROVED", "REJECTED"].includes(status)) {
      Object.assign(where, { status })
    }

    // Priority filter
    if (priority && ["LOW", "MEDIUM", "HIGH"].includes(priority)) {
      Object.assign(where, { priority })
    }

    // Tag filter
    if (tag) {
      Object.assign(where, { tags: { has: tag } })
    }

    // Risk score range filter
    if (minRiskScore || maxRiskScore) {
      const riskScore: Record<string, number> = {}
      if (minRiskScore) {
        riskScore.gte = parseFloat(minRiskScore)
      }
      if (maxRiskScore) {
        riskScore.lte = parseFloat(maxRiskScore)
      }
      Object.assign(where, { riskScore })
    }

    // Search in title and description
    if (search) {
      Object.assign(where, {
        OR: [
          { title: { contains: search, mode: "insensitive" } },
          { description: { contains: search, mode: "insensitive" } }
        ]
      })
    }

    const items = await prisma.item.findMany({
      where,
      orderBy: {
        createdAt: "desc",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    return NextResponse.json(items)
  } catch (error) {
    console.error("Error fetching items:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

// POST /api/items - Create new item with authentication
export async function POST(request: NextRequest) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const body = await request.json()
    const validatedData = itemSchema.parse(body)

    const item = await prisma.item.create({
      data: {
        ...validatedData,
        userId: session.user.id,
        status: "NEW",
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
      },
    })

    // Create audit log for item creation
    await prisma.auditLog.create({
      data: {
        action: "created",
        newValue: {
          title: item.title,
          description: item.description,
          amount: item.amount,
          priority: item.priority,
          tags: item.tags,
          status: item.status,
        },
        userId: session.user.id,
        itemId: item.id,
      },
    })

    return NextResponse.json(item, { status: 201 })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.issues },
        { status: 400 }
      )
    }

    console.error("Error creating item:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}