"use client"

import { useSession, signOut } from "next-auth/react"
import { redirect } from "next/navigation"
import { useEffect, useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, LogOut, User, AlertTriangle, ExternalLink, Filter, Search, Settings } from "lucide-react"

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
  user: {
    id: string
    name: string
    email: string
  }
}

export default function DashboardPage() {
  const { data: session, status } = useSession()
  const [items, setItems] = useState<Item[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [creating, setCreating] = useState(false)
  const [testingRisk, setTestingRisk] = useState(false)

  // Filtering states
  const [filters, setFilters] = useState({
    status: '',
    priority: '',
    tag: '',
    search: '',
    minRiskScore: '',
    maxRiskScore: ''
  })
  const [showFilters, setShowFilters] = useState(false)

  // Create sample risk rules for testing
  const createSampleRules = useCallback(async () => {
    setTestingRisk(true);
    
    const sampleRules = [
      {
        name: "High Amount Risk",
        description: "Items with amount >= 10000 get high risk score",
        condition: { field: "amount", operator: "gte", value: 10000 },
        score: 25, active: true
      },
      {
        name: "Medium Amount Risk", 
        description: "Items with amount >= 5000 get medium risk score",
        condition: { field: "amount", operator: "gte", value: 5000 },
        score: 15, active: true
      },
      {
        name: "High Priority Risk",
        description: "Items with HIGH priority get additional risk score",
        condition: { field: "priority", operator: "eq", value: "HIGH" },
        score: 20, active: true
      },
      {
        name: "Urgent Tag Risk",
        description: "Items containing 'urgent' tag get risk score",
        condition: { field: "tags", operator: "contains", value: "urgent" },
        score: 15, active: true
      },
      {
        name: "Critical Tag Risk",
        description: "Items containing 'critical' tag get high risk score",
        condition: { field: "tags", operator: "contains", value: "critical" },
        score: 30, active: true
      }
    ];

    try {
      for (const rule of sampleRules) {
        await fetch('/api/rules', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: JSON.stringify(rule)
        });
      }
      alert('Sample risk rules created successfully! You can now test risk calculations.');
    } catch (error) {
      console.error('Error creating sample rules:', error);
      alert('Error creating sample rules. Check console for details.');
    } finally {
      setTestingRisk(false);
    }
  }, []);

  // Calculate risk score for an item
  const calculateRiskScore = useCallback(async (itemId: string) => {
    try {
      const response = await fetch(`/api/score/${itemId}`, {
        method: 'POST',
        credentials: 'include'
      })
      
      if (response.ok) {
        const result = await response.json()
        // Update the item in local state with new risk score
        setItems(prev => prev.map(item => 
          item.id === itemId 
            ? { ...item, riskScore: result.item.riskScore }
            : item
        ))
        console.log('Risk calculation result:', result);
      } else {
        console.error('Risk calculation failed:', await response.text());
      }
    } catch (error) {
      console.error('Error calculating risk score:', error)
    }
  }, []);

  // Fetch items from API with filters
  const fetchItems = useCallback(async (appliedFilters = filters) => {
    try {
      setLoading(true)
      const params = new URLSearchParams()
      
      // Add filter parameters
      if (appliedFilters.status) params.append('status', appliedFilters.status)
      if (appliedFilters.priority) params.append('priority', appliedFilters.priority)
      if (appliedFilters.tag) params.append('tag', appliedFilters.tag)
      if (appliedFilters.search) params.append('search', appliedFilters.search)
      if (appliedFilters.minRiskScore) params.append('minRiskScore', appliedFilters.minRiskScore)
      if (appliedFilters.maxRiskScore) params.append('maxRiskScore', appliedFilters.maxRiskScore)
      
      const url = `/api/items${params.toString() ? `?${params.toString()}` : ''}`
      
      const response = await fetch(url, {
        credentials: 'include'
      })
      if (response.ok) {
        const data = await response.json()
        setItems(data)
      }
    } catch (error) {
      console.error('Error fetching items:', error)
    } finally {
      setLoading(false)
    }
  }, [filters])

  useEffect(() => {
    if (status === "authenticated") {
      fetchItems()
    }
  }, [status, fetchItems])

  // Make test functions available in console for debugging
  useEffect(() => {
    if (typeof window !== 'undefined') {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      (window as any).testRiskFunctions = {
        createSampleRules,
        calculateRiskScore,
        getItems: () => items,
        testAll: async () => {
          console.log('Testing Risk Engine...');
          await createSampleRules();
          if (items.length > 0) {
            await calculateRiskScore(items[0].id);
            console.log('Risk engine test completed!');
          }
        }
      };
      console.log('Risk test functions available: window.testRiskFunctions');
    }
  }, [items, createSampleRules, calculateRiskScore])

  if (status === "loading") {
    return (
      <div className="flex min-h-screen items-center justify-center">
        <div className="text-lg">Loading...</div>
      </div>
    )
  }

  if (status === "unauthenticated") {
    redirect("/auth/signin")
  }

  // Calculate stats
  const totalItems = items.length
  const totalAmount = items.reduce((sum, item) => sum + item.amount, 0)
  const pendingItems = items.filter(item => item.status === 'NEW').length
  const highRiskItems = items.filter(item => item.riskScore !== null && item.riskScore >= 70).length

  // Create new item
  const createItem = async (formData: FormData) => {
    setCreating(true)
    try {
      const response = await fetch('/api/items', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({
          title: formData.get('title'),
          description: formData.get('description'),
          amount: Number(formData.get('amount')),
          priority: formData.get('priority') || 'MEDIUM',
          tags: (formData.get('tags') as string)?.split(',').map(t => t.trim()).filter(Boolean) || []
        })
      })

      if (response.ok) {
        const newItem = await response.json()
        setItems(prev => [newItem, ...prev])
        setShowModal(false)
        // Refresh with current filters
        await fetchItems()
      }
    } catch (error) {
      console.error('Error creating item:', error)
    } finally {
      setCreating(false)
    }
  }

  // Handle filter changes
  const handleFilterChange = (key: string, value: string) => {
    const newFilters = { ...filters, [key]: value }
    setFilters(newFilters)
    fetchItems(newFilters)
  }

  // Clear all filters
  const clearFilters = () => {
    const emptyFilters = {
      status: '',
      priority: '',
      tag: '',
      search: '',
      minRiskScore: '',
      maxRiskScore: ''
    }
    setFilters(emptyFilters)
    fetchItems(emptyFilters)
  }

  // Get unique tags from items for filter dropdown
  const allTags = [...new Set(items.flatMap(item => item.tags))]

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white shadow-sm">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex h-16 justify-between items-center">
            <div className="flex items-center">
              <h1 className="text-lg sm:text-xl font-semibold text-gray-900">ReviewBoard</h1>
            </div>
            <div className="flex items-center space-x-2 sm:space-x-4">
              <div className="hidden sm:flex items-center space-x-2">
                <User className="h-4 w-4" />
                <span className="text-sm text-gray-700">{session?.user?.email}</span>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => signOut({ callbackUrl: "/" })}
                className="text-xs sm:text-sm"
              >
                <LogOut className="mr-1 sm:mr-2 h-3 w-3 sm:h-4 sm:w-4" />
                <span className="hidden sm:inline">Sign Out</span>
                <span className="sm:hidden">Out</span>
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Dashboard</h2>
          <p className="text-gray-600">Manage your items and review submissions</p>
        </div>

        {/* Quick Actions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Add New Item</CardTitle>
              <CardDescription>Create a new item for review</CardDescription>
            </CardHeader>
            <CardContent>
              <Button className="w-full" onClick={() => setShowModal(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Add Item
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Test Risk Engine</CardTitle>
              <CardDescription>Create sample risk rules</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full" 
                variant="outline"
                onClick={createSampleRules}
                disabled={testingRisk}
              >
                <AlertTriangle className="mr-2 h-4 w-4" />
                {testingRisk ? 'Creating...' : 'Setup Rules'}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Rules Management</CardTitle>
              <CardDescription>Configure risk scoring rules</CardDescription>
            </CardHeader>
            <CardContent>
              <Button 
                className="w-full" 
                variant="outline"
                onClick={() => window.open('/rules', '_blank')}
              >
                <Settings className="mr-2 h-4 w-4" />
                Manage Rules
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Total Items</CardTitle>
              <CardDescription>Items in your account</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-purple-700">{totalItems}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Total Amount</CardTitle>
              <CardDescription>Sum of all item amounts</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-green-600">${totalAmount.toLocaleString()}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">Pending Review</CardTitle>
              <CardDescription>Items awaiting approval</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-yellow-600">{pendingItems}</div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="text-lg">High Risk Items</CardTitle>
              <CardDescription>Items with risk score ≥ 70%</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="text-3xl font-bold text-red-600">{highRiskItems}</div>
            </CardContent>
          </Card>
        </div>

        {/* Filters Section */}
        <Card className="mb-6">
          <CardHeader>
            <div className="flex items-center justify-between">
              <div>
                <CardTitle>Filters</CardTitle>
                <CardDescription>Filter and search your items</CardDescription>
              </div>
              <div className="flex space-x-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setShowFilters(!showFilters)}
                >
                  <Filter className="h-4 w-4 mr-1" />
                  <span className="text-base font-semibold text-gray-900">{showFilters ? 'Hide Filters' : 'Show Filters'}</span>
                </Button>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={clearFilters}
                >
                  <span className="text-base font-semibold text-gray-900">Clear All</span>
                </Button>
              </div>
            </div>
          </CardHeader>
          {showFilters && (
            <CardContent>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
                {/* Search */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Search
                  </label>
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                    <input
                      type="text"
                      placeholder="Search title, description..."
                      value={filters.search}
                      onChange={(e) => handleFilterChange('search', e.target.value)}
                      className="w-full pl-10 pr-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-gray-900 placeholder-gray-600"
                    />
                  </div>
                </div>

                {/* Status Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Status
                  </label>
                  <select
                    value={filters.status}
                    onChange={(e) => handleFilterChange('status', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-gray-900"
                  >
                    <option value="">All Statuses</option>
                    <option value="NEW">New</option>
                    <option value="IN_REVIEW">In Review</option>
                    <option value="APPROVED">Approved</option>
                    <option value="REJECTED">Rejected</option>
                  </select>
                </div>

                {/* Priority Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <select
                    value={filters.priority}
                    onChange={(e) => handleFilterChange('priority', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-gray-900"
                  >
                    <option value="">All Priorities</option>
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>

                {/* Tag Filter */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Tag
                  </label>
                  <select
                    value={filters.tag}
                    onChange={(e) => handleFilterChange('tag', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-gray-900"
                  >
                    <option value="">All Tags</option>
                    {allTags.map((tag) => (
                      <option key={tag} value={tag}>
                        {tag}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Min Risk Score */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Min Risk Score
                  </label>
                  <input
                    type="number"
                    placeholder="0"
                    min="0"
                    max="100"
                    value={filters.minRiskScore}
                    onChange={(e) => handleFilterChange('minRiskScore', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-gray-900 placeholder-gray-600"
                  />
                </div>

                {/* Max Risk Score */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Max Risk Score
                  </label>
                  <input
                    type="number"
                    placeholder="100"
                    min="0"
                    max="100"
                    value={filters.maxRiskScore}
                    onChange={(e) => handleFilterChange('maxRiskScore', e.target.value)}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-sm text-gray-900 placeholder-gray-600"
                  />
                </div>
              </div>
              
              {/* Active Filters Display */}
              {(filters.status || filters.priority || filters.tag || filters.search || filters.minRiskScore || filters.maxRiskScore) && (
                <div className="mt-4 pt-4 border-t">
                  <div className="flex flex-wrap gap-2">
                    <span className="text-sm font-medium text-gray-700">Active filters:</span>
                    {filters.status && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-blue-100 text-blue-800">
                        Status: {filters.status}
                        <button
                          onClick={() => handleFilterChange('status', '')}
                          className="ml-1 text-blue-600 hover:text-blue-800"
                        >
                          ×
                        </button>
                      </span>
                    )}
                    {filters.priority && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-green-100 text-green-800">
                        Priority: {filters.priority}
                        <button
                          onClick={() => handleFilterChange('priority', '')}
                          className="ml-1 text-green-600 hover:text-green-800"
                        >
                          ×
                        </button>
                      </span>
                    )}
                    {filters.tag && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-purple-100 text-purple-800">
                        Tag: {filters.tag}
                        <button
                          onClick={() => handleFilterChange('tag', '')}
                          className="ml-1 text-purple-600 hover:text-purple-800"
                        >
                          ×
                        </button>
                      </span>
                    )}
                    {filters.search && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-yellow-100 text-yellow-800">
                        Search: {filters.search}
                        <button
                          onClick={() => handleFilterChange('search', '')}
                          className="ml-1 text-yellow-600 hover:text-yellow-800"
                        >
                          ×
                        </button>
                      </span>
                    )}
                    {(filters.minRiskScore || filters.maxRiskScore) && (
                      <span className="inline-flex items-center px-2 py-1 rounded-full text-xs bg-red-100 text-red-800">
                        Risk: {filters.minRiskScore || '0'}-{filters.maxRiskScore || '100'}
                        <button
                          onClick={() => {
                            handleFilterChange('minRiskScore', '')
                            handleFilterChange('maxRiskScore', '')
                          }}
                          className="ml-1 text-red-600 hover:text-red-800"
                        >
                          ×
                        </button>
                      </span>
                    )}
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>

        {/* Items List */}
        <Card>
          <CardHeader>
            <CardTitle>Recent Items</CardTitle>
            <CardDescription>Your latest submissions</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center text-gray-700 py-8">
                Loading items...
              </div>
            ) : items.length === 0 ? (
              <div className="text-center text-gray-700 py-8">
                No items found. Create your first item to get started.
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => (
                  <div key={item.id} className="border rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div className="flex-1">
                        <h3 className="text-lg font-bold text-gray-900">{item.title}</h3>
                        <p className="text-gray-600 text-sm mt-1 line-clamp-2">{item.description}</p>
                        <div className="flex flex-wrap items-center gap-2 mt-2">
                          <span className="text-sm font-medium text-green-600">
                            ${item.amount.toLocaleString()}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            item.status === 'NEW' ? 'bg-yellow-100 text-yellow-800' :
                            item.status === 'APPROVED' ? 'bg-green-100 text-green-800' :
                            'bg-red-100 text-red-800'
                          }`}>
                            {item.status}
                          </span>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            item.priority === 'HIGH' ? 'bg-red-100 text-red-800' :
                            item.priority === 'MEDIUM' ? 'bg-yellow-100 text-yellow-800' :
                            'bg-green-100 text-green-800'
                          }`}>
                            {item.priority}
                          </span>
                          {item.riskScore !== null && (
                            <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                              item.riskScore >= 70 ? 'bg-red-100 text-red-800' :
                              item.riskScore >= 40 ? 'bg-yellow-100 text-yellow-800' :
                              'bg-green-100 text-green-800'
                            }`}>
                              Risk: {item.riskScore}%
                            </span>
                          )}
                          <span className="text-xs text-gray-500">
                            {new Date(item.createdAt).toLocaleDateString()}
                          </span>
                        </div>
                        {item.tags.length > 0 && (
                          <div className="flex flex-wrap gap-1 mt-2">
                            {item.tags.map((tag, index) => (
                              <span key={index} className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded">
                                {tag}
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2 lg:ml-4">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => window.open(`/items/${item.id}`, '_blank')}
                          className="justify-start sm:justify-center"
                        >
                          <ExternalLink className="h-4 w-4 mr-1" />
                          <span className="sm:hidden lg:inline">View</span>
                          <span className="hidden sm:inline lg:hidden">View Details</span>
                          <span className="hidden lg:inline"> Details</span>
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => calculateRiskScore(item.id)}
                          className="justify-start sm:justify-center"
                        >
                          <AlertTriangle className="h-4 w-4 mr-1" />
                          <span className="sm:hidden lg:inline">{item.riskScore === null ? 'Risk' : 'Update'}</span>
                          <span className="hidden sm:inline lg:hidden">{item.riskScore === null ? 'Calculate Risk' : 'Update Risk'}</span>
                          <span className="hidden lg:inline">{item.riskScore === null ? ' Score' : ' Risk'}</span>
                        </Button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </main>

      {/* Add Item Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-md">
            <h3 className="text-lg font-semibold mb-4 text-gray-900">Add New Item</h3>
            <form action={createItem}>
              <div className="space-y-4">
                <div>
                  <label htmlFor="title" className="block text-sm font-medium text-gray-700 mb-1">
                    Title
                  </label>
                  <input
                    type="text"
                    id="title"
                    name="title"
                    required
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 placeholder-gray-600"
                    placeholder="Enter item title"
                  />
                </div>
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    required
                    rows={3}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 placeholder-gray-600"
                    placeholder="Enter item description"
                  />
                </div>
                <div>
                  <label htmlFor="amount" className="block text-sm font-medium text-gray-700 mb-1">
                    Amount
                  </label>
                  <input
                    type="number"
                    id="amount"
                    name="amount"
                    required
                    min="0"
                    step="0.01"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 placeholder-gray-600"
                    placeholder="0.00"
                  />
                </div>
                <div>
                  <label htmlFor="priority" className="block text-sm font-medium text-gray-700 mb-1">
                    Priority
                  </label>
                  <select
                    id="priority"
                    name="priority"
                    defaultValue="MEDIUM"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900"
                  >
                    <option value="LOW">Low</option>
                    <option value="MEDIUM">Medium</option>
                    <option value="HIGH">High</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="tags" className="block text-sm font-medium text-gray-700 mb-1">
                    Tags (comma separated)
                  </label>
                  <input
                    type="text"
                    id="tags"
                    name="tags"
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500 text-gray-900 placeholder-gray-600"
                    placeholder="urgent, critical, review"
                  />
                </div>
              </div>
              <div className="flex space-x-3 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowModal(false)}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={creating}
                >
                  {creating ? 'Creating...' : 'Create Item'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}