"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { LayoutDashboard, Plus, BarChart3, LogOut, TrendingUp, TrendingDown, Loader2 } from "lucide-react"
import { expenses, auth } from "@/lib/api"
import Navbar from "@/components/navbar"

const Sidebar = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const router = useRouter()

  const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", active: true, href: "/dashboard" },
    { icon: Plus, label: "Add Expense", active: false, href: "/dashboard/add-expense" },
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

export default function DashboardPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [summaryData, setSummaryData] = useState<any>(null)
  const [recentExpenses, setRecentExpenses] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const router = useRouter()

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true)
        setError(null)

        // Check if user is authenticated
        if (!auth.isAuthenticated()) {
          router.push("/")
          return
        }

        // Fetch summary data
        const summaryResponse = await expenses.getSummary()
        if (summaryResponse.success) {
          setSummaryData(summaryResponse.data)
        } else {
          setError(summaryResponse.message || "Failed to fetch summary")
        }

        // Fetch recent expenses
        const expensesResponse = await expenses.getAll()
        if (expensesResponse.success) {
          // Get the 4 most recent expenses
          const recent = expensesResponse.data?.expenses?.slice(0, 4) || []
          setRecentExpenses(recent)
        }
      } catch (err) {
        setError("Failed to load dashboard data")
        console.error("Dashboard data fetch error:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchDashboardData()
  }, [router])

  if (loading) {
    return (
      <div className="min-h-screen bg-background">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="lg:ml-64">
          <Navbar onMenuClick={() => setSidebarOpen(true)} />
          <main className="p-4 lg:p-6 flex items-center justify-center min-h-[60vh]">
            <div className="flex items-center gap-2">
              <Loader2 className="w-6 h-6 animate-spin" />
              <span>Loading dashboard...</span>
            </div>
          </main>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="lg:ml-64">
          <Navbar onMenuClick={() => setSidebarOpen(true)} />
          <main className="p-4 lg:p-6 flex items-center justify-center min-h-[60vh]">
            <div className="text-center">
              <p className="text-destructive mb-4">{error}</p>
              <Button onClick={() => window.location.reload()}>Try Again</Button>
            </div>
          </main>
        </div>
      </div>
    )
  }

  const totalSpent = summaryData?.expenses || 0
  const monthlyBudget = summaryData?.income || 5000
  const balance = summaryData?.balance || 0
  const categoryBreakdown = summaryData?.category_breakdown || {}
  const currentMonth = summaryData?.month || "December 2024"

  // Convert category breakdown to array format for display
  const categories = Object.entries(categoryBreakdown).map(([name, amount], index) => ({
    name,
    amount: amount as number,
    color: `bg-chart-${(index % 4) + 1}`,
  }))

  const budgetUsed = monthlyBudget > 0 ? (totalSpent / monthlyBudget) * 100 : 0
  const avgDaily = totalSpent / new Date().getDate()

  // Format recent expenses for display
  const formattedRecentExpenses = recentExpenses.map((expense) => ({
    id: expense.id,
    description: expense.notes || `${expense.category} expense`,
    amount: expense.amount,
    category: expense.category,
    date: new Date(expense.date).toLocaleDateString("en-US", { month: "short", day: "numeric" }),
  }))

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:ml-64 transition-all duration-300">
        <Navbar onMenuClick={() => setSidebarOpen(true)} />

        <main className="p-4 lg:p-8 xl:p-10 space-y-8 max-w-7xl mx-auto">
          {/* Welcome Section */}
          <div className="animate-fade-in">
            <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-3 hidden lg:block">Financial Dashboard</h1>
            <p className="text-muted-foreground text-lg">
              Welcome back! Here's your comprehensive spending overview for this month.
            </p>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 lg:gap-6">
            <Card
              className="transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-slide-up"
              style={{ animationDelay: "0.1s" }}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Spent</CardTitle>
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center">
                  <span className="text-primary font-bold text-sm">₹</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl lg:text-3xl font-bold">₹{totalSpent.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">{budgetUsed.toFixed(1)}% of monthly budget</p>
              </CardContent>
            </Card>

            <Card
              className="transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-slide-up"
              style={{ animationDelay: "0.2s" }}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Current Balance</CardTitle>
                <div className="w-8 h-8 bg-green-100 rounded-full flex items-center justify-center">
                  <TrendingUp className="h-4 w-4 text-green-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl lg:text-3xl font-bold text-green-600">₹{balance.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">Income: ₹{monthlyBudget.toFixed(2)}</p>
              </CardContent>
            </Card>

            <Card
              className="transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-slide-up"
              style={{ animationDelay: "0.3s" }}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Top Category</CardTitle>
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center">
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl lg:text-3xl font-bold">
                  {categories.length > 0 ? categories[0].name : "None"}
                </div>
                <p className="text-xs text-muted-foreground">
                  ₹{categories.length > 0 ? categories[0].amount.toFixed(2) : "0.00"} spent
                </p>
              </CardContent>
            </Card>

            <Card
              className="transition-all duration-300 hover:shadow-lg hover:-translate-y-1 animate-slide-up"
              style={{ animationDelay: "0.4s" }}
            >
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Avg. Daily</CardTitle>
                <div className="w-8 h-8 bg-orange-100 rounded-full flex items-center justify-center">
                  <TrendingDown className="h-4 w-4 text-orange-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl lg:text-3xl font-bold">₹{avgDaily.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">Based on {new Date().getDate()} days</p>
              </CardContent>
            </Card>
          </div>

          {/* Budget Progress */}
          <Card
            className="animate-slide-up transition-all duration-300 hover:shadow-lg"
            style={{ animationDelay: "0.5s" }}
          >
            <CardHeader>
              <CardTitle className="text-xl">Monthly Budget Progress</CardTitle>
              <CardDescription>Track your spending against your monthly income</CardDescription>
            </CardHeader>
            <CardContent>
              <div className="space-y-4">
                <div className="flex justify-between text-sm lg:text-base">
                  <span className="font-medium">Spent: ₹{totalSpent.toFixed(2)}</span>
                  <span className="font-medium">Income: ₹{monthlyBudget.toFixed(2)}</span>
                </div>
                <div className="w-full bg-secondary rounded-full h-4 overflow-hidden">
                  <div
                    className={`h-4 rounded-full transition-all duration-1000 ease-out ${
                      budgetUsed > 90
                        ? "bg-gradient-to-r from-red-500 to-red-600"
                        : budgetUsed > 75
                          ? "bg-gradient-to-r from-yellow-500 to-orange-500"
                          : "bg-gradient-to-r from-primary to-accent"
                    }`}
                    style={{ width: `${Math.min(budgetUsed, 100)}%` }}
                  />
                </div>
                <p className="text-sm text-muted-foreground font-medium">
                  {budgetUsed > 100 ? "⚠️ Over budget!" : `${(100 - budgetUsed).toFixed(1)}% remaining`}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Categories and Recent Transactions */}
          <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 lg:gap-8">
            {/* Categories */}
            <Card
              className="animate-slide-up transition-all duration-300 hover:shadow-lg"
              style={{ animationDelay: "0.6s" }}
            >
              <CardHeader>
                <CardTitle className="text-xl">Spending by Category</CardTitle>
                <CardDescription>Your expenses broken down by category</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {categories.length > 0 ? (
                  categories.map((category, index) => (
                    <div
                      key={index}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors duration-200"
                    >
                      <div className="flex items-center gap-3">
                        <div className={`w-4 h-4 rounded-full ${category.color} animate-pulse`} />
                        <span className="font-medium text-base">{category.name}</span>
                      </div>
                      <span className="font-semibold text-lg">₹{category.amount.toFixed(2)}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No expenses yet this month</p>
                    <Button className="mt-4" onClick={() => router.push("/dashboard/add-expense")}>
                      Add Your First Expense
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Recent Transactions */}
            <Card
              className="animate-slide-up transition-all duration-300 hover:shadow-lg"
              style={{ animationDelay: "0.7s" }}
            >
              <CardHeader>
                <CardTitle className="text-xl">Recent Transactions</CardTitle>
                <CardDescription>Your latest expense entries</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {formattedRecentExpenses.length > 0 ? (
                  formattedRecentExpenses.map((transaction, index) => (
                    <div
                      key={transaction.id}
                      className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-all duration-200 hover:scale-[1.02]"
                    >
                      <div>
                        <p className="font-medium text-base">{transaction.description}</p>
                        <p className="text-sm text-muted-foreground">
                          {transaction.category} • {transaction.date}
                        </p>
                      </div>
                      <span className="font-semibold text-lg">₹{transaction.amount.toFixed(2)}</span>
                    </div>
                  ))
                ) : (
                  <div className="text-center py-8">
                    <p className="text-muted-foreground">No recent transactions</p>
                    <Button className="mt-4" onClick={() => router.push("/dashboard/add-expense")}>
                      Add Your First Expense
                    </Button>
                  </div>
                )}
              </CardContent>
            </Card>
          </div>
        </main>
      </div>
    </div>
  )
}
