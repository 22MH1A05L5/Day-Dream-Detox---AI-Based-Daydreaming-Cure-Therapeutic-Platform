"use client"

import { useState, useEffect, useRef } from "react"
import { useRouter } from "next/navigation"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Sparkles, CheckCircle2, Circle, Clock, Play, Pause, RotateCcw, RefreshCw, Brain, Lightbulb } from "lucide-react"

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60)
  const s = seconds % 60
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`
}

const TASK_TYPE_COLORS: Record<string, string> = {
  mindfulness: "bg-purple-100 text-purple-700",
  focus: "bg-blue-100 text-blue-700",
  journaling: "bg-green-100 text-green-700",
  breathing: "bg-sky-100 text-sky-700",
  grounding: "bg-orange-100 text-orange-700",
}

export default function TherapyPage() {
  const router = useRouter()
  const [user, setUser] = useState<any>(null)

  // AI Routine state
  const [routine, setRoutine] = useState<any>(null)
  const [routineLoading, setRoutineLoading] = useState(true)
  const [routineError, setRoutineError] = useState<string | null>(null)

  // User custom tasks state
  const [customTasks, setCustomTasks] = useState<any[]>([])
  const [newTaskTitle, setNewTaskTitle] = useState("")
  const [newTaskDuration, setNewTaskDuration] = useState("")
  const [savingTask, setSavingTask] = useState(false)

  // Timer state
  const [timerRunning, setTimerRunning] = useState(false)
  const [focusMinutes, setFocusMinutes] = useState(15)
  const [secondsLeft, setSecondsLeft] = useState(15 * 60)
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null)

  useEffect(() => {
    const userData = localStorage.getItem("user")
    if (!userData) {
      router.push("/login")
    } else {
      const u = JSON.parse(userData)
      setUser(u)
      fetchRoutine(u.email)
      fetchCustomTasks(u.email)
    }
  }, [router])

  // Timer countdown effect
  useEffect(() => {
    if (timerRunning) {
      intervalRef.current = setInterval(() => {
        setSecondsLeft((prev) => {
          if (prev <= 1) {
            clearInterval(intervalRef.current!)
            setTimerRunning(false)
            return 0
          }
          return prev - 1
        })
      }, 1000)
    } else {
      if (intervalRef.current) clearInterval(intervalRef.current)
    }
    return () => { if (intervalRef.current) clearInterval(intervalRef.current) }
  }, [timerRunning])

  const fetchRoutine = async (email: string, forceRefresh = false) => {
    setRoutineLoading(true)
    setRoutineError(null)
    try {
      const url = `http://localhost:8000/routine/${email}${forceRefresh ? "?force=true" : ""}`
      const response = await fetch(url)
      if (response.ok) {
        const data = await response.json()
        setRoutine(data)
      } else {
        setRoutineError("Failed to generate routine. Is the backend running?")
      }
    } catch {
      setRoutineError("Cannot connect to backend. Please make sure it's running.")
    } finally {
      setRoutineLoading(false)
    }
  }

  const fetchCustomTasks = async (email: string) => {
    try {
      const response = await fetch(`http://localhost:8000/tasks/${email}`)
      if (response.ok) {
        const data = await response.json()
        setCustomTasks(data.tasks || [])
      }
    } catch { /* silently fail */ }
  }

  const handleAddTask = async () => {
    if (!user || !newTaskTitle.trim()) return
    setSavingTask(true)
    try {
      const response = await fetch("http://localhost:8000/tasks", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          title: newTaskTitle.trim(),
          duration: newTaskDuration.trim() || "5 min",
        }),
      })
      if (response.ok) {
        setNewTaskTitle("")
        setNewTaskDuration("")
        fetchCustomTasks(user.email)
      }
    } catch { /* silently fail */ }
    finally { setSavingTask(false) }
  }

  const toggleCustomTask = async (taskId: string, currentlyCompleted: boolean) => {
    if (!user) return
    setCustomTasks((prev) => prev.map((t) => t.id === taskId ? { ...t, completed: !currentlyCompleted } : t))
    try {
      await fetch("http://localhost:8000/tasks/toggle", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: user.email, task_id: taskId, completed: !currentlyCompleted }),
      })
    } catch { fetchCustomTasks(user.email) }
  }

  const handleSetMinutes = (mins: number) => {
    setFocusMinutes(mins)
    setSecondsLeft(mins * 60)
    setTimerRunning(false)
  }

  const handleReset = () => {
    setSecondsLeft(focusMinutes * 60)
    setTimerRunning(false)
  }

  const timerDone = secondsLeft === 0
  const progressPercent = ((focusMinutes * 60 - secondsLeft) / (focusMinutes * 60)) * 100

  if (!user) return null

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">AI Therapy</h1>
        <p className="text-muted-foreground">Your personalized path to mindful living</p>
      </div>

      {/* AI-Generated Routine Card */}
      <Card className="border-primary/30 bg-primary/5">
        <CardHeader>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Brain className="h-5 w-5 text-primary" />
              <CardTitle>
                {routineLoading ? "Generating Your Plan..." : routine?.title || "AI Therapy Plan"}
              </CardTitle>
            </div>
            <Button
              variant="ghost"
              size="sm"
              disabled={routineLoading}
              onClick={() => user && fetchRoutine(user.email, true)}
            >
              <RefreshCw className={`h-4 w-4 mr-1 ${routineLoading ? "animate-spin" : ""}`} />
              Regenerate
            </Button>
          </div>
          {!routineLoading && routine && (
            <CardDescription>{routine.description}</CardDescription>
          )}
        </CardHeader>
        <CardContent>
          {routineLoading ? (
            <div className="py-8 text-center space-y-3">
              <RefreshCw className="h-8 w-8 text-primary animate-spin mx-auto" />
              <p className="text-sm text-muted-foreground">Analyzing your emotion history to personalize your plan...</p>
            </div>
          ) : routineError ? (
            <p className="text-sm text-red-500">{routineError}</p>
          ) : routine ? (
            <div className="space-y-4">
              {/* Plan type badge */}
              <div className="flex flex-wrap gap-2">
                <Badge variant="secondary">{routine.plan_type}</Badge>
                <Badge variant="outline">AI-Generated</Badge>
              </div>

              {/* AI Insights */}
              {routine.insights && (
                <div className="rounded-lg border border-amber-200 bg-amber-50 p-4 flex gap-3">
                  <Lightbulb className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-sm font-medium text-amber-800 mb-1">Personalized Insights</p>
                    <p className="text-sm text-amber-700">{routine.insights}</p>
                  </div>
                </div>
              )}

              {/* AI-Generated Tasks */}
              {routine.tasks && routine.tasks.length > 0 && (
                <div className="space-y-2">
                  <p className="text-sm font-semibold text-muted-foreground uppercase tracking-wide">Recommended Today</p>
                  {routine.tasks.map((task: any, i: number) => (
                    <div key={i} className="flex items-center gap-3 rounded-lg border border-border/50 bg-background p-3">
                      <Sparkles className="h-4 w-4 text-primary flex-shrink-0" />
                      <div className="flex-1">
                        <span className="font-medium text-sm">{task.title}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`text-xs px-2 py-0.5 rounded-full font-medium ${TASK_TYPE_COLORS[task.type] || "bg-gray-100 text-gray-700"}`}>
                          {task.type}
                        </span>
                        <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" /> {task.duration}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ) : null}
        </CardContent>
      </Card>

      {/* Focus Session Timer */}
      <Card>
        <CardHeader>
          <CardTitle>Focus Session Timer</CardTitle>
          <CardDescription>Use this timer to practice staying present during focused activities</CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="flex flex-col items-center gap-6 py-6">
            <div className={`text-6xl font-bold tabular-nums ${timerDone ? "text-green-500" : timerRunning ? "text-primary" : ""}`}>
              {formatTime(secondsLeft)}
            </div>
            {timerDone && <p className="text-green-600 font-medium">🎉 Session complete! Great work.</p>}
            <div className="w-full">
              <Progress value={progressPercent} className="h-2 mb-6" />
            </div>
            <div className="flex gap-3">
              <Button size="lg" onClick={() => setTimerRunning(!timerRunning)} className="w-32" disabled={timerDone}>
                {timerRunning ? <><Pause className="mr-2 h-4 w-4" />Pause</> : <><Play className="mr-2 h-4 w-4" />Start</>}
              </Button>
              <Button size="lg" variant="outline" onClick={handleReset}>
                <RotateCcw className="mr-2 h-4 w-4" />Reset
              </Button>
            </div>
          </div>
          <div className="flex gap-2">
            {[5, 15, 25, 45].map((mins) => (
              <Button key={mins} size="sm" variant={focusMinutes === mins ? "default" : "outline"} onClick={() => handleSetMinutes(mins)} className="flex-1">
                {mins} min
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Your Custom Tasks */}
      <Card>
        <CardHeader>
          <CardTitle>Your Tasks</CardTitle>
          <CardDescription>Create and manage your own therapy tasks</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Add task form */}
          <div className="rounded-lg border border-border/50 bg-muted/30 p-4 space-y-3">
            <p className="text-sm font-medium">Add New Task</p>
            <div className="flex gap-2">
              <input
                className="flex-1 rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Task title (e.g. Box Breathing)"
                value={newTaskTitle}
                onChange={(e) => setNewTaskTitle(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && handleAddTask()}
              />
              <input
                className="w-28 rounded-md border border-input bg-background px-3 py-2 text-sm"
                placeholder="Duration"
                value={newTaskDuration}
                onChange={(e) => setNewTaskDuration(e.target.value)}
              />
              <Button onClick={handleAddTask} disabled={!newTaskTitle.trim() || savingTask} size="sm">
                {savingTask ? "Adding..." : "Add"}
              </Button>
            </div>
          </div>

          {customTasks.length === 0 ? (
            <p className="text-sm text-muted-foreground">No tasks yet. Add your first one above!</p>
          ) : (
            <div className="space-y-2">
              {customTasks.map((task) => (
                <div key={task.id} className="flex items-center gap-4 rounded-lg border border-border/50 bg-muted/30 p-3">
                  <button onClick={() => toggleCustomTask(task.id, task.completed)}>
                    {task.completed
                      ? <CheckCircle2 className="h-5 w-5 text-green-500" />
                      : <Circle className="h-5 w-5 text-muted-foreground" />}
                  </button>
                  <div className="flex-1">
                    <span className={`font-medium text-sm ${task.completed ? "line-through text-muted-foreground" : ""}`}>
                      {task.title}
                    </span>
                  </div>
                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                    <Clock className="h-3 w-3" /> {task.duration}
                  </span>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  )
}
