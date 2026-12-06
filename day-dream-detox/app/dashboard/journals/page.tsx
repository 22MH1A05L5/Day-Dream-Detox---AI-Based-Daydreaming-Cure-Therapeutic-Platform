"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import { BookOpen, Calendar } from "lucide-react"

export default function JournalsPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [journalText, setJournalText] = useState("")
  const [journalEntries, setJournalEntries] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const userData = localStorage.getItem("user")
    if (!userData) {
      router.push("/login")
    } else {
      const u = JSON.parse(userData)
      setUser(u)
      fetchJournals(u.email)
    }
  }, [router])

  const fetchJournals = async (email: string) => {
    try {
      const response = await fetch(`http://localhost:8000/journal/${email}`)
      if (response.ok) {
        const data = await response.json()
        setJournalEntries(data.journals || [])
      }
    } catch (err) {
      console.error("Failed to fetch journals:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleSaveEntry = async () => {
    if (!user || !journalText.trim()) return
    setSaving(true)
    try {
      const response = await fetch("http://localhost:8000/journal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, content: journalText }),
      })
      if (response.ok) {
        setJournalText("")
        fetchJournals(user.email)
      }
    } catch (err) {
      console.error("Failed to save journal:", err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Journals</h1>
        <p className="text-muted-foreground">Document your thoughts and progress</p>
      </div>

      {/* New Journal Entry */}
      <Card>
        <CardHeader>
          <div className="flex items-center gap-2">
            <BookOpen className="h-5 w-5 text-primary" />
            <CardTitle>New Journal Entry</CardTitle>
          </div>
          <CardDescription>Write about your day, feelings, or any insights you've gained</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="journal-entry">Your thoughts</Label>
            <Textarea
              id="journal-entry"
              placeholder="Start writing... What happened today? How are you feeling? Did you notice any daydreaming patterns?"
              className="min-h-[200px] resize-none"
              value={journalText}
              onChange={(e) => setJournalText(e.target.value)}
              disabled={saving}
            />
          </div>
          <Button
            className="w-full sm:w-auto"
            disabled={!journalText.trim() || saving}
            onClick={handleSaveEntry}
          >
            {saving ? "Saving..." : "Save Entry"}
          </Button>
        </CardContent>
      </Card>

      {/* Journal History */}
      <Card>
        <CardHeader>
          <CardTitle>Past Entries</CardTitle>
          <CardDescription>Reflect on your journey and track your progress</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading entries...</p>
          ) : journalEntries.length === 0 ? (
            <p className="text-sm text-muted-foreground">No journal entries found. Start by writing your first thought!</p>
          ) : (
            <div className="space-y-4">
              {journalEntries.map((entry) => {
                const dateObj = new Date(entry.timestamp)
                const dateStr = dateObj.toLocaleDateString()
                const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                return (
                  <div key={entry._id} className="rounded-lg border border-border/50 bg-muted/30 p-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Calendar className="h-4 w-4" />
                      <span>
                        {dateStr} at {timeStr}
                      </span>
                    </div>
                    <p className="leading-relaxed text-foreground/90 whitespace-pre-wrap">{entry.content}</p>
                  </div>
                )
              })}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
