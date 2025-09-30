import { NextRequest, NextResponse } from "next/server"
import { auth } from "@/auth"
import { prisma } from "@/lib/prisma"
import { z } from "zod"
import { webhookService } from '@/lib/webhook-service';

// Validation schema for status update
const updateItemSchema = z.object({
  status: z.enum(["NEW", "IN_REVIEW", "APPROVED", "REJECTED"]).optional(),
  title: z.string().min(1).max(200).optional(),
  description: z.string().min(1).max(1000).optional(),
  amount: z.number().positive().optional(),
  priority: z.enum(["LOW", "MEDIUM", "HIGH"]).optional(),
  tags: z.array(z.string()).optional(),
})

// GET /api/items/[id] - Get single item with details
export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const idSchema = z.string().min(1)
    const validatedId = idSchema.parse(id)

    const item = await prisma.item.findUnique({
      where: { 
        id: validatedId,
        userId: session.user.id // User can only see their own items
      },
      include: {
        user: {
          select: {
            id: true,
            name: true,
            email: true,
          },
        },
        audits: {
          orderBy: {
            createdAt: "desc",
          },
          include: {
            user: {
              select: {
                name: true,
                email: true,
              },
            },
          },
        },
      },
    })

    if (!item) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 })
    }

    return NextResponse.json(item)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid item ID", details: error.issues },
        { status: 400 }
      )
    }

    console.error("Error fetching item:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

// PATCH /api/items/[id] - Update item (including status changes)
export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const idSchema = z.string().min(1)
    const validatedId = idSchema.parse(id)

    const body = await request.json()
    const validatedData = updateItemSchema.parse(body)

    // Check if item exists and belongs to user
    const existingItem = await prisma.item.findUnique({
      where: { 
        id: validatedId,
        userId: session.user.id
      }
    })

    if (!existingItem) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 })
    }

    // Store old values for audit log
    const oldValues = {
      status: existingItem.status,
      title: existingItem.title,
      description: existingItem.description,
      amount: existingItem.amount,
      priority: existingItem.priority,
      tags: existingItem.tags,
    }

    // Update item
    const updatedItem = await prisma.item.update({
      where: { id: validatedId },
      data: validatedData,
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

    // Webhook tetikleme: status değiştiyse
    if (validatedData.status && validatedData.status !== oldValues.status) {
      await webhookService.triggerItemStatusChange(
        validatedId,
        oldValues.status,
        validatedData.status,
        session.user.id
      );
    }

    // Create audit log for the update
    const changes = Object.keys(validatedData).filter(
      key => validatedData[key as keyof typeof validatedData] !== oldValues[key as keyof typeof oldValues]
    )

    if (changes.length > 0) {
      const action = validatedData.status ? `status_changed_to_${validatedData.status.toLowerCase()}` : "updated"
      const details = changes.map(key => {
        const oldVal = oldValues[key as keyof typeof oldValues]
        const newVal = validatedData[key as keyof typeof validatedData]
        return `${key}: ${JSON.stringify(oldVal)} → ${JSON.stringify(newVal)}`
      }).join(", ")

      await prisma.auditLog.create({
        data: {
          action,
          details,
          oldValue: oldValues,
          newValue: validatedData,
          userId: session.user.id,
          itemId: validatedId,
        },
      })
    }

    return NextResponse.json(updatedItem)
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Validation error", details: error.issues },
        { status: 400 }
      )
    }

    console.error("Error updating item:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}

// DELETE /api/items/[id] - Delete item (soft delete)
export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await auth()
    
    if (!session?.user?.id) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 })
    }

    const { id } = await params
    const idSchema = z.string().min(1)
    const validatedId = idSchema.parse(id)

    // Check if item exists and belongs to user
    const existingItem = await prisma.item.findUnique({
      where: { 
        id: validatedId,
        userId: session.user.id
      }
    })

    if (!existingItem) {
      return NextResponse.json({ error: "Item not found" }, { status: 404 })
    }

    // Create audit log for deletion BEFORE deleting the item
    await prisma.auditLog.create({
      data: {
        action: "deleted",
        details: `Item "${existingItem.title}" was deleted`,
        oldValue: {
          title: existingItem.title,
          description: existingItem.description,
          amount: existingItem.amount,
          status: existingItem.status,
        },
        newValue: { deleted: true },
        userId: session.user.id,
        itemId: validatedId,
      },
    })

    // Delete item (hard delete - you might want soft delete in production)
    await prisma.item.delete({
      where: { id: validatedId }
    })

    return NextResponse.json({ success: true, message: "Item deleted successfully" })
  } catch (error) {
    if (error instanceof z.ZodError) {
      return NextResponse.json(
        { error: "Invalid item ID", details: error.issues },
        { status: 400 }
      )
    }

    console.error("Error deleting item:", error)
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    )
  }
}