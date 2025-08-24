"use client"
import { useState } from "react"
import { useRouter, usePathname } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Menu,
  Calendar,
  ArrowLeft,
  User,
  Settings,
  LogOut,
  Bell,
  Search,
  Plus,
  BarChart3,
  Home,
  ChevronRight,
} from "lucide-react"
import { auth } from "@/lib/api"

interface NavbarProps {
  onMenuClick: () => void
  title?: string
  showBackButton?: boolean
  backUrl?: string
}

const Breadcrumb = ({ pathname }: { pathname: string }) => {
  const getBreadcrumbs = (path: string) => {
    const segments = path.split("/").filter(Boolean)
    const breadcrumbs = [{ label: "Home", href: "/dashboard", icon: Home }]

    if (segments.includes("add-expense")) {
      breadcrumbs.push({ label: "Add Expense", href: "/dashboard/add-expense", icon: Plus })
    } else if (segments.includes("reports")) {
      breadcrumbs.push({ label: "Reports", href: "/dashboard/reports", icon: BarChart3 })
    }

    return breadcrumbs
  }

  const breadcrumbs = getBreadcrumbs(pathname)
  const router = useRouter()

  if (breadcrumbs.length <= 1) return null

  return (
    <div className="hidden lg:flex items-center gap-2 text-sm text-muted-foreground">
      {breadcrumbs.map((crumb, index) => (
        <div key={crumb.href} className="flex items-center gap-2">
          {index > 0 && <ChevronRight className="w-4 h-4" />}
          <Button
            variant="ghost"
            size="sm"
            className="h-auto p-1 text-muted-foreground hover:text-foreground transition-colors"
            onClick={() => router.push(crumb.href)}
          >
            <crumb.icon className="w-4 h-4 mr-1" />
            {crumb.label}
          </Button>
        </div>
      ))}
    </div>
  )
}

export default function Navbar({ onMenuClick, title, showBackButton = false, backUrl = "/dashboard" }: NavbarProps) {
  const router = useRouter()
  const pathname = usePathname()
  const [notifications] = useState(3) // Mock notification count

  const currentMonth = new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" })
  const userName = "Prashanth Gouda" // This would come from user context
  const userInitials = userName
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()

  const handleLogout = () => {
    auth.logout()
    router.push("/")
  }

  const quickActions = [
    { label: "Add Expense", icon: Plus, href: "/dashboard/add-expense", color: "text-green-600" },
    { label: "View Reports", icon: BarChart3, href: "/dashboard/reports", color: "text-blue-600" },
    { label: "Dashboard", icon: Home, href: "/dashboard", color: "text-purple-600" },
  ]

  return (
    <header className="bg-background/95 backdrop-blur-sm border-b border-border px-4 py-3 lg:px-8 sticky top-0 z-30 transition-all duration-200 shadow-sm">
      <div className="flex items-center justify-between max-w-7xl mx-auto">
        {/* Left Section */}
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="sm"
            className="lg:hidden hover:bg-accent transition-colors duration-200"
            onClick={onMenuClick}
          >
            <Menu className="w-5 h-5" />
          </Button>

          {showBackButton && (
            <Button
              variant="ghost"
              size="sm"
              className="hidden lg:flex items-center gap-2 hover:bg-accent transition-colors duration-200"
              onClick={() => router.push(backUrl)}
            >
              <ArrowLeft className="w-4 h-4" />
              Back
            </Button>
          )}

          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-gradient-to-br from-primary to-accent rounded-lg flex items-center justify-center lg:hidden">
                <span className="text-primary-foreground font-bold text-sm">₹</span>
              </div>
              <h1 className="text-xl font-semibold text-foreground lg:text-2xl">
                {title || (pathname === "/dashboard" ? "Financial Dashboard" : "Expense Tracker")}
              </h1>
            </div>
            <Breadcrumb pathname={pathname} />
          </div>
        </div>

        {/* Right Section */}
        <div className="flex items-center gap-3">
          {/* Quick Actions - Desktop Only */}
          <div className="hidden xl:flex items-center gap-2">
            {quickActions
              .filter((action) => action.href !== pathname)
              .slice(0, 2)
              .map((action) => (
                <Button
                  key={action.href}
                  variant="ghost"
                  size="sm"
                  className="text-muted-foreground hover:text-foreground transition-colors duration-200"
                  onClick={() => router.push(action.href)}
                >
                  <action.icon className={`w-4 h-4 mr-2 ${action.color}`} />
                  {action.label}
                </Button>
              ))}
          </div>

          {/* Search Button - Desktop Only */}
          <Button
            variant="ghost"
            size="sm"
            className="hidden lg:flex text-muted-foreground hover:text-foreground transition-colors duration-200"
          >
            <Search className="w-4 h-4" />
          </Button>

          {/* Notifications */}
          <Button
            variant="ghost"
            size="sm"
            className="relative text-muted-foreground hover:text-foreground transition-colors duration-200"
          >
            <Bell className="w-4 h-4" />
            {notifications > 0 && (
              <span className="absolute -top-1 -right-1 w-5 h-5 bg-red-500 text-white text-xs rounded-full flex items-center justify-center animate-pulse">
                {notifications}
              </span>
            )}
          </Button>

          {/* Current Month Badge */}
          <Badge
            variant="secondary"
            className="hidden sm:flex items-center gap-2 px-3 py-1 transition-all duration-200 hover:bg-secondary/80 cursor-pointer"
          >
            <Calendar className="w-4 h-4" />
            {currentMonth}
          </Badge>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="relative h-9 w-9 rounded-full bg-gradient-to-br from-primary to-accent hover:from-primary/90 hover:to-accent/90 transition-all duration-200 hover:scale-105"
              >
                <span className="text-sm font-medium text-primary-foreground">{userInitials}</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent className="w-56" align="end" forceMount>
              <DropdownMenuLabel className="font-normal">
                <div className="flex flex-col space-y-1">
                  <p className="text-sm font-medium leading-none">{userName}</p>
                  <p className="text-xs leading-none text-muted-foreground">goudaprashant2204@gmail.com</p>
                </div>
              </DropdownMenuLabel>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer transition-colors duration-200"
                onClick={() => router.push("/dashboard")}
              >
                <Home className="mr-2 h-4 w-4" />
                <span>Dashboard</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer transition-colors duration-200"
                onClick={() => router.push("/dashboard/add-expense")}
              >
                <Plus className="mr-2 h-4 w-4" />
                <span>Add Expense</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                className="cursor-pointer transition-colors duration-200"
                onClick={() => router.push("/dashboard/reports")}
              >
                <BarChart3 className="mr-2 h-4 w-4" />
                <span>Reports</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer transition-colors duration-200">
                <User className="mr-2 h-4 w-4" />
                <span>Profile</span>
              </DropdownMenuItem>
              <DropdownMenuItem className="cursor-pointer transition-colors duration-200">
                <Settings className="mr-2 h-4 w-4" />
                <span>Settings</span>
              </DropdownMenuItem>
              <DropdownMenuSeparator />
              <DropdownMenuItem
                className="cursor-pointer text-red-600 focus:text-red-600 transition-colors duration-200"
                onClick={handleLogout}
              >
                <LogOut className="mr-2 h-4 w-4" />
                <span>Log out</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </header>
  )
}
