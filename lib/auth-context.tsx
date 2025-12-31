"use client"

import type React from "react"

import { createContext, useContext, useEffect, useState } from "react"

interface User {
  id: string
  username: string
  email: string
  name: string
  bio?: string
  avatar?: string
  coverImage?: string
  verified?: boolean
  createdAt: string
  followers?: string[]
  following?: string[]
}

interface SignupResult {
  success: boolean
  needsVerification?: boolean
  error?: string
}

interface LoginResult {
  success: boolean
  needsVerification?: boolean
}

interface AuthContextType {
  user: User | null
  login: (email: string, password: string) => Promise<LoginResult>
  signup: (email: string, password: string, username: string, name: string) => Promise<SignupResult>
  logout: () => void
  updateUser: (updates: Partial<User>) => Promise<void>
  verifyEmail: (email: string, code: string) => Promise<boolean>
  resendVerificationCode: (email: string) => Promise<boolean>
  isLoading: boolean
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null)
  const [isLoading, setIsLoading] = useState(true)

  useEffect(() => {
    const storedUser = localStorage.getItem("currentUser")
    if (storedUser) {
      try {
        setUser(JSON.parse(storedUser))
      } catch (error) {
        console.error("Error parsing stored user:", error)
        localStorage.removeItem("currentUser")
      }
    }
    setIsLoading(false)
  }, [])

  const login = async (email: string, password: string): Promise<LoginResult> => {
    try {
      const users = JSON.parse(localStorage.getItem("users") || "[]")
      
      // Normalize email for comparison (case-insensitive)
      const normalizedEmail = email.toLowerCase().trim()
      
      // Find user with matching email and password
      const foundUser = users.find((u: any) => 
        u.email.toLowerCase().trim() === normalizedEmail && u.password === password
      )

      console.log("Login attempt:", { email: normalizedEmail, foundUser: !!foundUser })
      console.log("Total users in system:", users.length)

      if (foundUser) {
        // Check if email is verified (legacy users without emailVerified field are considered verified)
        if (foundUser.emailVerified === false) {
          return { success: false, needsVerification: true }
        }
        
        const { password: _, ...userWithoutPassword } = foundUser
        setUser(userWithoutPassword)
        localStorage.setItem("currentUser", JSON.stringify(userWithoutPassword))
        return { success: true }
      }
      
      return { success: false }
    } catch (error) {
      console.error("Login error:", error)
      return { success: false }
    }
  }

  const signup = async (email: string, password: string, username: string, name: string): Promise<SignupResult> => {
    try {
      const users = JSON.parse(localStorage.getItem("users") || "[]")

      // Normalize email and username for checking
      const normalizedEmail = email.toLowerCase().trim()
      const normalizedUsername = username.toLowerCase().trim()

      // Check if user already exists
      const existingUserByEmail = users.find((u: any) => 
        u.email.toLowerCase().trim() === normalizedEmail
      )
      
      const existingUserByUsername = users.find((u: any) => 
        u.username.toLowerCase().trim() === normalizedUsername
      )

      if (existingUserByEmail && existingUserByUsername) {
        return { success: false, error: "Email and username already exist" }
      } else if (existingUserByEmail) {
        return { success: false, error: "Email already exists" }
      } else if (existingUserByUsername) {
        return { success: false, error: "Username already exists" }
      }

      // Generate verification code (6 digits)
      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString()
      
      // Store verification code with expiration (10 minutes)
      const verificationData = {
        email: normalizedEmail,
        code: verificationCode,
        expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
      }
      
      const verificationCodes = JSON.parse(localStorage.getItem("verificationCodes") || "[]")
      // Remove any old codes for this email
      const filteredCodes = verificationCodes.filter((v: any) => v.email !== normalizedEmail)
      filteredCodes.push(verificationData)
      localStorage.setItem("verificationCodes", JSON.stringify(filteredCodes))
      
      // Also store the code separately for easy retrieval in development
      localStorage.setItem(`verificationCode_${normalizedEmail}`, verificationCode)

      const newUser = {
        id: Date.now().toString(),
        email: normalizedEmail,
        password: password, // Store password as-is for now
        username: normalizedUsername,
        name: name.trim(),
        bio: "",
        avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${normalizedUsername}`,
        coverImage: "",
        verified: false,
        emailVerified: false, // Track email verification status
        followers: [],
        following: [],
        createdAt: new Date().toISOString(),
      }

      users.push(newUser)
      localStorage.setItem("users", JSON.stringify(users))

      console.log("User created successfully:", { email: newUser.email, username: newUser.username })
      console.log("Verification code:", verificationCode) // In production, this would be sent via email
      console.log("Total users after signup:", users.length)

      // Don't automatically log in - require email verification first
      return { success: true, needsVerification: true }
    } catch (error) {
      console.error("Signup error:", error)
      return { success: false }
    }
  }

  const verifyEmail = async (email: string, code: string): Promise<boolean> => {
    try {
      const normalizedEmail = email.toLowerCase().trim()
      const verificationCodes = JSON.parse(localStorage.getItem("verificationCodes") || "[]")
      
      // Find valid verification code
      const verification = verificationCodes.find((v: any) => 
        v.email === normalizedEmail && 
        v.code === code && 
        v.expiresAt > Date.now()
      )

      if (!verification) {
        return false
      }

      // Update user's email verification status
      const users = JSON.parse(localStorage.getItem("users") || "[]")
      const updatedUsers = users.map((u: any) => {
        if (u.email === normalizedEmail) {
          return { ...u, emailVerified: true }
        }
        return u
      })
      localStorage.setItem("users", JSON.stringify(updatedUsers))

      // Remove used verification code
      const remainingCodes = verificationCodes.filter((v: any) => 
        !(v.email === normalizedEmail && v.code === code)
      )
      localStorage.setItem("verificationCodes", JSON.stringify(remainingCodes))
      
      // Remove the stored OTP code for development
      localStorage.removeItem(`verificationCode_${normalizedEmail}`)

      // Auto-login the user after verification
      const verifiedUser = updatedUsers.find((u: any) => u.email === normalizedEmail)
      if (verifiedUser) {
        const { password: _, ...userWithoutPassword } = verifiedUser
        setUser(userWithoutPassword)
        localStorage.setItem("currentUser", JSON.stringify(userWithoutPassword))
      }

      return true
    } catch (error) {
      console.error("Email verification error:", error)
      return false
    }
  }

  const resendVerificationCode = async (email: string): Promise<boolean> => {
    try {
      const normalizedEmail = email.toLowerCase().trim()
      const users = JSON.parse(localStorage.getItem("users") || "[]")
      
      // Check if user exists
      const user = users.find((u: any) => u.email === normalizedEmail)
      if (!user || user.emailVerified) {
        return false
      }

      // Generate new verification code
      const verificationCode = Math.floor(100000 + Math.random() * 900000).toString()
      
      // Remove old codes for this email
      const verificationCodes = JSON.parse(localStorage.getItem("verificationCodes") || "[]")
      const filteredCodes = verificationCodes.filter((v: any) => v.email !== normalizedEmail)
      
      // Add new code
      filteredCodes.push({
        email: normalizedEmail,
        code: verificationCode,
        expiresAt: Date.now() + 10 * 60 * 1000, // 10 minutes
      })
      
      localStorage.setItem("verificationCodes", JSON.stringify(filteredCodes))
      // Also store the code separately for easy retrieval in development
      localStorage.setItem(`verificationCode_${normalizedEmail}`, verificationCode)
      console.log("New verification code:", verificationCode) // In production, this would be sent via email
      
      return true
    } catch (error) {
      console.error("Resend verification code error:", error)
      return false
    }
  }

  const updateUser = async (updates: Partial<User>) => {
    if (!user) throw new Error("No user logged in")

    try {
      const users = JSON.parse(localStorage.getItem("users") || "[]")
      const updatedUsers = users.map((u: any) => {
        if (u.id === user.id) {
          return { ...u, ...updates }
        }
        return u
      })
      
      localStorage.setItem("users", JSON.stringify(updatedUsers))
      
      const updatedUser = { ...user, ...updates }
      setUser(updatedUser)
      localStorage.setItem("currentUser", JSON.stringify(updatedUser))
    } catch (error) {
      console.error("Error updating user:", error)
      throw new Error("Failed to update user profile")
    }
  }

  const logout = () => {
    setUser(null)
    localStorage.removeItem("currentUser")
  }

  return (
    <AuthContext.Provider value={{ user, login, signup, logout, updateUser, verifyEmail, resendVerificationCode, isLoading }}>
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error("useAuth must be used within an AuthProvider")
  }
  return context
}