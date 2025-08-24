export interface LoginCredentials {
  email: string
  password: string
}

export interface RegisterCredentials {
  name?: string
  email: string
  password: string
}

export interface ApiResponse<T = any> {
  success: boolean
  data?: T
  message?: string
  error?: string
}

export interface User {
  id: number
  email: string
  name?: string
}

export interface Expense {
  id: number
  amount: number
  category: string
  date: string
  notes: string
  created_at: string
}

const API_BASE_URL = "http://localhost:5000/api" // Keep for reference, but won't be used

// Mock data storage using localStorage
const STORAGE_KEYS = {
  USERS: "expense_tracker_users",
  EXPENSES: "expense_tracker_expenses",
  CURRENT_USER: "expense_tracker_current_user",
}

// Initialize mock data
const initializeMockData = () => {
  if (typeof window === "undefined") return

  // Initialize users if not exists
  if (!localStorage.getItem(STORAGE_KEYS.USERS)) {
    localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify([]))
  }

  // Initialize expenses if not exists
  if (!localStorage.getItem(STORAGE_KEYS.EXPENSES)) {
    const sampleExpenses = [
      {
        id: 1,
        user_id: 1,
        amount: 25.5,
        category: "Food",
        date: "2024-01-15",
        notes: "Lunch at cafe",
        created_at: "2024-01-15T12:30:00Z",
      },
      {
        id: 2,
        user_id: 1,
        amount: 120.0,
        category: "Shopping",
        date: "2024-01-14",
        notes: "Groceries",
        created_at: "2024-01-14T18:45:00Z",
      },
      {
        id: 3,
        user_id: 1,
        amount: 45.0,
        category: "Travel",
        date: "2024-01-13",
        notes: "Gas for car",
        created_at: "2024-01-13T09:15:00Z",
      },
    ]
    localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(sampleExpenses))
  }
}

// Mock API delay to simulate network requests
const mockDelay = (ms = 500) => new Promise((resolve) => setTimeout(resolve, ms))

const getToken = (): string | null => {
  if (typeof window !== "undefined") {
    return localStorage.getItem("auth_token")
  }
  return null
}

const setToken = (token: string): void => {
  if (typeof window !== "undefined") {
    localStorage.setItem("auth_token", token)
  }
}

const removeToken = (): void => {
  if (typeof window !== "undefined") {
    localStorage.removeItem("auth_token")
  }
}

async function apiRequest<T>(endpoint: string, options: RequestInit = {}): Promise<ApiResponse<T>> {
  try {
    await mockDelay(300) // Simulate network delay

    // Parse the endpoint and method to determine mock response
    const method = options.method || "GET"
    const body = options.body ? JSON.parse(options.body as string) : null

    console.log(`[v0] Mock API call: ${method} ${endpoint}`, body)

    // Route to appropriate mock handler
    if (endpoint === "/login" && method === "POST") {
      return mockLogin(body) as Promise<ApiResponse<T>>
    } else if (endpoint === "/register" && method === "POST") {
      return mockRegister(body) as Promise<ApiResponse<T>>
    } else if (endpoint === "/add-expense" && method === "POST") {
      return mockAddExpense(body) as Promise<ApiResponse<T>>
    } else if (endpoint === "/get-expenses" && method === "GET") {
      return mockGetExpenses() as Promise<ApiResponse<T>>
    } else if (endpoint === "/summary" && method === "GET") {
      return mockGetSummary() as Promise<ApiResponse<T>>
    }

    return {
      success: false,
      message: "Endpoint not found",
      error: "Not found",
    }
  } catch (error) {
    console.error("[v0] Mock API request failed:", error)
    return {
      success: false,
      message: "Network error occurred",
      error: error instanceof Error ? error.message : "Unknown error",
    }
  }
}

// Mock API handlers
const mockLogin = async (credentials: LoginCredentials): Promise<ApiResponse> => {
  initializeMockData()

  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]")
  const user = users.find((u: any) => u.email === credentials.email)

  if (!user) {
    return {
      success: false,
      message: "User not found",
      error: "Invalid credentials",
    }
  }

  if (user.password !== credentials.password) {
    return {
      success: false,
      message: "Invalid password",
      error: "Invalid credentials",
    }
  }

  // Store current user
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(user))

  return {
    success: true,
    data: {
      access_token: `mock_token_${user.id}_${Date.now()}`,
      user: { id: user.id, email: user.email, name: user.name },
    },
    message: "Login successful",
  }
}

const mockRegister = async (credentials: RegisterCredentials): Promise<ApiResponse> => {
  initializeMockData()

  const users = JSON.parse(localStorage.getItem(STORAGE_KEYS.USERS) || "[]")

  // Check if user already exists
  if (users.find((u: any) => u.email === credentials.email)) {
    return {
      success: false,
      message: "User already exists",
      error: "Email already registered",
    }
  }

  // Create new user
  const newUser = {
    id: users.length + 1,
    email: credentials.email,
    name: credentials.name || credentials.email.split("@")[0],
    password: credentials.password,
    created_at: new Date().toISOString(),
  }

  users.push(newUser)
  localStorage.setItem(STORAGE_KEYS.USERS, JSON.stringify(users))
  localStorage.setItem(STORAGE_KEYS.CURRENT_USER, JSON.stringify(newUser))

  return {
    success: true,
    data: {
      access_token: `mock_token_${newUser.id}_${Date.now()}`,
      user: { id: newUser.id, email: newUser.email, name: newUser.name },
    },
    message: "Registration successful",
  }
}

const mockAddExpense = async (expenseData: any): Promise<ApiResponse> => {
  const currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || "null")

  if (!currentUser) {
    return {
      success: false,
      message: "User not authenticated",
      error: "Authentication required",
    }
  }

  const expenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.EXPENSES) || "[]")

  const newExpense = {
    id: expenses.length + 1,
    user_id: currentUser.id,
    amount: Number.parseFloat(expenseData.amount),
    category: expenseData.category,
    date: expenseData.date,
    notes: expenseData.notes || "",
    created_at: new Date().toISOString(),
  }

  expenses.push(newExpense)
  localStorage.setItem(STORAGE_KEYS.EXPENSES, JSON.stringify(expenses))

  return {
    success: true,
    data: { expense: newExpense },
    message: "Expense added successfully",
  }
}

const mockGetExpenses = async (): Promise<ApiResponse> => {
  const currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || "null")

  if (!currentUser) {
    return {
      success: false,
      message: "User not authenticated",
      error: "Authentication required",
    }
  }

  const allExpenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.EXPENSES) || "[]")
  const userExpenses = allExpenses.filter((expense: any) => expense.user_id === currentUser.id)

  return {
    success: true,
    data: { expenses: userExpenses },
    message: "Expenses retrieved successfully",
  }
}

const mockGetSummary = async (): Promise<ApiResponse> => {
  const currentUser = JSON.parse(localStorage.getItem(STORAGE_KEYS.CURRENT_USER) || "null")

  if (!currentUser) {
    return {
      success: false,
      message: "User not authenticated",
      error: "Authentication required",
    }
  }

  const allExpenses = JSON.parse(localStorage.getItem(STORAGE_KEYS.EXPENSES) || "[]")
  const userExpenses = allExpenses.filter((expense: any) => expense.user_id === currentUser.id)

  // Calculate summary
  const totalExpenses = userExpenses.reduce((sum: number, expense: any) => sum + expense.amount, 0)
  const income = 5000 // Mock income
  const balance = income - totalExpenses

  // Category breakdown
  const categoryBreakdown: Record<string, number> = {}
  userExpenses.forEach((expense: any) => {
    categoryBreakdown[expense.category] = (categoryBreakdown[expense.category] || 0) + expense.amount
  })

  return {
    success: true,
    data: {
      balance,
      income,
      expenses: totalExpenses,
      category_breakdown: categoryBreakdown,
      month: new Date().toLocaleDateString("en-US", { month: "long", year: "numeric" }),
    },
    message: "Summary retrieved successfully",
  }
}

export const auth = {
  async login(credentials: LoginCredentials): Promise<ApiResponse> {
    try {
      const response = await apiRequest("/login", {
        method: "POST",
        body: JSON.stringify(credentials),
      })

      if (response.success && response.data?.access_token) {
        setToken(response.data.access_token)
      }

      return response
    } catch (error) {
      return {
        success: false,
        message: "Login failed. Please try again.",
      }
    }
  },

  async register(credentials: RegisterCredentials): Promise<ApiResponse> {
    try {
      const response = await apiRequest("/register", {
        method: "POST",
        body: JSON.stringify(credentials),
      })

      if (response.success && response.data?.access_token) {
        setToken(response.data.access_token)
      }

      return response
    } catch (error) {
      return {
        success: false,
        message: "Registration failed. Please try again.",
      }
    }
  },

  logout(): void {
    removeToken()
  },

  isAuthenticated(): boolean {
    return getToken() !== null
  },
}

export const expenses = {
  async create(expenseData: {
    amount: number
    category: string
    date: string
    notes?: string
  }): Promise<ApiResponse> {
    try {
      const response = await apiRequest("/add-expense", {
        method: "POST",
        body: JSON.stringify(expenseData),
      })
      return response
    } catch (error) {
      return {
        success: false,
        message: "Failed to save expense. Please try again.",
      }
    }
  },

  async getAll(month?: number, year?: number): Promise<ApiResponse<{ expenses: Expense[] }>> {
    try {
      let endpoint = "/get-expenses"
      if (month && year) {
        endpoint += `?month=${month}&year=${year}`
      }

      const response = await apiRequest<{ expenses: Expense[] }>(endpoint, {
        method: "GET",
      })
      return response
    } catch (error) {
      return {
        success: false,
        message: "Failed to fetch expenses. Please try again.",
      }
    }
  },

  async getSummary(): Promise<
    ApiResponse<{
      balance: number
      income: number
      expenses: number
      category_breakdown: Record<string, number>
      month: string
    }>
  > {
    try {
      const response = await apiRequest("/summary", {
        method: "GET",
      })
      return response
    } catch (error) {
      return {
        success: false,
        message: "Failed to fetch summary. Please try again.",
      }
    }
  },
}

export const healthCheck = async (): Promise<boolean> => {
  try {
    const response = await fetch(`${API_BASE_URL}/health`)
    return response.ok
  } catch (error) {
    console.error("Backend health check failed:", error)
    return false
  }
}
