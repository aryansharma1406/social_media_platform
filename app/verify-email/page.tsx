"use client"

import type React from "react"

import { useState, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { useAuth } from "@/lib/auth-context"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import Link from "next/link"

export default function VerifyEmailPage() {
  const [code, setCode] = useState("")
  const [error, setError] = useState("")
  const [success, setSuccess] = useState(false)
  const [isLoading, setIsLoading] = useState(false)
  const [isResending, setIsResending] = useState(false)
  const [otpCode, setOtpCode] = useState<string | null>(null)
  const { verifyEmail, resendVerificationCode } = useAuth()
  const router = useRouter()
  const searchParams = useSearchParams()
  const email = searchParams.get("email") || ""

  useEffect(() => {
    if (!email) {
      router.push("/signup")
    } else {
      // Retrieve OTP code from localStorage for development
      const storedCode = localStorage.getItem(`verificationCode_${email.toLowerCase().trim()}`)
      if (storedCode) {
        setOtpCode(storedCode)
      }
    }
  }, [email, router])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    
    if (code.length !== 6) {
      setError("Verification code must be 6 digits")
      return
    }

    setIsLoading(true)

    const result = await verifyEmail(email, code)

    if (result) {
      setSuccess(true)
      setTimeout(() => {
        router.push("/feed")
      }, 2000)
    } else {
      setError("Invalid or expired verification code. Please try again.")
    }

    setIsLoading(false)
  }

  const handleResend = async () => {
    setError("")
    setIsResending(true)

    const result = await resendVerificationCode(email)

    if (result) {
      setSuccess(true)
      setError("")
      // Retrieve new OTP code
      const newCode = localStorage.getItem(`verificationCode_${email.toLowerCase().trim()}`)
      if (newCode) {
        setOtpCode(newCode)
      }
      // Show success message temporarily
      setTimeout(() => {
        setSuccess(false)
      }, 3000)
    } else {
      setError("Failed to resend verification code. Please try again.")
    }

    setIsResending(false)
  }

  if (!email) {
    return null
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-background via-muted/30 to-background p-4">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-1">
          <CardTitle className="text-3xl font-bold text-center">Verify your email</CardTitle>
          <CardDescription className="text-center">
            We've sent a 6-digit verification code to <br />
            <span className="font-medium">{email}</span>
          </CardDescription>
          {otpCode && (
            <div className="mt-4 p-4 bg-muted/50 rounded-lg border-2 border-dashed border-primary/50">
              <p className="text-xs text-muted-foreground text-center mb-2">
                Development Mode - Your verification code:
              </p>
              <p className="text-3xl font-bold text-center text-primary font-mono tracking-widest">
                {otpCode}
              </p>
              <p className="text-xs text-muted-foreground text-center mt-2">
                (This will be sent via email in production)
              </p>
            </div>
          )}
        </CardHeader>
        <form onSubmit={handleSubmit}>
          <CardContent className="space-y-4">
            {error && !success && (
              <div className="rounded-lg bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
            )}
            {success && (
              <div className="rounded-lg bg-green-500/10 p-3 text-sm text-green-600 dark:text-green-400">
                {code ? "Email verified successfully! Redirecting..." : "Verification code sent! Check your email."}
              </div>
            )}
            <div className="space-y-2">
              <Label htmlFor="code">Verification Code</Label>
              <Input
                id="code"
                type="text"
                placeholder="000000"
                value={code}
                onChange={(e) => {
                  const value = e.target.value.replace(/\D/g, "").slice(0, 6)
                  setCode(value)
                }}
                maxLength={6}
                className="text-center text-2xl tracking-widest font-mono"
                required
                autoFocus
              />
              <p className="text-xs text-muted-foreground text-center">
                Enter the 6-digit code sent to your email
              </p>
            </div>
          </CardContent>
          <CardFooter className="flex flex-col gap-4">
            <Button type="submit" className="w-full" disabled={isLoading || success}>
              {isLoading ? "Verifying..." : success ? "Verified!" : "Verify Email"}
            </Button>
            <div className="flex flex-col gap-2 w-full">
              <Button
                type="button"
                variant="outline"
                className="w-full"
                onClick={handleResend}
                disabled={isResending || success}
              >
                {isResending ? "Sending..." : "Resend Code"}
              </Button>
              <p className="text-sm text-center text-muted-foreground">
                Didn't receive the code?{" "}
                <button
                  type="button"
                  onClick={handleResend}
                  className="text-primary hover:underline font-medium"
                  disabled={isResending}
                >
                  Resend
                </button>
              </p>
            </div>
            <p className="text-sm text-center text-muted-foreground">
              <Link href="/signup" className="text-primary hover:underline font-medium">
                Back to sign up
              </Link>
            </p>
          </CardFooter>
        </form>
      </Card>
    </div>
  )
}

