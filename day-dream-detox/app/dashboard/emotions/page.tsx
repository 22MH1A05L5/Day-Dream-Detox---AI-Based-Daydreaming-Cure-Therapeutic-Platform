"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Label } from "@/components/ui/label"
import { Smile, Meh, Frown, AlertCircle, Music, ExternalLink } from "lucide-react"
import { cn } from "@/lib/utils"

const moodOptions = [
  { value: "happy", label: "Happy", icon: Smile, color: "text-green-500" },
  { value: "neutral", label: "Neutral", icon: Meh, color: "text-blue-500" },
  { value: "anxious", label: "Anxious", icon: AlertCircle, color: "text-yellow-500" },
  { value: "distracted", label: "Distracted", icon: Frown, color: "text-orange-500" },
  { value: "sad", label: "Sad", icon: Frown, color: "text-blue-400" },
  { value: "angry", label: "Angry", icon: AlertCircle, color: "text-red-500" },
  { value: "fear", label: "Fear", icon: AlertCircle, color: "text-purple-500" },
  { value: "surprise", label: "Surprise", icon: Smile, color: "text-yellow-400" },
  { value: "disgust", label: "Disgust", icon: Frown, color: "text-green-700" },
]

// ─── Mini playlist recommendations per emotion ────────────────────────────────
interface PlaylistHint { emoji: string; vibe: string; tracks: string[] }

const PLAYLIST_HINTS: Record<string, PlaylistHint> = {
  angry: {
    emoji: "🌿",
    vibe: "Soothing & Calming",
    tracks: ["Weightless — Marconi Union", "Claire de Lune — Debussy", "Gymnopédie No.1 — Satie", "Float — Moby"],
  },
  sad: {
    emoji: "🌸",
    vibe: "Gentle Uplift",
    tracks: ["Fix You — Coldplay", "Rainbow — Kacey Musgraves", "Bloom — The Paper Kites", "Holocene — Bon Iver"],
  },
  neutral: {
    emoji: "🎵",
    vibe: "Focus & Enthusiasm",
    tracks: ["Experience — Einaudi", "Digital Love — Daft Punk", "Breathe — Télépopmusik", "On Top of the World — Imagine Dragons"],
  },
  distracted: {
    emoji: "⚡",
    vibe: "Energizing & Focused",
    tracks: ["Lose Yourself — Eminem", "Stronger — Kanye West", "Thunder — Imagine Dragons", "Can't Hold Us — Macklemore"],
  },
  happy: {
    emoji: "☀️",
    vibe: "Joyful Vibes",
    tracks: ["Happy — Pharrell Williams", "Good as Hell — Lizzo", "Walking on Sunshine — Katrina", "Shake It Off — Taylor Swift"],
  },
  fear: {
    emoji: "🌙",
    vibe: "Grounding & Safe",
    tracks: ["River Flows in You — Yiruma", "Sound of Silence — Simon & G.", "Saturn — Stevie Wonder", "Skinny Love — Bon Iver"],
  },
  surprise: {
    emoji: "✨",
    vibe: "Playful & Curious",
    tracks: ["Electric Feel — MGMT", "Dog Days Are Over — Florence", "Here Comes the Sun — Beatles", "Galway Girl — Ed Sheeran"],
  },
  anxious: {
    emoji: "💧",
    vibe: "Calming & Grounding",
    tracks: ["Weightless — Marconi Union", "Peaceful Easy Feeling — Eagles", "Breathe (2 AM) — Anna Nalick", "Bloom — The Paper Kites"],
  },
  disgust: {
    emoji: "🌱",
    vibe: "Fresh Start & Reset",
    tracks: ["Let It Be — The Beatles", "Clean — Taylor Swift", "Better Days — OneRepublic", "New Soul — Yael Naim"],
  },
}

function PlaylistHintCard({ emotion }: { emotion: string }) {
  const hint = PLAYLIST_HINTS[emotion]
  if (!hint) return null

  const spotifyUrl = (trackStr: string) => {
    // trackStr format: "Title — Artist"
    const clean = trackStr.replace(" — ", " ")
    return `https://open.spotify.com/search/${encodeURIComponent(clean)}`
  }

  return (
    <div className="mt-4 rounded-lg border border-primary/20 bg-primary/5 p-4">
      <div className="flex items-center gap-2 mb-3">
        <Music className="h-4 w-4 text-primary" />
        <span className="font-medium text-sm">
          {hint.emoji} Playlist Recommendation — {hint.vibe}
        </span>
      </div>
      <ul className="space-y-1">
        {hint.tracks.map((t, i) => (
          <li key={i}>
            <a
              href={spotifyUrl(t)}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center gap-2 rounded px-1.5 py-1 text-sm text-muted-foreground transition-colors hover:bg-primary/10 hover:text-foreground"
            >
              <span className="text-primary font-bold shrink-0">{i + 1}.</span>
              <span className="group-hover:text-primary transition-colors">{t}</span>
              <ExternalLink className="ml-auto h-3 w-3 opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
            </a>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-xs text-muted-foreground">Click any track to open in Spotify 🎧</p>
    </div>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

const applyEmotionTheme = (emo: string) => {
  const validEmotions = ["happy", "sad", "angry", "fear", "surprise", "neutral", "disgust"]
  document.body.classList.remove(...validEmotions.map((e) => `emotion-${e}`))
  if (validEmotions.includes(emo)) {
    document.body.classList.add(`emotion-${emo}`)
    localStorage.setItem("currentEmotion", emo)
  }
}

export default function EmotionsPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [selectedMood, setSelectedMood] = useState<string | null>(null)
  const [loggedEmotion, setLoggedEmotion] = useState<string | null>(null)
  const [emotionHistory, setEmotionHistory] = useState<any[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const userData = localStorage.getItem("user")
    if (!userData) {
      router.push("/login")
    } else {
      const u = JSON.parse(userData)
      setUser(u)
      fetchEmotionHistory(u.email)
      // Restore current emotion theme
      const savedEmotion = localStorage.getItem("currentEmotion")
      if (savedEmotion) applyEmotionTheme(savedEmotion)
    }
  }, [router])

  const fetchEmotionHistory = async (email: string) => {
    try {
      const response = await fetch(`http://localhost:8000/emotion-history/${email}`)
      if (response.ok) {
        const data = await response.json()
        setEmotionHistory(data.emotions || [])
      }
    } catch (err) {
      console.error("Failed to fetch emotion history:", err)
    } finally {
      setLoading(false)
    }
  }

  const handleLogEmotion = async () => {
    if (!user || !selectedMood) return
    setSaving(true)
    try {
      const response = await fetch("http://localhost:8000/log-emotion", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, emotion: selectedMood }),
      })
      if (response.ok) {
        setLoggedEmotion(selectedMood)
        applyEmotionTheme(selectedMood)
        setSelectedMood(null)
        fetchEmotionHistory(user.email)
      }
    } catch (err) {
      console.error("Failed to log emotion:", err)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Emotion Logs</h1>
        <p className="text-muted-foreground">Track your daily emotions and identify patterns</p>
      </div>

      {/* Mood Tracker Card */}
      <Card>
        <CardHeader>
          <CardTitle>How are you feeling right now?</CardTitle>
          <CardDescription>Select your current mood to log your emotional state</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Mood Selector */}
          <div className="space-y-3">
            <Label>Select Mood</Label>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 lg:grid-cols-5">
              {moodOptions.map((mood) => {
                const Icon = mood.icon
                return (
                  <button
                    key={mood.value}
                    onClick={() => setSelectedMood(mood.value)}
                    className={cn(
                      "flex flex-col items-center gap-2 rounded-lg border-2 p-4 transition-all hover:bg-muted/50",
                      selectedMood === mood.value ? "border-primary bg-primary/5" : "border-border/50 bg-background",
                    )}
                  >
                    <Icon className={cn("h-8 w-8", mood.color)} />
                    <span className="text-sm font-medium">{mood.label}</span>
                  </button>
                )
              })}
            </div>
          </div>

          {/* Submit Button */}
          <Button
            className="w-full sm:w-auto"
            disabled={!selectedMood || saving}
            onClick={handleLogEmotion}
          >
            {saving ? "Logging..." : "Log Emotion"}
          </Button>

          {/* Playlist hint after logging */}
          {loggedEmotion && <PlaylistHintCard emotion={loggedEmotion} />}
        </CardContent>
      </Card>

      {/* Emotion History */}
      <Card>
        <CardHeader>
          <CardTitle>Recent Emotion Logs</CardTitle>
          <CardDescription>Your emotional journey over the past few days</CardDescription>
        </CardHeader>
        <CardContent>
          {loading ? (
            <p className="text-sm text-muted-foreground">Loading history...</p>
          ) : emotionHistory.length === 0 ? (
            <p className="text-sm text-muted-foreground">No recent emotion logs found. Start by detecting your emotion.</p>
          ) : (
            <div className="space-y-3">
              {emotionHistory.map((entry) => {
                const mood = moodOptions.find((m) => m.value === entry.dominant_emotion)
                const Icon = mood?.icon || Meh
                const dateObj = new Date(entry.timestamp)
                const dateStr = dateObj.toLocaleDateString()
                const timeStr = dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
                return (
                  <div
                    key={entry._id}
                    className="flex items-start gap-4 rounded-lg border border-border/50 bg-muted/30 p-4"
                  >
                    <div className="flex h-10 w-10 flex-shrink-0 items-center justify-center rounded-full bg-background">
                      <Icon className={cn("h-5 w-5", mood?.color)} />
                    </div>
                    <div className="flex-1 space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-medium capitalize">{entry.dominant_emotion}</span>
                        <span className="text-xs text-muted-foreground">
                          {dateStr} at {timeStr}
                        </span>
                      </div>
                      <p className="text-sm text-muted-foreground">
                        {entry.source === "manual" ? "Manually logged" : "Detected via scan"}
                      </p>
                    </div>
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
