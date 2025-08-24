"use client"
import { useState, useEffect } from "react"
import type React from "react"

import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { LayoutDashboard, Plus, BarChart3, LogOut, Save, CheckCircle, IndianRupee } from "lucide-react"
import { expenses, auth } from "@/lib/api"
import Navbar from "@/components/navbar"

const Sidebar = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const router = useRouter()

  const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", active: false, href: "/dashboard" },
    { icon: Plus, label: "Add Expense", active: true, href: "/dashboard/add-expense" },
    { icon: BarChart3, label: "Reports", active: false, href: "/dashboard/reports" },
    { icon: LogOut, label: "Logout", active: false, onClick: () => auth.logout() && router.push("/") },
  ]

  const handleNavigation = (item: any) => {
    if (item.onClick) {
      item.onClick()
    } else {
      router.push(item.href)
    }
    onClose()
  }

  return (
    <>
      {/* Mobile overlay */}
      {isOpen && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden" onClick={onClose} />}

      {/* Sidebar */}
      <div
        className={`
        fixed left-0 top-0 h-full w-64 bg-sidebar border-r border-sidebar-border z-50 transform transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0 lg:static lg:z-auto
      `}
      >
        <div className="p-6">
          <h2 className="text-xl font-bold text-sidebar-foreground">Expense Tracker</h2>
        </div>

        <nav className="px-4 space-y-2">
          {menuItems.map((item, index) => (
            <Button
              key={index}
              variant={item.active ? "default" : "ghost"}
              className={`w-full justify-start gap-3 ${
                item.active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              }`}
              onClick={() => handleNavigation(item)}
            >
              <item.icon className="w-5 h-5" />
              {item.label}
            </Button>
          ))}
        </nav>
      </div>
    </>
  )
}

export default function AddExpensePage() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [formData, setFormData] = useState({
    amount: "",
    category: "",
    date: new Date().toISOString().split("T")[0],
    notes: "",
  })
  const router = useRouter()

  const categories = [
    { value: "Food", label: "Food", color: "bg-chart-1" },
    { value: "Travel", label: "Travel", color: "bg-chart-2" },
    { value: "Shopping", label: "Shopping", color: "bg-chart-3" },
    { value: "Other", label: "Other", color: "bg-chart-4" },
  ]

  useEffect(() => {
    if (!auth.isAuthenticated()) {
      router.push("/")
    }
  }, [router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setIsLoading(true)
    setError("")
    setSuccess(false)

    try {
      const expenseData = {
        amount: Number.parseFloat(formData.amount),
        category: formData.category,
        date: formData.date,
        notes: formData.notes,
      }

      console.log("[v0] Submitting expense data:", expenseData)

      const response = await expenses.create(expenseData)

      console.log("[v0] API response:", response)

      if (response.success) {
        setSuccess(true)
        setTimeout(() => {
          router.push("/dashboard")
        }, 1500)
      } else {
        setError(response.message || response.error || "Failed to add expense")
      }
    } catch (error) {
      console.error("[v0] Error submitting expense:", error)
      setError("An unexpected error occurred. Please check if the backend server is running.")
    } finally {
      setIsLoading(false)
    }
  }

  const handleInputChange = (field: string, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }))
    if (error) setError("")
  }

  if (success) {
    return (
      <div className="min-h-screen bg-background">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="lg:ml-64">
          <Navbar
            onMenuClick={() => setSidebarOpen(true)}
            title="Add New Expense"
            showBackButton={true}
            backUrl="/dashboard"
          />

          <main className="p-4 lg:p-6 max-w-2xl mx-auto flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <CheckCircle className="w-16 h-16 text-green-500 mx-auto mb-4" />
              <h2 className="text-2xl font-bold text-foreground mb-2">Expense Added Successfully!</h2>
              <p className="text-muted-foreground mb-4">Redirecting to dashboard...</p>
            </div>
          </main>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-background">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:ml-64">
        <Navbar
          onMenuClick={() => setSidebarOpen(true)}
          title="Add New Expense"
          showBackButton={true}
          backUrl="/dashboard"
        />

        <main className="p-4 lg:p-6 max-w-2xl mx-auto">
          <div className="mb-6">
            <h1 className="text-2xl font-bold text-foreground mb-2 hidden lg:block">Add New Expense</h1>
            <p className="text-muted-foreground">Track your spending by adding a new expense entry.</p>
          </div>

          <Card className="shadow-lg">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <IndianRupee className="w-5 h-5 text-primary" />
                Expense Details
              </CardTitle>
              <CardDescription>Fill in the information about your expense</CardDescription>
            </CardHeader>
            <CardContent>
              {error && (
                <div className="mb-4 p-4 text-sm text-red-700 bg-red-50 border border-red-200 rounded-lg">
                  <strong>Error:</strong> {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label htmlFor="amount" className="text-sm font-medium">
                    Amount *
                  </Label>
                  <div className="relative">
                    <IndianRupee className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                    <Input
                      id="amount"
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="0.00"
                      value={formData.amount}
                      onChange={(e) => handleInputChange("amount", e.target.value)}
                      className="pl-10 text-lg font-medium transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="category" className="text-sm font-medium">
                    Category *
                  </Label>
                  <Select value={formData.category} onValueChange={(value) => handleInputChange("category", value)}>
                    <SelectTrigger className="transition-all duration-200 focus:ring-2 focus:ring-primary/20">
                      <SelectValue placeholder="Select a category" />
                    </SelectTrigger>
                    <SelectContent>
                      {categories.map((category) => (
                        <SelectItem key={category.value} value={category.value}>
                          <div className="flex items-center gap-2">
                            <div className={`w-3 h-3 rounded-full ${category.color}`} />
                            {category.label}
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="date" className="text-sm font-medium">
                    Date *
                  </Label>
                  <Input
                    id="date"
                    type="date"
                    value={formData.date}
                    onChange={(e) => handleInputChange("date", e.target.value)}
                    className="transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes" className="text-sm font-medium">
                    Notes
                  </Label>
                  <Textarea
                    id="notes"
                    placeholder="Add any additional notes about this expense..."
                    value={formData.notes}
                    onChange={(e) => handleInputChange("notes", e.target.value)}
                    className="min-h-[100px] transition-all duration-200 focus:ring-2 focus:ring-primary/20"
                    rows={4}
                  />
                </div>

                {formData.amount && formData.category && (
                  <div className="bg-muted/50 rounded-lg p-4 border border-border">
                    <h3 className="text-sm font-medium text-muted-foreground mb-2">Preview</h3>
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div
                          className={`w-3 h-3 rounded-full ${categories.find((c) => c.value === formData.category)?.color}`}
                        />
                        <div>
                          <p className="font-medium">{categories.find((c) => c.value === formData.category)?.label}</p>
                          <p className="text-sm text-muted-foreground">{formData.date}</p>
                        </div>
                      </div>
                      <span className="text-lg font-bold">₹{Number.parseFloat(formData.amount || "0").toFixed(2)}</span>
                    </div>
                    {formData.notes && <p className="text-sm text-muted-foreground mt-2 italic">"{formData.notes}"</p>}
                  </div>
                )}

                <div className="flex gap-3 pt-4">
                  <Button
                    type="button"
                    variant="outline"
                    className="flex-1 bg-transparent"
                    onClick={() => router.push("/dashboard")}
                    disabled={isLoading}
                  >
                    Cancel
                  </Button>
                  <Button
                    type="submit"
                    className="flex-1 bg-primary hover:bg-primary/90 text-primary-foreground transition-all duration-200 transform hover:scale-[1.02] active:scale-[0.98]"
                    disabled={isLoading || !formData.amount || !formData.category}
                  >
                    {isLoading ? (
                      <div className="flex items-center gap-2">
                        <div className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                        Saving...
                      </div>
                    ) : (
                      <div className="flex items-center gap-2">
                        <Save className="w-4 h-4" />
                        Add Expense
                      </div>
                    )}
                  </Button>
                </div>
              </form>
            </CardContent>
          </Card>
        </main>
      </div>
    </div>
  )
}
