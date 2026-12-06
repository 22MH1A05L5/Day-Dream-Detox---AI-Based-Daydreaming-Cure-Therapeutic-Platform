"use client"

import { useState, useEffect, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Avatar, AvatarFallback } from "@/components/ui/avatar"
import { Send, Bot, User, Loader2 } from "lucide-react"

type Message = {
  role: "user" | "bot"
  content: string
  timestamp: string | null
}

export default function ChatbotPage() {
  const [messages, setMessages] = useState<Message[]>([])
  const [inputMessage, setInputMessage] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [user, setUser] = useState<any>(null)
  const messagesEndRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const userData = localStorage.getItem("user")
    if (userData) {
      const parsedUser = JSON.parse(userData)
      setUser(parsedUser)
      fetchHistory(parsedUser.email)
    }
  }, [])

  useEffect(() => {
    scrollToBottom()
  }, [messages])

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" })
  }

  const fetchHistory = async (email: string) => {
    try {
      const response = await fetch(`http://localhost:8000/chat/history/${email}`)
      const data = await response.json()
      if (data.history) {
        setMessages(data.history)
      }
    } catch (error) {
      console.error("Failed to fetch history:", error)
    }
  }

  const handleSendMessage = async () => {
    if (!inputMessage.trim() || !user) return

    const userMsg: Message = {
      role: "user",
      content: inputMessage,
      timestamp: new Date().toISOString()
    }

    setMessages(prev => [...prev, userMsg])
    setInputMessage("")
    setIsLoading(true)

    // Temporary bot message for streaming
    const botMsgPlaceholder: Message = {
      role: "bot",
      content: "",
      timestamp: null
    }
    setMessages(prev => [...prev, botMsgPlaceholder])

    try {
      const response = await fetch("http://localhost:8000/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: user.email,
          message: userMsg.content,
          history: messages.map(m => ({ role: m.role, content: m.content }))
        })
      })

      if (!response.body) throw new Error("No response body")

      const reader = response.body.getReader()
      const decoder = new TextDecoder()
      let botContent = ""

      while (true) {
        const { done, value } = await reader.read()
        if (done) break

        const chunk = decoder.decode(value)
        const lines = chunk.split("\n")

        for (const line of lines) {
          if (!line) continue
          try {
            const json = JSON.parse(line)
            if (json.chunk) {
              botContent += json.chunk
              setMessages(prev => {
                const newMessages = [...prev]
                newMessages[newMessages.length - 1] = {
                  ...newMessages[newMessages.length - 1],
                  content: botContent,
                  timestamp: new Date().toISOString()
                }
                return newMessages
              })
            }
          } catch (e) {
            console.error("Error parsing chunk:", e)
          }
        }
      }
    } catch (error) {
      console.error("Error sending message:", error)
      setMessages(prev => {
        const newMessages = [...prev]
        newMessages[newMessages.length - 1] = {
          ...newMessages[newMessages.length - 1],
          content: "Sorry, I encountered an error. Please try again."
        }
        return newMessages
      })
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-3xl font-bold">AI Chatbot</h1>
        <p className="text-muted-foreground">Get real-time support and guidance</p>
      </div>

      {/* Chat Interface */}
      <Card className="flex h-[calc(100vh-16rem)] flex-col">
        <CardHeader className="border-b border-border/40">
          <div className="flex items-center gap-3">
            <Avatar>
              <AvatarFallback className="bg-primary text-primary-foreground">
                <Bot className="h-5 w-5" />
              </AvatarFallback>
            </Avatar>
            <div>
              <CardTitle className="text-lg">AI Support Companion</CardTitle>
              <CardDescription className="text-xs">Powered by OpenRouter AI</CardDescription>
            </div>
          </div>
        </CardHeader>

        {/* Messages */}
        <CardContent className="flex-1 space-y-4 overflow-y-auto p-4">
          {messages.length === 0 && (
            <div className="flex h-full items-center justify-center text-center text-muted-foreground opacity-50">
              <div className="space-y-2">
                <Bot className="mx-auto h-12 w-12" />
                <p>Start a conversation with your AI companion</p>
              </div>
            </div>
          )}

          {messages.map((message, index) => (
            <div key={index} className={`flex gap-3 ${message.role === "user" ? "justify-end" : ""}`}>
              {message.role === "bot" && (
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-primary text-primary-foreground">
                    <Bot className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
              )}
              <div className={`flex max-w-[80%] flex-col gap-1 ${message.role === "user" ? "items-end" : ""}`}>
                <div
                  className={`rounded-2xl px-4 py-2.5 ${message.role === "user" ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"
                    }`}
                >
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">{message.content || (isLoading && index === messages.length - 1 ? "..." : "")}</p>
                </div>
                {message.timestamp && (
                  <span className="px-2 text-xs text-muted-foreground">
                    {new Date(message.timestamp).toLocaleTimeString("en-US", { hour: "2-digit", minute: "2-digit" })}
                  </span>
                )}
              </div>
              {message.role === "user" && (
                <Avatar className="h-8 w-8">
                  <AvatarFallback className="bg-secondary text-secondary-foreground">
                    <User className="h-4 w-4" />
                  </AvatarFallback>
                </Avatar>
              )}
            </div>
          ))}
          <div ref={messagesEndRef} />
        </CardContent>

        {/* Input */}
        <div className="border-t border-border/40 p-4">
          <div className="flex gap-2">
            <Input
              placeholder="Type your message..."
              value={inputMessage}
              onChange={(e) => setInputMessage(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !isLoading) handleSendMessage()
              }}
              className="flex-1"
              disabled={isLoading}
            />
            <Button onClick={handleSendMessage} disabled={!inputMessage.trim() || isLoading}>
              {isLoading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Send className="h-4 w-4" />}
            </Button>
          </div>
        </div>
      </Card>
    </div>
  )
}
