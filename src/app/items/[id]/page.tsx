"use client"

import { useSession } from "next-auth/react"
import { redirect, useRouter } from "next/navigation"
import { useEffect, useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { ArrowLeft, Trash2, AlertTriangle, Clock, CheckCircle, XCircle } from "lucide-react"

interface Item {
  id: string
  title: string
  description: string
  amount: number
  status: string
  tags: string[]
  priority: string
  riskScore: number | null
  createdAt: string
  updatedAt: string
  user: {
    id: string
    name: string
    email: string
  }
  audits: Array<{
    id: string
    action: string
    details: string | null
    createdAt: string
    user: {
      name: string | null
      email: string
    }
  }>
}

interface ItemDetailPageProps {
  params: Promise<{ id: string }>
}

export default function ItemDetailPage({ params }: ItemDetailPageProps) {
  const { status } = useSession()
  const router = useRouter()
  const [item, setItem] = useState<Item | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updating, setUpdating] = useState(false)

  // Unwrap params
  const [itemId, setItemId] = useState<string | null>(null)
  
  useEffect(() => {
    params.then(p => setItemId(p.id))
  }, [params])

  // Fetch item details
  useEffect(() => {
    async function fetchItem() {
      if (!itemId) return
      
      try {
        setLoading(true)
        setError(null)
        
        const response = await fetch(`/api/items/${itemId}`, {
          credentials: 'include'
        })
        
        if (response.ok) {
          const data = await response.json()
          setItem(data)
        } else if (response.status === 404) {
          setError('Item not found')
        } else {
          setError('Failed to load item')
        }
      } catch (error) {
        console.error('Error fetching item:', error)
        setError('Failed to load item')
      } finally {
        setLoading(false)
      }
    }

    if (status === "authenticated" && itemId) {
      fetchItem()
    }
  }, [status, itemId])

  // Update item status
  const updateStatus = async (newStatus: string) => {
    if (!item || !itemId) return
    
    setUpdating(true)
    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: newStatus })
      })
      
      if (response.ok) {
        const updatedItem = await response.json()
        setItem(updatedItem)
        // Refresh to get updated audit logs
        window.location.reload()
      } else {
        setError('Failed to update status')
      }
    } catch (error) {
      console.error('Error updating status:', error)
      setError('Failed to update status')
    } finally {
      setUpdating(false)
    }
  }

  // Calculate risk score
  const calculateRiskScore = async () => {
    if (!item || !itemId) return
    
    try {
      const response = await fetch(`/api/score/${itemId}`, {
        method: 'POST',
        credentials: 'include'
      })
      
      if (response.ok) {
        const result = await response.json()
        setItem(prev => prev ? { ...prev, riskScore: result.item.riskScore } : null)
      }
    } catch (error) {
      console.error('Error calculating risk score:', error)
    }
  }

  // Delete item
  const deleteItem = async () => {
    if (!item || !itemId || !confirm('Are you sure you want to delete this item?')) return
    
    try {
      const response = await fetch(`/api/items/${itemId}`, {
        method: 'DELETE',
        credentials: 'include'
      })
      
      if (response.ok) {
        const result = await response.json()
        if (result.success) {
          router.push('/dashboard')
        } else {
          setError('Failed to delete item')
        }
      } else {
        const errorData = await response.json().catch(() => ({ error: 'Unknown error' }))
        setError(errorData.error || 'Failed to delete item')
      }
    } catch (error) {
      console.error('Error deleting item:', error)
      setError('Failed to delete item')
    }
  }

  if (status === "loading" || loading) {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  if (status === "unauthenticated") {
    redirect("/auth/signin")
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4">
          <div className="text-center">
            <XCircle className="mx-auto h-12 w-12 text-red-500 mb-4" />
            <h1 className="text-2xl font-bold text-gray-900 mb-2">Error</h1>
            <p className="text-gray-600 mb-4">{error}</p>
            <Button onClick={() => router.push('/dashboard')}>
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    )
  }

  if (!item) {
    return (
      <div className="min-h-screen bg-gray-50 py-8">
        <div className="mx-auto max-w-4xl px-4">
          <div className="text-center">
            <h1 className="text-2xl font-bold text-gray-900">Item not found</h1>
            <Button onClick={() => router.push('/dashboard')} className="mt-4">
              <ArrowLeft className="mr-2 h-4 w-4" />
              Back to Dashboard
            </Button>
          </div>
        </div>
      </div>
    )
  }

  // Get status icon and color
  const getStatusInfo = (status: string) => {
    switch (status) {
      case 'NEW':
        return { icon: Clock, color: 'text-yellow-600', bgColor: 'bg-yellow-100' }
      case 'IN_REVIEW':
        return { icon: AlertTriangle, color: 'text-blue-600', bgColor: 'bg-blue-100' }
      case 'APPROVED':
        return { icon: CheckCircle, color: 'text-green-600', bgColor: 'bg-green-100' }
      case 'REJECTED':
        return { icon: XCircle, color: 'text-red-600', bgColor: 'bg-red-100' }
      default:
        return { icon: Clock, color: 'text-gray-600', bgColor: 'bg-gray-100' }
    }
  }

  const statusInfo = getStatusInfo(item.status)
  const StatusIcon = statusInfo.icon

  return (
    <div className="min-h-screen bg-gray-50 py-8">
      <div className="mx-auto max-w-4xl px-4">
        {/* Header */}
        <div className="mb-8">
          <Button 
            variant="outline" 
            onClick={() => router.push('/dashboard')}
            className="mb-4"
          >
            <ArrowLeft className="mr-2 h-4 w-4" />
            Back to Dashboard
          </Button>
          
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900">{item.title}</h1>
              <p className="text-gray-600 mt-1">Created {new Date(item.createdAt).toLocaleDateString()}</p>
            </div>
            
            <div className="flex flex-col sm:flex-row gap-2">
              <Button variant="outline" onClick={deleteItem} className="text-red-600 hover:text-red-700">
                <Trash2 className="mr-2 h-4 w-4" />
                Delete
              </Button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Main Content */}
          <div className="lg:col-span-2 space-y-6">
            {/* Item Details */}
            <Card>
              <CardHeader>
                <CardTitle>Item Details</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Description</label>
                  <p className="mt-1 text-gray-900">{item.description}</p>
                </div>
                
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="text-sm font-medium text-gray-700">Amount</label>
                    <p className="mt-1 text-2xl font-bold text-green-600">
                      ${item.amount.toLocaleString()}
                    </p>
                  </div>
                  
                  <div>
                    <label className="text-sm font-medium text-gray-700">Priority</label>
                    <p className={`mt-1 inline-flex px-2 py-1 text-xs font-medium rounded-full ${
                      item.priority === 'HIGH' ? 'bg-red-100 text-red-800' :
                      item.priority === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                      'bg-green-100 text-green-800'
                    }`}>
                      {item.priority}
                    </p>
                  </div>
                </div>

                {item.tags.length > 0 && (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Tags</label>
                    <div className="mt-1 flex flex-wrap gap-2">
                      {item.tags.map((tag, index) => (
                        <span key={index} className="inline-flex px-2 py-1 text-xs font-medium bg-blue-100 text-blue-800 rounded">
                          {tag}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Audit Log */}
            <Card>
              <CardHeader>
                <CardTitle>Activity History</CardTitle>
                <CardDescription>Track of all changes made to this item</CardDescription>
              </CardHeader>
              <CardContent>
                {item.audits.length === 0 ? (
                  <p className="text-gray-500 text-center py-4">No activity recorded yet</p>
                ) : (
                  <div className="space-y-4">
                    {item.audits.map((audit) => (
                      <div key={audit.id} className="flex items-start space-x-3 pb-3 border-b border-gray-200 last:border-b-0">
                        <div className="flex-shrink-0 w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
                        <div className="flex-1">
                          <p className="text-sm font-medium text-gray-900">
                            {audit.action.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase())}
                          </p>
                          {audit.details && (
                            <p className="text-sm text-gray-600 mt-1">{audit.details}</p>
                          )}
                          <p className="text-xs text-gray-500 mt-1">
                            {new Date(audit.createdAt).toLocaleString()} by {audit.user.name || audit.user.email}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Sidebar */}
          <div className="space-y-6">
            {/* Status & Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Status & Actions</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <label className="text-sm font-medium text-gray-700">Current Status</label>
                  <div className={`mt-1 inline-flex items-center px-3 py-2 rounded-full ${statusInfo.bgColor}`}>
                    <StatusIcon className={`mr-2 h-4 w-4 ${statusInfo.color}`} />
                    <span className={`text-sm font-medium ${statusInfo.color}`}>
                      {item.status.replace('_', ' ')}
                    </span>
                  </div>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-700 block mb-2">Change Status</label>
                  <div className="space-y-2">
                    {['NEW', 'IN_REVIEW', 'APPROVED', 'REJECTED'].map((status) => (
                      <Button
                        key={status}
                        variant={item.status === status ? "default" : "outline"}
                        size="sm"
                        className="w-full justify-start"
                        onClick={() => updateStatus(status)}
                        disabled={updating || item.status === status}
                      >
                        {status.replace('_', ' ')}
                      </Button>
                    ))}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Risk Score */}
            <Card>
              <CardHeader>
                <CardTitle>Risk Assessment</CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                {item.riskScore !== null ? (
                  <div>
                    <label className="text-sm font-medium text-gray-700">Risk Score</label>
                    <div className={`mt-1 text-3xl font-bold ${
                      item.riskScore >= 70 ? 'text-red-600' :
                      item.riskScore >= 40 ? 'text-yellow-600' :
                      'text-green-600'
                    }`}>
                      {item.riskScore}%
                    </div>
                  </div>
                ) : (
                  <p className="text-gray-500">No risk score calculated yet</p>
                )}
                
                <Button 
                  variant="outline" 
                  className="w-full"
                  onClick={calculateRiskScore}
                >
                  <AlertTriangle className="mr-2 h-4 w-4" />
                  {item.riskScore === null ? 'Calculate Risk Score' : 'Recalculate Risk Score'}
                </Button>
              </CardContent>
            </Card>

            {/* Item Meta */}
            <Card>
              <CardHeader>
                <CardTitle>Item Information</CardTitle>
              </CardHeader>
              <CardContent className="space-y-2 text-sm">
                <div className="flex justify-between">
                  <span className="text-gray-600">Created:</span>
                  <span className="text-gray-600">{new Date(item.createdAt).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Updated:</span>
                  <span className="text-gray-600">{new Date(item.updatedAt).toLocaleDateString()}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">Owner:</span>
                  <span className="text-gray-600">{item.user.name || item.user.email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-gray-600">ID:</span>
                  <span className="font-mono text-xs text-gray-400">{item.id}</span>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </div>
  )
}