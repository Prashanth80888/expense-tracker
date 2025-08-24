"use client"
import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { ChartContainer, ChartTooltip, ChartTooltipContent } from "@/components/ui/chart"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
} from "recharts"
import { LayoutDashboard, Plus, BarChart3, LogOut, Download, Filter, Loader2, Sparkles } from "lucide-react"
import { expenses, auth } from "@/lib/api"
import Navbar from "@/components/navbar"

const Sidebar = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
  const router = useRouter()

  const menuItems = [
    { icon: LayoutDashboard, label: "Dashboard", active: false, href: "/dashboard" },
    { icon: Plus, label: "Add Expense", active: false, href: "/dashboard/add-expense" },
    { icon: BarChart3, label: "Reports", active: true, href: "/dashboard/reports" },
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
      {isOpen && <div className="fixed inset-0 bg-black/50 z-40 lg:hidden animate-fade-in" onClick={onClose} />}

      {/* Sidebar */}
      <div
        className={`
        fixed left-0 top-0 h-full w-64 bg-sidebar border-r border-sidebar-border z-50 transform transition-transform duration-300 ease-in-out
        ${isOpen ? "translate-x-0" : "-translate-x-full"}
        lg:translate-x-0 lg:static lg:z-auto
      `}
      >
        <div className="p-6 animate-slide-in-left">
          <h2 className="text-xl font-bold text-sidebar-foreground">Expense Tracker</h2>
        </div>

        <nav className="px-4 space-y-2">
          {menuItems.map((item, index) => (
            <Button
              key={index}
              variant={item.active ? "default" : "ghost"}
              className={`w-full justify-start gap-3 transition-all duration-200 hover-lift animate-slide-in-left ${
                item.active
                  ? "bg-sidebar-primary text-sidebar-primary-foreground hover:bg-sidebar-primary/90"
                  : "text-sidebar-foreground hover:bg-sidebar-accent hover:text-sidebar-accent-foreground"
              }`}
              style={{ animationDelay: `${index * 0.1}s` }}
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

export default function ReportsPage() {
  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [selectedPeriod, setSelectedPeriod] = useState("current-month")
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [expenseData, setExpenseData] = useState<any[]>([])
  const [summaryData, setSummaryData] = useState<any>(null)
  const router = useRouter()

  useEffect(() => {
    const fetchReportsData = async () => {
      try {
        setLoading(true)
        setError(null)

        // Check if user is authenticated
        if (!auth.isAuthenticated()) {
          router.push("/")
          return
        }

        // Fetch expenses and summary data
        const [expensesResponse, summaryResponse] = await Promise.all([expenses.getAll(), expenses.getSummary()])

        if (expensesResponse.success) {
          setExpenseData(expensesResponse.data?.expenses || [])
        } else {
          setError(expensesResponse.message || "Failed to fetch expenses")
        }

        if (summaryResponse.success) {
          setSummaryData(summaryResponse.data)
        }
      } catch (err) {
        setError("Failed to load reports data")
        console.error("Reports data fetch error:", err)
      } finally {
        setLoading(false)
      }
    }

    fetchReportsData()
  }, [router, selectedPeriod])

  // Process data for charts
  const processChartData = () => {
    if (!expenseData.length) {
      return {
        categoryData: [],
        monthlyTrend: [],
        dailySpending: [],
        totalSpent: 0,
      }
    }

    // Category data from summary or calculate from expenses
    const categoryBreakdown = summaryData?.category_breakdown || {}
    const categoryData = Object.entries(categoryBreakdown).map(([name, amount], index) => ({
      name,
      amount: amount as number,
      color: `hsl(var(--chart-${(index % 4) + 1}))`,
    }))

    // Calculate total spent
    const totalSpent = categoryData.reduce((sum, item) => sum + item.amount, 0)

    // Monthly trend - group expenses by month
    const monthlyExpenses: { [key: string]: number } = {}
    expenseData.forEach((expense) => {
      const date = new Date(expense.date)
      const monthKey = date.toLocaleDateString("en-US", { month: "short" })
      monthlyExpenses[monthKey] = (monthlyExpenses[monthKey] || 0) + expense.amount
    })

    const monthlyTrend = Object.entries(monthlyExpenses).map(([month, amount]) => ({
      month,
      amount,
    }))

    // Daily spending pattern - group by day of week
    const dailyExpenses: { [key: string]: number } = {}
    const dayNames = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]

    expenseData.forEach((expense) => {
      const date = new Date(expense.date)
      const dayName = dayNames[date.getDay()]
      dailyExpenses[dayName] = (dailyExpenses[dayName] || 0) + expense.amount
    })

    const dailySpending = dayNames.map((day) => ({
      day,
      amount: dailyExpenses[day] || 0,
    }))

    return {
      categoryData,
      monthlyTrend,
      dailySpending,
      totalSpent,
    }
  }

  const { categoryData, monthlyTrend, dailySpending, totalSpent } = processChartData()

  const chartConfig = {
    food: {
      label: "Food",
      color: "hsl(var(--chart-1))",
    },
    travel: {
      label: "Travel",
      color: "hsl(var(--chart-2))",
    },
    shopping: {
      label: "Shopping",
      color: "hsl(var(--chart-3))",
    },
    other: {
      label: "Other",
      color: "hsl(var(--chart-4))",
    },
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="lg:ml-64">
          <Navbar onMenuClick={() => setSidebarOpen(true)} title="Reports" showBackButton={true} backUrl="/dashboard" />
          <main className="p-4 lg:p-6 flex items-center justify-center min-h-[60vh]">
            <div className="flex items-center gap-3 animate-bounce-in">
              <div className="relative">
                <Loader2 className="w-8 h-8 animate-spin text-primary" />
                <div className="absolute inset-0 w-8 h-8 animate-ping bg-primary/20 rounded-full"></div>
              </div>
              <span className="text-lg font-medium loading-dots">Loading reports</span>
            </div>
          </main>
        </div>
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20">
        <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />
        <div className="lg:ml-64">
          <Navbar onMenuClick={() => setSidebarOpen(true)} title="Reports" showBackButton={true} backUrl="/dashboard" />
          <main className="p-4 lg:p-6 flex items-center justify-center min-h-[60vh]">
            <div className="text-center animate-scale-in">
              <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto mb-4 animate-wiggle">
                <span className="text-2xl">⚠️</span>
              </div>
              <p className="text-destructive mb-4 text-lg font-medium">{error}</p>
              <Button onClick={() => window.location.reload()} className="button-press hover-lift">
                Try Again
              </Button>
            </div>
          </main>
        </div>
      </div>
    )
  }

  const topCategory =
    categoryData.length > 0
      ? categoryData.reduce((prev, current) => (prev.amount > current.amount ? prev : current))
      : null
  const avgDaily = expenseData.length > 0 ? totalSpent / new Date().getDate() : 0

  return (
    <div className="min-h-screen bg-gradient-to-br from-background via-background to-muted/20 page-transition">
      <Sidebar isOpen={sidebarOpen} onClose={() => setSidebarOpen(false)} />

      <div className="lg:ml-64 transition-all duration-300">
        <Navbar onMenuClick={() => setSidebarOpen(true)} title="Reports" showBackButton={true} backUrl="/dashboard" />

        <main className="p-4 lg:p-8 xl:p-10 space-y-8 max-w-7xl mx-auto">
          {/* Header Section */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 animate-fade-in">
            <div>
              <h1 className="text-3xl lg:text-4xl font-bold text-foreground mb-3 hidden lg:block">
                Expense Reports
                <Sparkles className="inline-block w-8 h-8 ml-2 text-primary animate-float" />
              </h1>
              <p className="text-muted-foreground text-lg">Analyze your spending patterns and trends</p>
            </div>
            <div className="flex items-center gap-3 animate-slide-in-right">
              <Select value={selectedPeriod} onValueChange={setSelectedPeriod}>
                <SelectTrigger className="w-[180px] hover-lift transition-all duration-200">
                  <Filter className="w-4 h-4 mr-2" />
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="current-month">Current Month</SelectItem>
                  <SelectItem value="last-month">Last Month</SelectItem>
                  <SelectItem value="last-3-months">Last 3 Months</SelectItem>
                  <SelectItem value="year-to-date">Year to Date</SelectItem>
                </SelectContent>
              </Select>
              <Button
                variant="outline"
                size="sm"
                className="hidden sm:flex items-center gap-2 hover-lift button-press bg-transparent"
              >
                <Download className="w-4 h-4" />
                Export
              </Button>
            </div>
          </div>

          {/* Summary Cards */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 lg:gap-6">
            <Card className="interactive-card hover-glow animate-slide-up" style={{ animationDelay: "0.1s" }}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Total Expenses</CardTitle>
                <div className="w-8 h-8 bg-primary/10 rounded-full flex items-center justify-center animate-pulse-slow">
                  <span className="text-primary font-bold text-sm">₹</span>
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl lg:text-3xl font-bold animate-scale-in">₹{totalSpent.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">
                  {expenseData.length} transaction{expenseData.length !== 1 ? "s" : ""}
                </p>
              </CardContent>
            </Card>

            <Card className="interactive-card hover-glow animate-slide-up" style={{ animationDelay: "0.2s" }}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Average Daily</CardTitle>
                <div className="w-8 h-8 bg-blue-100 rounded-full flex items-center justify-center animate-heartbeat">
                  <BarChart3 className="h-4 w-4 text-blue-600" />
                </div>
              </CardHeader>
              <CardContent>
                <div className="text-2xl lg:text-3xl font-bold animate-scale-in">₹{avgDaily.toFixed(2)}</div>
                <p className="text-xs text-muted-foreground">Based on {new Date().getDate()} days</p>
              </CardContent>
            </Card>

            <Card className="interactive-card hover-glow animate-slide-up" style={{ animationDelay: "0.3s" }}>
              <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                <CardTitle className="text-sm font-medium">Top Category</CardTitle>
                <div className="w-3 h-3 rounded-full bg-chart-1 animate-glow" />
              </CardHeader>
              <CardContent>
                <div className="text-2xl lg:text-3xl font-bold animate-scale-in">{topCategory?.name || "None"}</div>
                <p className="text-xs text-muted-foreground">
                  {topCategory
                    ? `${((topCategory.amount / totalSpent) * 100).toFixed(1)}% of total spending`
                    : "No expenses yet"}
                </p>
              </CardContent>
            </Card>
          </div>

          {/* Charts Section */}
          {categoryData.length > 0 ? (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
                {/* Bar Chart */}
                <Card className="interactive-card chart-enter animate-slide-up" style={{ animationDelay: "0.4s" }}>
                  <CardHeader>
                    <CardTitle className="text-xl">Expenses by Category</CardTitle>
                    <CardDescription>Breakdown of your spending across different categories</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={categoryData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                          <XAxis dataKey="name" className="text-xs fill-muted-foreground" tick={{ fontSize: 12 }} />
                          <YAxis
                            className="text-xs fill-muted-foreground"
                            tick={{ fontSize: 12 }}
                            tickFormatter={(value) => `₹${value}`}
                          />
                          <ChartTooltip
                            content={<ChartTooltipContent />}
                            formatter={(value) => [`₹${value}`, "Amount"]}
                          />
                          <Bar
                            dataKey="amount"
                            fill="hsl(var(--primary))"
                            radius={[4, 4, 0, 0]}
                            className="transition-all duration-300 hover:opacity-80"
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>

                {/* Pie Chart */}
                <Card className="interactive-card chart-enter animate-slide-up" style={{ animationDelay: "0.5s" }}>
                  <CardHeader>
                    <CardTitle className="text-xl">Category Distribution</CardTitle>
                    <CardDescription>Percentage breakdown of your expenses</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-[300px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={categoryData}
                            cx="50%"
                            cy="50%"
                            innerRadius={60}
                            outerRadius={100}
                            paddingAngle={2}
                            dataKey="amount"
                          >
                            {categoryData.map((entry, index) => (
                              <Cell key={`cell-${index}`} fill={entry.color} />
                            ))}
                          </Pie>
                          <ChartTooltip
                            content={<ChartTooltipContent />}
                            formatter={(value, name) => [
                              `₹${value} (${((value / totalSpent) * 100).toFixed(1)}%)`,
                              name,
                            ]}
                          />
                        </PieChart>
                      </ResponsiveContainer>
                    </ChartContainer>

                    {/* Legend */}
                    <div className="grid grid-cols-2 gap-2 mt-4">
                      {categoryData.map((item, index) => (
                        <div
                          key={index}
                          className="flex items-center gap-2 p-2 rounded-lg hover:bg-muted/50 transition-colors duration-200 animate-slide-in-left"
                          style={{ animationDelay: `${0.6 + index * 0.1}s` }}
                        >
                          <div
                            className="w-3 h-3 rounded-full animate-pulse-slow"
                            style={{ backgroundColor: item.color }}
                          />
                          <span className="text-sm font-medium">{item.name}</span>
                          <span className="text-sm text-muted-foreground ml-auto">
                            {((item.amount / totalSpent) * 100).toFixed(1)}%
                          </span>
                        </div>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              </div>

              {/* Trend Charts */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
                {/* Monthly Trend */}
                {monthlyTrend.length > 0 && (
                  <Card className="interactive-card chart-enter animate-slide-up" style={{ animationDelay: "0.7s" }}>
                    <CardHeader>
                      <CardTitle className="text-xl">Monthly Spending Trend</CardTitle>
                      <CardDescription>Your spending pattern over time</CardDescription>
                    </CardHeader>
                    <CardContent>
                      <ChartContainer config={chartConfig} className="h-[250px]">
                        <ResponsiveContainer width="100%" height="100%">
                          <LineChart data={monthlyTrend} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                            <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                            <XAxis dataKey="month" className="text-xs fill-muted-foreground" tick={{ fontSize: 12 }} />
                            <YAxis
                              className="text-xs fill-muted-foreground"
                              tick={{ fontSize: 12 }}
                              tickFormatter={(value) => `₹${value}`}
                            />
                            <ChartTooltip
                              content={<ChartTooltipContent />}
                              formatter={(value) => [`₹${value}`, "Amount"]}
                            />
                            <Line
                              type="monotone"
                              dataKey="amount"
                              stroke="hsl(var(--primary))"
                              strokeWidth={3}
                              dot={{ fill: "hsl(var(--primary))", strokeWidth: 2, r: 4 }}
                              activeDot={{ r: 6, stroke: "hsl(var(--primary))", strokeWidth: 2 }}
                            />
                          </LineChart>
                        </ResponsiveContainer>
                      </ChartContainer>
                    </CardContent>
                  </Card>
                )}

                {/* Weekly Spending */}
                <Card className="interactive-card chart-enter animate-slide-up" style={{ animationDelay: "0.8s" }}>
                  <CardHeader>
                    <CardTitle className="text-xl">Weekly Spending Pattern</CardTitle>
                    <CardDescription>Average daily spending by day of the week</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <ChartContainer config={chartConfig} className="h-[250px]">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dailySpending} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                          <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                          <XAxis dataKey="day" className="text-xs fill-muted-foreground" tick={{ fontSize: 12 }} />
                          <YAxis
                            className="text-xs fill-muted-foreground"
                            tick={{ fontSize: 12 }}
                            tickFormatter={(value) => `₹${value}`}
                          />
                          <ChartTooltip
                            content={<ChartTooltipContent />}
                            formatter={(value) => [`₹${value}`, "Amount"]}
                          />
                          <Bar
                            dataKey="amount"
                            fill="hsl(var(--accent))"
                            radius={[4, 4, 0, 0]}
                            className="transition-all duration-300 hover:opacity-80"
                          />
                        </BarChart>
                      </ResponsiveContainer>
                    </ChartContainer>
                  </CardContent>
                </Card>
              </div>
            </>
          ) : (
            <Card className="animate-bounce-in">
              <CardContent className="flex items-center justify-center py-12">
                <div className="text-center">
                  <div className="w-16 h-16 bg-muted rounded-full flex items-center justify-center mx-auto mb-4 animate-float">
                    <BarChart3 className="w-8 h-8 text-muted-foreground" />
                  </div>
                  <h3 className="text-lg font-medium text-foreground mb-2">No Expense Data</h3>
                  <p className="text-muted-foreground mb-4">
                    Start adding expenses to see your spending reports and analytics.
                  </p>
                  <Button
                    onClick={() => router.push("/dashboard/add-expense")}
                    className="button-press hover-lift hover-glow"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Expense
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}
        </main>
      </div>
    </div>
  )
}
