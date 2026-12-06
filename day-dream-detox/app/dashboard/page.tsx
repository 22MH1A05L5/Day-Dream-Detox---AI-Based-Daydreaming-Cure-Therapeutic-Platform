"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Button } from "@/components/ui/button"
import { Smile, Target, Lightbulb, TrendingUp, Camera, Upload, Music, ExternalLink } from "lucide-react"

// Emotion-based AI suggestions
const EMOTION_SUGGESTIONS: Record<string, { title: string; desc: string }[]> = {
  happy: [
    { title: "Ride the Wave 🌊", desc: "Your positive mood is great for deep work. Try a 25-min focused session now." },
    { title: "Share the Joy", desc: "Reach out to someone you care about to anchor yourself in the present moment." },
  ],
  sad: [
    { title: "Gentle Breathing 💙", desc: "Try box breathing: inhale 4s, hold 4s, exhale 4s. Repeat 5 times." },
    { title: "Body Scan", desc: "Notice where you feel sadness in your body. Observe without judgment for 2 minutes." },
  ],
  angry: [
    { title: "Cool Down First ❄️", desc: "Step away for 5 minutes. Splash cold water on your face and take 10 deep breaths." },
    { title: "Journaling Release", desc: "Write down what triggered your anger. This helps process emotions without daydreaming." },
  ],
  fear: [
    { title: "Ground Yourself 🌍", desc: "Name 5 things you can see, 4 you can touch, 3 you can hear. Stay present." },
    { title: "Opposite Action", desc: "Do one small, manageable task to regain a sense of control and agency." },
  ],
  surprise: [
    { title: "Pause & Reflect 🤔", desc: "Take a moment to process this feeling. Journal what surprised you." },
    { title: "Stay Curious", desc: "Channel surprise into curiosity — explore one new topic for 10 minutes." },
  ],
  disgust: [
    { title: "Reset Your Space 🧹", desc: "A small act of tidying your environment can reset your emotional state." },
    { title: "Pleasant Distraction", desc: "Engage briefly with something you genuinely enjoy for a positive reset." },
  ],
  neutral: [
    { title: "Morning Mindfulness 🌅", desc: "Start with 5 mins of breathing to maintain emotional balance." },
    { title: "Focus Session", desc: "Try a 15-min focus block — neutral is the perfect headspace for deep work." },
  ],
}

// ─── Music Playlist Recommendations ───────────────────────────────────────────
interface Track { title: string; artist: string; duration: string }
interface Playlist { mood: string; emoji: string; vibe: string; color: string; tracks: Track[] }

const MUSIC_PLAYLISTS: Record<string, Playlist> = {
  angry: {
    mood: "Soothing Calm",
    emoji: "🌿",
    vibe: "Gentle music to help release tension and restore inner peace",
    color: "from-orange-50 to-amber-50 border-orange-200",
    tracks: [
      { title: "Weightless", artist: "Marconi Union", duration: "8:10" },
      { title: "Claire de Lune", artist: "Claude Debussy", duration: "5:02" },
      { title: "Breathe (2 AM)", artist: "Anna Nalick", duration: "4:00" },
      { title: "Float", artist: "Moby", duration: "3:47" },
      { title: "Gymnopédie No. 1", artist: "Erik Satie", duration: "3:06" },
    ],
  },
  sad: {
    mood: "Gentle Uplift",
    emoji: "🌸",
    vibe: "Soft melodies to comfort and gradually lift your spirits",
    color: "from-blue-50 to-indigo-50 border-blue-200",
    tracks: [
      { title: "Fix You", artist: "Coldplay", duration: "4:55" },
      { title: "Bloom", artist: "The Paper Kites", duration: "3:18" },
      { title: "Rainbow", artist: "Kacey Musgraves", duration: "3:42" },
      { title: "Better Place", artist: "Rachel Platten", duration: "3:32" },
      { title: "Holocene", artist: "Bon Iver", duration: "5:37" },
    ],
  },
  neutral: {
    mood: "Focus Flow",
    emoji: "🎵",
    vibe: "Steady beats to keep you productive and in your zone",
    color: "from-violet-50 to-purple-50 border-violet-200",
    tracks: [
      { title: "Experience", artist: "Ludovico Einaudi", duration: "5:14" },
      { title: "Comptine d'un autre été", artist: "Yann Tiersen", duration: "2:35" },
      { title: "Intro", artist: "The xx", duration: "2:07" },
      { title: "Breathe", artist: "Télépopmusik", duration: "4:15" },
      { title: "Digital Love", artist: "Daft Punk", duration: "4:58" },
    ],
  },
  happy: {
    mood: "Joyful Vibes",
    emoji: "",
    vibe: "Upbeat tracks to celebrate and amplify your great mood",
    color: "from-green-50 to-emerald-50 border-green-200",
    tracks: [
      { title: "Happy", artist: "Pharrell Williams", duration: "3:53" },
      { title: "Can't Stop the Feeling!", artist: "Justin Timberlake", duration: "3:57" },
      { title: "Good as Hell", artist: "Lizzo", duration: "2:39" },
      { title: "Walking on Sunshine", artist: "Katrina & The Waves", duration: "3:59" },
      { title: "Shake It Off", artist: "Taylor Swift", duration: "3:39" },
    ],
  },
  fear: {
    mood: "Grounding Calm",
    emoji: "",
    vibe: "Safe, steady sounds to ease anxiety and restore security",
    color: "from-purple-50 to-pink-50 border-purple-200",
    tracks: [
      { title: "Peaceful Easy Feeling", artist: "Eagles", duration: "4:15" },
      { title: "The Sound of Silence", artist: "Simon & Garfunkel", duration: "3:05" },
      { title: "River Flows in You", artist: "Yiruma", duration: "3:36" },
      { title: "Skinny Love", artist: "Bon Iver", duration: "3:58" },
      { title: "Saturn", artist: "Stevie Wonder", duration: "4:25" },
    ],
  },
  surprise: {
    mood: "Curious Adventures",
    emoji: "",
    vibe: "Playful, exploratory tunes to channel your energy creatively",
    color: "from-yellow-50 to-orange-50 border-yellow-200",
    tracks: [
      { title: "Electric Feel", artist: "MGMT", duration: "3:49" },
      { title: "Dog Days Are Over", artist: "Florence & The Machine", duration: "4:13" },
      { title: "On Top of the World", artist: "Imagine Dragons", duration: "3:11" },
      { title: "Galway Girl", artist: "Ed Sheeran", duration: "2:50" },
      { title: "Here Comes the Sun", artist: "The Beatles", duration: "3:05" },
    ],
  },
  disgust: {
    mood: "Fresh Start",
    emoji: "",
    vibe: "Cleansing, refreshing sounds to reset your perspective",
    color: "from-green-50 to-teal-50 border-green-200",
    tracks: [
      { title: "Katachi", artist: "Shugo Tokumaru", duration: "2:52" },
      { title: "Clean", artist: "Taylor Swift", duration: "4:31" },
      { title: "Let It Be", artist: "The Beatles", duration: "3:50" },
      { title: "Better Days", artist: "OneRepublic", duration: "3:37" },
      { title: "New Soul", artist: "Yael Naim", duration: "3:45" },
    ],
  },
}

const spotifySearchUrl = (title: string, artist: string) =>
  `https://open.spotify.com/search/${encodeURIComponent(`${title} ${artist}`)}`

function MusicPlaylistCard({ emotion }: { emotion: string }) {
  const playlist = MUSIC_PLAYLISTS[emotion] || MUSIC_PLAYLISTS.neutral

  return (
    <Card className={`bg-gradient-to-br ${playlist.color} border`}>
      <CardHeader>
        <div className="flex items-center gap-2">
          <Music className="h-5 w-5 text-primary" />
          <CardTitle>
            {playlist.emoji} Recommended Playlist — {playlist.mood}
          </CardTitle>
        </div>
        <CardDescription>{playlist.vibe}</CardDescription>
      </CardHeader>
      <CardContent>
        <div className="space-y-2">
          {playlist.tracks.map((track, i) => (
            <a
              key={i}
              href={spotifySearchUrl(track.title, track.artist)}
              target="_blank"
              rel="noopener noreferrer"
              className="group flex items-center justify-between rounded-lg bg-white/60 px-4 py-2.5 backdrop-blur-sm transition-all hover:bg-white/90 hover:shadow-md cursor-pointer"
            >
              <div className="flex items-center gap-3">
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-primary/10 text-xs font-bold text-primary">
                  {i + 1}
                </span>
                <div>
                  <p className="text-sm font-medium leading-tight group-hover:text-primary transition-colors">{track.title}</p>
                  <p className="text-xs text-muted-foreground">{track.artist}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className="text-xs text-muted-foreground">{track.duration}</span>
                <ExternalLink className="h-3.5 w-3.5 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
              </div>
            </a>
          ))}
        </div>
        <p className="mt-3 text-center text-xs text-muted-foreground">
          Click any track to open in Spotify 🎧
        </p>
      </CardContent>
    </Card>
  )
}

// ─────────────────────────────────────────────────────────────────────────────

export default function DashboardPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)
  const [emotion, setEmotion] = useState<string | null>(null)
  const [emotionData, setEmotionData] = useState<any>(null)
  const [detecting, setDetecting] = useState(false)
  const [showCamera, setShowCamera] = useState(false)
  const [focusScore, setFocusScore] = useState(0)
  const [streak, setStreak] = useState(0)
  const [statsLoaded, setStatsLoaded] = useState(false)
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const userData = localStorage.getItem("user")
    if (!userData) {
      router.push("/login")
    } else {
      const u = JSON.parse(userData)
      setUser(u)
      fetchStats(u.email)
      // Restore previous emotion theme
      const savedEmotion = localStorage.getItem("currentEmotion")
      if (savedEmotion) {
        setEmotion(savedEmotion)
        applyEmotionTheme(savedEmotion)
      }
    }
  }, [router])

  const applyEmotionTheme = (emo: string) => {
    const validEmotions = ["happy", "sad", "angry", "fear", "surprise", "neutral", "disgust"]
    document.body.classList.remove(...validEmotions.map((e) => `emotion-${e}`))
    if (validEmotions.includes(emo)) {
      document.body.classList.add(`emotion-${emo}`)
      localStorage.setItem("currentEmotion", emo)
    }
  }

  const fetchStats = async (email: string) => {
    try {
      const response = await fetch(`http://localhost:8000/user/stats/${email}`)
      if (response.ok) {
        const data = await response.json()
        setStreak(data.streak)
        setFocusScore(data.focus_score)
      }
    } catch (err) {
      // silently fail, stats stay at 0
    } finally {
      setStatsLoaded(true)
    }
  }

  const startCamera = async () => {
    setShowCamera(true)
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true })
      if (videoRef.current) videoRef.current.srcObject = stream
    } catch (err) {
      alert("Camera access denied. Please upload an image instead.")
      setShowCamera(false)
    }
  }

  const captureAndDetect = async () => {
    if (!videoRef.current || !canvasRef.current) return
    const canvas = canvasRef.current
    const video = videoRef.current
    canvas.width = video.videoWidth
    canvas.height = video.videoHeight
    const ctx = canvas.getContext("2d")
    ctx?.drawImage(video, 0, 0)
    canvas.toBlob(async (blob) => { if (blob) await detectEmotion(blob) }, "image/jpeg")
    const stream = video.srcObject as MediaStream
    stream?.getTracks().forEach((track) => track.stop())
    setShowCamera(false)
  }

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0]
    if (file) await detectEmotion(file)
  }

  const detectEmotion = async (imageBlob: Blob) => {
    setDetecting(true)
    try {
      const formData = new FormData()
      formData.append("file", imageBlob)
      if (user?.email) formData.append("email", user.email)

      const response = await fetch("http://localhost:8000/detect-emotion", { method: "POST", body: formData })
      const data = await response.json()
      setEmotion(data.dominant_emotion)
      setEmotionData(data.all_emotions)
      // Apply adaptive UI theme
      applyEmotionTheme(data.dominant_emotion)
      // Refresh stats after a new scan
      if (user?.email) fetchStats(user.email)
    } catch (err) {
      alert("Failed to detect emotion. Please make sure backend is running.")
    } finally {
      setDetecting(false)
    }
  }

  const getEmotionColor = (emo: string) => {
    const colors: any = {
      happy: "text-green-500", sad: "text-blue-500", angry: "text-red-500",
      fear: "text-purple-500", surprise: "text-yellow-500", neutral: "text-gray-500", disgust: "text-orange-500",
    }
    return colors[emo] || "text-gray-500"
  }

  const getEmotionScore = (emo: string) => {
    if (!emotionData) return 50
    return Math.round(emotionData[emo] || 0)
  }

  const suggestions = EMOTION_SUGGESTIONS[emotion || "neutral"] || EMOTION_SUGGESTIONS.neutral

  if (!user) return null

  // Is this a new account? (no scans yet and no emotion detected this session)
  const isNewAccount = statsLoaded && streak === 0 && !emotion

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">Welcome Back, {user.username}!</h1>
        <p className="text-muted-foreground">
          {isNewAccount ? "Scan your face to get started and detect your current emotion" : "Here's an overview of your progress today"}
        </p>
      </div>

      {/* Emotion Detection Section */}
      <Card className="border-primary/20">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Smile className="h-5 w-5" />
            Emotion Detection
          </CardTitle>
          <CardDescription>
            {isNewAccount ? "Use your camera or upload a photo to detect your emotion and get personalized insights" : "Detect your current emotional state through facial analysis"}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-3">
            <Button onClick={startCamera} disabled={detecting || showCamera}>
              <Camera className="mr-2 h-4 w-4" />
              Use Camera
            </Button>
            <Button variant="outline" disabled={detecting} asChild>
              <label>
                <Upload className="mr-2 h-4 w-4" />
                Upload Image
                <input type="file" accept="image/*" className="hidden" onChange={handleFileUpload} />
              </label>
            </Button>
          </div>

          {showCamera && (
            <div className="space-y-3">
              <video ref={videoRef} autoPlay className="w-full rounded-lg border" />
              <canvas ref={canvasRef} className="hidden" />
              <Button onClick={captureAndDetect} className="w-full">Capture & Detect</Button>
            </div>
          )}

          {detecting && (
            <div className="text-center py-4">
              <p className="text-muted-foreground">Analyzing your emotion...</p>
            </div>
          )}

          {emotionData && !detecting && (
            <div className="space-y-3 rounded-lg border bg-muted/30 p-4">
              <div className="text-center">
                <p className="text-sm text-muted-foreground">Detected Emotion</p>
                <p className={`text-3xl font-bold capitalize ${getEmotionColor(emotion!)}`}>{emotion}</p>
              </div>
              <div className="space-y-2">
                {Object.entries(emotionData).map(([emo, score]: [string, any]) => (
                  <div key={emo} className="space-y-1">
                    <div className="flex justify-between text-sm">
                      <span className="capitalize">{emo}</span>
                      <span>{Math.round(score)}%</span>
                    </div>
                    <Progress value={score} className="h-2" />
                  </div>
                ))}
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Stats Cards — only show if user has history */}
      {!isNewAccount && (
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {/* Current Emotion */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Current Emotion</CardTitle>
              <Smile className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className={`text-2xl font-bold capitalize ${getEmotionColor(emotion || "neutral")}`}>
                {emotion || "Not scanned yet"}
              </div>
              {emotion && <Progress value={getEmotionScore(emotion)} className="h-2" />}
              <p className="text-xs text-muted-foreground">Based on facial analysis</p>
            </CardContent>
          </Card>

          {/* Focus Score */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Focus Score</CardTitle>
              <Target className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-2xl font-bold">{focusScore}%</div>
              <Progress value={focusScore} className="h-2" />
              <p className="text-xs text-muted-foreground">Based on your scan activity</p>
            </CardContent>
          </Card>

          {/* Daily Streak */}
          <Card>
            <CardHeader className="flex flex-row items-center justify-between pb-2">
              <CardTitle className="text-sm font-medium">Daily Streak</CardTitle>
              <TrendingUp className="h-5 w-5 text-muted-foreground" />
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="text-2xl font-bold">{streak} {streak === 1 ? "day" : "days"}</div>
              <Progress value={(streak / 30) * 100} className="h-2" />
              <p className="text-xs text-muted-foreground">{streak > 0 ? "Keep up the great work!" : "Start scanning to build your streak"}</p>
            </CardContent>
          </Card>
        </div>
      )}

      {/* Music Playlist — show after emotion detected */}
      {emotion && <MusicPlaylistCard emotion={emotion} />}

      {/* AI Suggestions — show after emotion detected */}
      {emotion && (
        <Card>
          <CardHeader>
            <div className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-primary" />
              <CardTitle>AI Suggestions for Your {emotion.charAt(0).toUpperCase() + emotion.slice(1)} Mood</CardTitle>
            </div>
            <CardDescription>Personalized recommendations based on your detected emotion</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-3">
              {suggestions.map((s, i) => (
                <div key={i} className="rounded-lg border border-border/50 bg-muted/30 p-4">
                  <h4 className="mb-1 font-medium">{s.title}</h4>
                  <p className="text-sm text-muted-foreground">{s.desc}</p>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      )}

      {/* Intro message for new accounts */}
      {isNewAccount && (
        <Card className="border-dashed border-primary/40 bg-primary/5">
          <CardContent className="py-8 text-center space-y-2">
            <Lightbulb className="h-10 w-10 text-primary mx-auto" />
            <h3 className="font-semibold text-lg">Get personalized insights</h3>
            <p className="text-muted-foreground text-sm max-w-sm mx-auto">
              Use the camera or upload a photo above to detect your emotion. Your focus score, daily streak,
              AI suggestions, and personalized music playlist will appear here after your first scan.
            </p>
          </CardContent>
        </Card>
      )}
    </div>
  )
}
