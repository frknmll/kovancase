"use client"

import { useSession } from "next-auth/react"
import { redirect } from "next/navigation"
import { useEffect, useState, useCallback } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Plus, Edit, Trash2, Power, PowerOff, Settings, AlertTriangle } from "lucide-react"

interface Rule {
  id: string
  name: string
  description: string | null
  condition: {
    field: string
    operator: string
    value: string | number | boolean | string[]
  }
  score: number
  active: boolean
  createdAt: string
  updatedAt: string
}

export default function RulesPage() {
  const { status } = useSession()
  const [rules, setRules] = useState<Rule[]>([])
  const [loading, setLoading] = useState(true)
  const [showModal, setShowModal] = useState(false)
  const [editingRule, setEditingRule] = useState<Rule | null>(null)
  const [creating, setCreating] = useState(false)
  const [deleting, setDeleting] = useState<string | null>(null)

  // Fetch rules from API
  const fetchRules = useCallback(async () => {
    try {
      setLoading(true)
      const response = await fetch('/api/rules', {
        credentials: 'include'
      })
      if (response.ok) {
        const data = await response.json()
        setRules(data.rules)
      }
    } catch (error) {
      console.error('Error fetching rules:', error)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    if (status === "authenticated") {
      fetchRules()
    }
  }, [status, fetchRules])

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

  // Create or update rule
  const handleSubmit = async (formData: FormData) => {
    setCreating(true)
    try {
      const ruleData = {
        name: formData.get('name') as string,
        description: formData.get('description') as string || undefined,
        condition: {
          field: formData.get('field') as string,
          operator: formData.get('operator') as string,
          value: formData.get('operator') === 'in' 
            ? (formData.get('value') as string).split(',').map(v => v.trim())
            : isNaN(Number(formData.get('value'))) 
              ? formData.get('value') as string
              : Number(formData.get('value'))
        },
        score: Number(formData.get('score')),
        active: formData.get('active') === 'true'
      }

      const url = editingRule ? `/api/rules/${editingRule.id}` : '/api/rules'
      const method = editingRule ? 'PUT' : 'POST'

      const response = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify(ruleData)
      })

      if (response.ok) {
        await fetchRules()
        setShowModal(false)
        setEditingRule(null)
      } else {
        const error = await response.json()
        alert(error.error || 'Failed to save rule')
      }
    } catch (error) {
      console.error('Error saving rule:', error)
      alert('Error saving rule')
    } finally {
      setCreating(false)
    }
  }

  // Toggle rule active status
  const toggleRuleActive = async (rule: Rule) => {
    try {
      const response = await fetch(`/api/rules/${rule.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json'
        },
        credentials: 'include',
        body: JSON.stringify({ active: !rule.active })
      })

      if (response.ok) {
        await fetchRules()
      }
    } catch (error) {
      console.error('Error toggling rule:', error)
    }
  }

  // Delete rule
  const deleteRule = async (ruleId: string) => {
    if (!confirm('Are you sure you want to delete this rule?')) return

    setDeleting(ruleId)
    try {
      const response = await fetch(`/api/rules/${ruleId}`, {
        method: 'DELETE',
        credentials: 'include'
      })

      if (response.ok) {
        await fetchRules()
      } else {
        alert('Failed to delete rule')
      }
    } catch (error) {
      console.error('Error deleting rule:', error)
      alert('Error deleting rule')
    } finally {
      setDeleting(null)
    }
  }

  // Open edit modal
  const startEdit = (rule: Rule) => {
    setEditingRule(rule)
    setShowModal(true)
  }

  // Open create modal
  const startCreate = () => {
    setEditingRule(null)
    setShowModal(true)
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <header className="border-b bg-white shadow-sm">
        <div className="mx-auto max-w-6xl px-4">
          <div className="flex h-16 flex-col sm:flex-row sm:justify-between sm:items-center gap-2">
            <div className="flex items-center space-x-4">
              <Button
                variant="ghost"
                onClick={() => window.location.href = '/dashboard'}
              >
                ← Back to Dashboard
              </Button>
              <div className="flex items-center space-x-2">
                <Settings className="h-6 w-6" />
                <h1 className="text-xl font-semibold text-gray-900">Rules Management</h1>
              </div>
            </div>
            <Button onClick={startCreate}>
              <Plus className="mr-2 h-4 w-4" />
              Add Rule
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto max-w-6xl px-4 py-8">
        <div className="mb-8">
          <h2 className="text-2xl font-bold text-gray-900">Risk Scoring Rules</h2>
          <p className="text-gray-600">Manage the rules that determine how risk scores are calculated</p>
        </div>

        {/* Rules List */}
        <Card>
          <CardHeader>
            <CardTitle>All Rules ({rules.length})</CardTitle>
            <CardDescription>Configure and manage your risk scoring rules</CardDescription>
          </CardHeader>
          <CardContent>
            {loading ? (
              <div className="text-center text-gray-500 py-8">
                Loading rules...
              </div>
            ) : rules.length === 0 ? (
              <div className="text-center text-gray-500 py-8">
                No rules found. Create your first rule to get started.
              </div>
            ) : (
              <div className="space-y-4">
                {rules.map((rule) => (
                  <div key={rule.id} className="border rounded-lg p-4 hover:bg-gray-50">
                    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                      <div className="flex-1">
                        <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-3">
                          <h3 className="font-semibold text-lg text-gray-900">{rule.name}</h3>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            rule.active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'
                          }`}>
                            {rule.active ? 'Active' : 'Inactive'}
                          </span>
                          <span className="text-xs px-2 py-1 rounded-full bg-blue-100 text-blue-800">
                            Score: {rule.score}
                          </span>
                        </div>
                        {rule.description && (
                          <p className="text-gray-600 text-sm mt-1">{rule.description}</p>
                        )}
                        <div className="mt-2 text-sm text-gray-500">
                          <span className="font-mono bg-gray-100 px-2 py-1 rounded">
                            {rule.condition.field} {rule.condition.operator} {
                              Array.isArray(rule.condition.value) 
                                ? `[${rule.condition.value.join(', ')}]`
                                : rule.condition.value
                            }
                          </span>
                        </div>
                        <div className="mt-2 text-xs text-gray-400">
                          Created: {new Date(rule.createdAt).toLocaleDateString()}
                          {rule.updatedAt !== rule.createdAt && (
                            <span> • Updated: {new Date(rule.updatedAt).toLocaleDateString()}</span>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col sm:flex-row gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleRuleActive(rule)}
                        >
                          {rule.active ? (
                            <PowerOff className="h-4 w-4 mr-1" />
                          ) : (
                            <Power className="h-4 w-4 mr-1" />
                          )}
                          {rule.active ? 'Disable' : 'Enable'}
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => startEdit(rule)}
                        >
                          <Edit className="h-4 w-4 mr-1" />
                          Edit
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteRule(rule.id)}
                          disabled={deleting === rule.id}
                        >
                          <Trash2 className="h-4 w-4 mr-1" />
                          {deleting === rule.id ? 'Deleting...' : 'Delete'}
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

      {/* Create/Edit Modal */}
      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <h3 className="text-lg font-semibold mb-4">
              {editingRule ? 'Edit Rule' : 'Create New Rule'}
            </h3>
            <form action={handleSubmit}>
              <div className="space-y-4">
                {/* Name */}
                <div>
                  <label htmlFor="name" className="block text-sm font-medium text-gray-700 mb-1">
                    Rule Name *
                  </label>
                  <input
                    type="text"
                    id="name"
                    name="name"
                    required
                    defaultValue={editingRule?.name || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="e.g., High Amount Risk"
                  />
                </div>

                {/* Description */}
                <div>
                  <label htmlFor="description" className="block text-sm font-medium text-gray-700 mb-1">
                    Description
                  </label>
                  <textarea
                    id="description"
                    name="description"
                    rows={2}
                    defaultValue={editingRule?.description || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Optional description of what this rule does"
                  />
                </div>

                {/* Condition Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  <div>
                    <label htmlFor="field" className="block text-sm font-medium text-gray-700 mb-1">
                      Field *
                    </label>
                    <select
                      id="field"
                      name="field"
                      required
                      defaultValue={editingRule?.condition.field || ''}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select field</option>
                      <option value="amount">Amount</option>
                      <option value="priority">Priority</option>
                      <option value="tags">Tags</option>
                      <option value="status">Status</option>
                      <option value="title">Title</option>
                      <option value="description">Description</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="operator" className="block text-sm font-medium text-gray-700 mb-1">
                      Operator *
                    </label>
                    <select
                      id="operator"
                      name="operator"
                      required
                      defaultValue={editingRule?.condition.operator || ''}
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select operator</option>
                      <option value="gte">Greater than or equal (≥)</option>
                      <option value="lte">Less than or equal (≤)</option>
                      <option value="eq">Equals (=)</option>
                      <option value="contains">Contains</option>
                      <option value="in">In list</option>
                    </select>
                  </div>

                  <div>
                    <label htmlFor="value" className="block text-sm font-medium text-gray-700 mb-1">
                      Value *
                    </label>
                    <input
                      type="text"
                      id="value"
                      name="value"
                      required
                      defaultValue={
                        Array.isArray(editingRule?.condition.value) 
                          ? editingRule.condition.value.join(', ')
                          : editingRule?.condition.value?.toString() || ''
                      }
                      className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                      placeholder="Value to compare against"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      For &quot;in list&quot;, use comma-separated values
                    </p>
                  </div>
                </div>

                {/* Score */}
                <div>
                  <label htmlFor="score" className="block text-sm font-medium text-gray-700 mb-1">
                    Risk Score (0-100) *
                  </label>
                  <input
                    type="number"
                    id="score"
                    name="score"
                    required
                    min="0"
                    max="100"
                    defaultValue={editingRule?.score || ''}
                    className="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder="Points to add to risk score"
                  />
                </div>

                {/* Active Status */}
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Status
                  </label>
                  <div className="flex items-center space-x-4">
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="active"
                        value="true"
                        defaultChecked={editingRule?.active !== false}
                        className="mr-2"
                      />
                      Active
                    </label>
                    <label className="flex items-center">
                      <input
                        type="radio"
                        name="active"
                        value="false"
                        defaultChecked={editingRule?.active === false}
                        className="mr-2"
                      />
                      Inactive
                    </label>
                  </div>
                </div>

                {/* Rule Example */}
                <div className="bg-blue-50 border border-blue-200 rounded-md p-4">
                  <div className="flex items-start">
                    <AlertTriangle className="h-5 w-5 text-blue-600 mr-2 mt-0.5" />
                    <div>
                      <h4 className="text-sm font-medium text-blue-900 mb-1">Rule Examples</h4>
                      <ul className="text-xs text-blue-800 space-y-1">
                        <li>• amount ≥ 10000 (for high-value items)</li>
                        <li>• priority = HIGH (for urgent items)</li>
                        <li>• tags contains urgent (for tagged items)</li>
                        <li>• status in NEW,IN_REVIEW (for pending items)</li>
                      </ul>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex space-x-3 mt-6">
                <Button
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setShowModal(false)
                    setEditingRule(null)
                  }}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  className="flex-1"
                  disabled={creating}
                >
                  {creating ? 'Saving...' : editingRule ? 'Update Rule' : 'Create Rule'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}