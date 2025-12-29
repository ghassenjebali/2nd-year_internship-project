"use client"

import { useState, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { MessageSquare, Clock, Trash2, Brain, Sparkles } from "lucide-react"

interface ChatSession {
  id: string
  title: string
  timestamp: Date
  messageCount: number
  lastMessage: string
}

export function ChatHistory() {
  const [sessions, setSessions] = useState<ChatSession[]>([])

  useEffect(() => {
    // Load chat history from localStorage
    const savedSessions = localStorage.getItem("pnid-chat-sessions")
    if (savedSessions) {
      try {
        const parsed = JSON.parse(savedSessions)
        setSessions(
            parsed.map((session: any) => ({
              ...session,
              timestamp: new Date(session.timestamp),
            })),
        )
      } catch (error) {
        console.error("Error loading chat history:", error)
      }
    }
  }, [])

  const deleteSession = (sessionId: string) => {
    const updatedSessions = sessions.filter((session) => session.id !== sessionId)
    setSessions(updatedSessions)
    localStorage.setItem("pnid-chat-sessions", JSON.stringify(updatedSessions))
  }

  const clearAllHistory = () => {
    setSessions([])
    localStorage.removeItem("pnid-chat-sessions")
  }

  if (sessions.length === 0) {
    return (
        <Card className="magic-card">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 immensus-gradient-text">
              <Clock className="h-5 w-5" />
              Historique des Conversations
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="text-center py-12 space-y-4">
              <div className="relative mx-auto w-16 h-16">
                <div className="absolute inset-0 immensus-gradient-primary rounded-full opacity-20 animate-pulse-glow"></div>
                <div className="relative w-full h-full bg-gradient-to-br from-primary/20 to-secondary/20 rounded-full flex items-center justify-center">
                  <MessageSquare className="h-8 w-8 text-primary" />
                </div>
              </div>
              <div className="space-y-2">
                <h4 className="font-medium text-foreground">Aucun historique pour le moment</h4>
                <p className="text-sm text-muted-foreground">Vos conversations avec l'assistant IA apparaîtront ici</p>
              </div>
              <Button variant="outline" className="magic-card border-primary/20 hover:bg-primary/5">
                <Brain className="h-4 w-4 mr-2 text-primary" />
                Commencer une conversation
              </Button>
            </div>
          </CardContent>
        </Card>
    )
  }

  return (
      <Card className="magic-card">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2 immensus-gradient-text">
              <Clock className="h-5 w-5" />
              Historique des Conversations
            </CardTitle>
            <Button
                variant="outline"
                size="sm"
                onClick={clearAllHistory}
                className="hover:bg-destructive/10 hover:text-destructive hover:border-destructive/20"
            >
              <Trash2 className="h-4 w-4 mr-2" />
              Tout effacer
            </Button>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Sparkles className="h-4 w-4 text-primary" />
            <span>{sessions.length} conversation{sessions.length !== 1 ? "s" : ""} sauvegardée{sessions.length !== 1 ? "s" : ""}</span>
          </div>
        </CardHeader>
        <CardContent>
          <ScrollArea className="h-[400px] custom-scrollbar">
            <div className="space-y-3">
              {sessions.map((session, index) => (
                  <Card
                      key={session.id}
                      className="magic-card cursor-pointer hover:scale-105 transition-all duration-300 animate-float border-primary/10"
                      style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <CardContent className="p-4">
                      <div className="flex items-start justify-between">
                        <div className="flex-1 min-w-0 space-y-2">
                          <div className="flex items-center gap-2">
                            <div className="w-2 h-2 immensus-gradient-primary rounded-full"></div>
                            <h4 className="font-medium truncate text-foreground">{session.title}</h4>
                          </div>
                          <p className="text-sm text-muted-foreground line-clamp-2 leading-relaxed">
                            {session.lastMessage}
                          </p>
                          <div className="flex items-center gap-3">
                            <Badge variant="secondary" className="text-xs bg-primary/10 text-primary border-primary/20">
                              <MessageSquare className="h-3 w-3 mr-1" />
                              {session.messageCount} message{session.messageCount !== 1 ? "s" : ""}
                            </Badge>
                            <span className="text-xs text-muted-foreground flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                              {session.timestamp.toLocaleDateString('fr-FR')}
                        </span>
                          </div>
                        </div>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={(e) => {
                              e.stopPropagation()
                              deleteSession(session.id)
                            }}
                            className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive ml-2"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
              ))}
            </div>
          </ScrollArea>

          {/* Footer avec statistiques */}
          <div className="mt-4 pt-4 border-t border-border/30">
            <div className="flex items-center justify-between text-xs text-muted-foreground">
              <span>Conversations automatiquement sauvegardées</span>
              <div className="flex items-center gap-1">
                <div className="w-2 h-2 bg-success rounded-full"></div>
                <span>Synchronisé</span>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
  )
}
