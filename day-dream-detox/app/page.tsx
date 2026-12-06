import Link from "next/link"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Brain, MessageCircle, Heart, Sparkles } from "lucide-react"

export default function LandingPage() {
  return (
    <div className="min-h-screen">
      {/* Navigation */}
      <nav className="border-b border-border/40 bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60">
        <div className="container mx-auto flex items-center justify-between px-4 py-4">
          <div className="flex items-center gap-2">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-primary">
              <Brain className="h-5 w-5 text-primary-foreground" />
            </div>
            <span className="text-xl font-semibold">Day Dream Detox</span>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="ghost" asChild>
              <Link href="/login">Login</Link>
            </Button>
            <Button asChild>
              <Link href="/signup">Get Started</Link>
            </Button>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="container mx-auto px-4 py-20 text-center">
        <div className="mx-auto max-w-3xl space-y-6">
          <h1 className="text-balance text-5xl font-bold tracking-tight sm:text-6xl lg:text-7xl">Day Dream Detox</h1>
          <p className="text-pretty text-xl text-muted-foreground sm:text-2xl">
            AI-Powered Support for Maladaptive Daydreaming
          </p>
          <p className="text-pretty mx-auto max-w-2xl text-lg leading-relaxed text-foreground/80">
            Break free from excessive daydreaming patterns. Our platform combines emotion tracking, personalized AI
            therapy plans, and mindfulness techniques to help you regain control and live in the present moment.
          </p>
          <div className="flex flex-col items-center justify-center gap-3 pt-4 sm:flex-row">
            <Button size="lg" className="w-full sm:w-auto" asChild>
              <Link href="/signup">Get Started Free</Link>
            </Button>
            <Button size="lg" variant="outline" className="w-full sm:w-auto bg-transparent" asChild>
              <Link href="/login">Login to Account</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section className="container mx-auto px-4 py-16">
        <div className="mx-auto max-w-5xl">
          <h2 className="text-balance mb-12 text-center text-3xl font-bold sm:text-4xl">
            Everything You Need to Reclaim Your Focus
          </h2>
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            <Card className="border-border/50 transition-shadow hover:shadow-lg">
              <CardHeader className="space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <Heart className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-xl">Emotion Tracking</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="leading-relaxed">
                  Monitor your emotional patterns and identify triggers that lead to excessive daydreaming.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-border/50 transition-shadow hover:shadow-lg">
              <CardHeader className="space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-secondary/10">
                  <Brain className="h-6 w-6 text-secondary" />
                </div>
                <CardTitle className="text-xl">AI Therapy Plans</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="leading-relaxed">
                  Personalized therapy strategies powered by AI to address your unique daydreaming patterns.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-border/50 transition-shadow hover:shadow-lg">
              <CardHeader className="space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-accent/10">
                  <Sparkles className="h-6 w-6 text-accent-foreground" />
                </div>
                <CardTitle className="text-xl">Focus Sessions</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="leading-relaxed">
                  Guided mindfulness and focus exercises to strengthen your presence in the moment.
                </CardDescription>
              </CardContent>
            </Card>

            <Card className="border-border/50 transition-shadow hover:shadow-lg">
              <CardHeader className="space-y-3">
                <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10">
                  <MessageCircle className="h-6 w-6 text-primary" />
                </div>
                <CardTitle className="text-xl">AI Chatbot</CardTitle>
              </CardHeader>
              <CardContent>
                <CardDescription className="leading-relaxed">
                  24/7 support from an AI companion trained to help you manage daydreaming episodes.
                </CardDescription>
              </CardContent>
            </Card>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="border-t border-border/40 bg-muted/30 py-16">
        <div className="container mx-auto px-4 text-center">
          <div className="mx-auto max-w-2xl space-y-6">
            <h2 className="text-balance text-3xl font-bold sm:text-4xl">Ready to Start Your Journey?</h2>
            <p className="text-pretty text-lg leading-relaxed text-muted-foreground">
              Join others taking control of their daydreaming patterns and living more present, fulfilling lives.
            </p>
            <Button size="lg" className="mt-4" asChild>
              <Link href="/signup">Get Started Today</Link>
            </Button>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border/40 py-8">
        <div className="container mx-auto px-4 text-center text-sm text-muted-foreground">
          <p>&copy; 2026 Day Dream Detox. Supporting mental wellness through technology.</p>
        </div>
      </footer>
    </div>
  )
}
