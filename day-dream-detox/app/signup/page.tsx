"use client"

import { useState, useEffect } from "react"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Brain, CheckCircle, XCircle, Mail, ShieldCheck, RotateCcw } from "lucide-react"

function PasswordStrengthIndicator({ password }: { password: string }) {
  const hasLength = password.length >= 8
  const hasUpper = /[A-Z]/.test(password)
  const hasNumber = /[0-9]/.test(password)

  if (!password) return null

  return (
    <div className="space-y-1 mt-1">
      <p className="text-xs text-muted-foreground">Password must have:</p>
      <div className="flex items-center gap-1.5 text-xs">
        {hasLength ? <CheckCircle className="h-3 w-3 text-green-500" /> : <XCircle className="h-3 w-3 text-destructive" />}
        <span className={hasLength ? "text-green-600" : "text-destructive"}>At least 8 characters</span>
      </div>
      <div className="flex items-center gap-1.5 text-xs">
        {hasUpper ? <CheckCircle className="h-3 w-3 text-green-500" /> : <XCircle className="h-3 w-3 text-muted-foreground" />}
        <span className={hasUpper ? "text-green-600" : "text-muted-foreground"}>One uppercase letter (recommended)</span>
      </div>
      <div className="flex items-center gap-1.5 text-xs">
        {hasNumber ? <CheckCircle className="h-3 w-3 text-green-500" /> : <XCircle className="h-3 w-3 text-muted-foreground" />}
        <span className={hasNumber ? "text-green-600" : "text-muted-foreground"}>One number (recommended)</span>
      </div>
    </div>
  )
}

export default function SignupPage() {
  const router = useRouter()

  // Step 1 fields
  const [username, setUsername] = useState("")
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [confirmPassword, setConfirmPassword] = useState("")

  // Step 2 — OTP
  const [otp, setOtp] = useState("")
  const [step, setStep] = useState<"form" | "otp">("form")

  const [error, setError] = useState("")
  const [success, setSuccess] = useState("")
  const [loading, setLoading] = useState(false)

  // Resend cooldown
  const [resendCooldown, setResendCooldown] = useState(0)
  useEffect(() => {
    if (resendCooldown <= 0) return
    const t = setTimeout(() => setResendCooldown((c) => c - 1), 1000)
    return () => clearTimeout(t)
  }, [resendCooldown])

  // ── Step 1: validate & send OTP ──────────────────────────────────────────
  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")

    if (!email.toLowerCase().endsWith("@gmail.com")) {
      setError("Only @gmail.com email addresses are allowed")
      return
    }
    if (password.length < 8) {
      setError("Password must be at least 8 characters long")
      return
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match")
      return
    }

    setLoading(true)
    try {
      const res = await fetch("http://localhost:8000/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || "Failed to send OTP")
      setStep("otp")
      setResendCooldown(30)
      setSuccess(`A 6-digit verification code was sent to ${email}`)
    } catch (err: any) {
      setError(err.message || "Failed to send OTP. Is the backend running?")
    } finally {
      setLoading(false)
    }
  }

  // ── Resend OTP ────────────────────────────────────────────────────────────
  const handleResend = async () => {
    if (resendCooldown > 0) return
    setError("")
    setSuccess("")
    setLoading(true)
    try {
      const res = await fetch("http://localhost:8000/send-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.detail || "Failed to resend OTP")
      setResendCooldown(30)
      setSuccess("A new verification code was sent to your email.")
    } catch (err: any) {
      setError(err.message)
    } finally {
      setLoading(false)
    }
  }

  // ── Step 2: verify OTP then create account ────────────────────────────────
  const handleVerifyAndSignup = async (e: React.FormEvent) => {
    e.preventDefault()
    setError("")
    setSuccess("")

    if (otp.length !== 6) {
      setError("Please enter the 6-digit code from your email.")
      return
    }

    setLoading(true)
    try {
      // 1. Verify OTP
      const verifyRes = await fetch("http://localhost:8000/verify-otp", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp }),
      })
      const verifyData = await verifyRes.json()
      if (!verifyRes.ok) throw new Error(verifyData.detail || "OTP verification failed")

      // 2. Create account
      const signupRes = await fetch("http://localhost:8000/signup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, email, password }),
      })
      const signupData = await signupRes.json()
      if (!signupRes.ok) throw new Error(signupData.detail || "Signup failed")

      // 3. Auto-login
      localStorage.setItem("user", JSON.stringify({ username: signupData.username, email }))
      router.push("/dashboard")
    } catch (err: any) {
      setError(err.message || "Something went wrong.")
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-muted/30 px-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo */}
        <Link href="/" className="flex items-center justify-center gap-2">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-primary">
            <Brain className="h-6 w-6 text-primary-foreground" />
          </div>
          <span className="text-2xl font-semibold">Day Dream Detox</span>
        </Link>

        {/* ── STEP 1: Registration Form ───────────────────────────────────── */}
        {step === "form" && (
          <Card>
            <CardHeader className="space-y-1">
              <CardTitle className="text-2xl">Create an account</CardTitle>
              <CardDescription>Start your journey to mindful living today</CardDescription>
            </CardHeader>
            <form onSubmit={handleSendOtp}>
              <CardContent className="space-y-4">
                {error && (
                  <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="name">Full Name</Label>
                  <Input
                    id="name"
                    type="text"
                    placeholder="John Doe"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="email">Email</Label>
                  <Input
                    id="email"
                    type="email"
                    placeholder="you@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                  />
                  {email && !email.toLowerCase().endsWith("@gmail.com") && (
                    <p className="text-xs text-destructive mt-1">Only @gmail.com addresses are allowed</p>
                  )}
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <Input
                    id="password"
                    type="password"
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                  />
                  <PasswordStrengthIndicator password={password} />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm Password</Label>
                  <Input
                    id="confirm-password"
                    type="password"
                    placeholder="••••••••"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    required
                  />
                  {confirmPassword && confirmPassword !== password && (
                    <p className="text-xs text-destructive mt-1">Passwords do not match</p>
                  )}
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                <Button className="w-full" type="submit" disabled={loading}>
                  <Mail className="mr-2 h-4 w-4" />
                  {loading ? "Sending Code..." : "Send Verification Code"}
                </Button>
                <p className="text-center text-sm text-muted-foreground">
                  {"Already have an account? "}
                  <Link href="/login" className="text-primary hover:underline">
                    Sign in
                  </Link>
                </p>
              </CardFooter>
            </form>
          </Card>
        )}

        {/* ── STEP 2: OTP Verification ────────────────────────────────────── */}
        {step === "otp" && (
          <Card>
            <CardHeader className="space-y-1">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-6 w-6 text-primary" />
                <CardTitle className="text-2xl">Verify your email</CardTitle>
              </div>
              <CardDescription>
                We sent a 6-digit code to <span className="font-medium text-foreground">{email}</span>
              </CardDescription>
            </CardHeader>
            <form onSubmit={handleVerifyAndSignup}>
              <CardContent className="space-y-4">
                {error && (
                  <div className="rounded-md bg-destructive/10 p-3 text-sm text-destructive">{error}</div>
                )}
                {success && (
                  <div className="rounded-md bg-green-50 border border-green-200 p-3 text-sm text-green-700">
                    {success}
                  </div>
                )}
                <div className="space-y-2">
                  <Label htmlFor="otp">Verification Code</Label>
                  <Input
                    id="otp"
                    type="text"
                    inputMode="numeric"
                    placeholder="123456"
                    value={otp}
                    onChange={(e) => setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    className="text-center text-2xl tracking-[0.5em] font-mono"
                    maxLength={6}
                    required
                    autoFocus
                  />
                  <p className="text-xs text-muted-foreground text-center">
                    Check your inbox (and spam folder) for the code
                  </p>
                </div>
              </CardContent>
              <CardFooter className="flex flex-col gap-3">
                <Button className="w-full" type="submit" disabled={loading || otp.length !== 6}>
                  <ShieldCheck className="mr-2 h-4 w-4" />
                  {loading ? "Verifying..." : "Verify & Create Account"}
                </Button>
                <div className="flex items-center justify-center gap-2">
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={handleResend}
                    disabled={resendCooldown > 0 || loading}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="mr-1.5 h-3.5 w-3.5" />
                    {resendCooldown > 0 ? `Resend in ${resendCooldown}s` : "Resend Code"}
                  </Button>
                  <span className="text-muted-foreground">·</span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => { setStep("form"); setError(""); setSuccess(""); setOtp(""); }}
                    className="text-sm text-muted-foreground hover:text-foreground"
                  >
                    Change email
                  </Button>
                </div>
              </CardFooter>
            </form>
          </Card>
        )}
      </div>
    </div>
  )
}
