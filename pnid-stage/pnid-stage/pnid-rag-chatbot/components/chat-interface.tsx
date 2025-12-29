"use client"

import type React from "react"

import { useState, useRef, useEffect } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Card, CardContent } from "@/components/ui/card"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Badge } from "@/components/ui/badge"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Send, Bot, User, ChevronDown, ChevronUp, FileText, Lightbulb, RefreshCw, Sparkles, Zap, Brain, Star, Mic, Paperclip } from "lucide-react"

interface SourceReference {
  source: string
  chunkIndex: number
  relevanceScore: number
  content: string
}

interface Message {
  id: string
  content: string
  role: "user" | "assistant"
  timestamp: Date
  sources?: SourceReference[]
  processingTime?: number
}

const SUGGESTED_QUERIES = [
  "Quels sont les symboles P&ID standard pour les vannes de régulation ?",
  "Comment interpréter les tags d'instruments comme FT-101 ?",
  "Quelles sont les exigences de sécurité pour les systèmes de décharge de pression ?",
  "Expliquez la différence entre les diagrammes PID et P&ID",
  "Quelles sont les normes ISA pour les symboles d'instrumentation ?",
  "Comment représenter les systèmes d'arrêt d'urgence ?",
  "Quelle est la signification des codes de couleur dans les P&ID ?",
  "Comment dimensionner les lignes de tuyauterie ?",
  "Quels sont les standards pour les instruments de mesure ?"
]

const QUICK_ACTIONS = [
  { icon: Lightbulb, label: "Suggestion", color: "text-warning" },
  { icon: FileText, label: "Documentation", color: "text-info" },
  { icon: Zap, label: "Analyse rapide", color: "text-accent" },
  { icon: Star, label: "Favoris", color: "text-secondary" }
]

export function ChatInterface() {
  const [messages, setMessages] = useState<Message[]>([])
  const [input, setInput] = useState("")
  const [isLoading, setIsLoading] = useState(false)
  const [expandedSources, setExpandedSources] = useState<{ [messageId: string]: boolean }>({})
  const [isTyping, setIsTyping] = useState(false)
  const scrollAreaRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (scrollAreaRef.current) {
      scrollAreaRef.current.scrollTop = scrollAreaRef.current.scrollHeight
    }
  }, [messages])

  useEffect(() => {
    inputRef.current?.focus()
  }, [])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!input.trim() || isLoading) return

    const userMessage: Message = {
      id: Date.now().toString(),
      content: input,
      role: "user",
      timestamp: new Date(),
    }

    setMessages((prev) => [...prev, userMessage])
    setInput("")
    setIsLoading(true)
    setIsTyping(true)

    const startTime = Date.now()

    try {
      const response = await fetch("/api/chat", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ message: input }),
      })

      if (!response.ok) {
        throw new Error("Failed to get response")
      }

      const data = await response.json()
      const processingTime = Date.now() - startTime

      // Simulation d'effet de frappe
      setTimeout(() => {
        setIsTyping(false)
        const assistantMessage: Message = {
          id: (Date.now() + 1).toString(),
          content: data.response,
          role: "assistant",
          timestamp: new Date(),
          sources: data.sources || [],
          processingTime,
        }
        setMessages((prev) => [...prev, assistantMessage])
      }, 1000)

    } catch (error) {
      console.error("Error:", error)
      setIsTyping(false)
      const errorMessage: Message = {
        id: (Date.now() + 1).toString(),
        content: "Désolé, j'ai rencontré une erreur. Veuillez réessayer.",
        role: "assistant",
        timestamp: new Date(),
      }
      setMessages((prev) => [...prev, errorMessage])
    } finally {
      setIsLoading(false)
    }
  }

  const handleSuggestedQuery = (query: string) => {
    setInput(query)
    inputRef.current?.focus()
  }

  const toggleSources = (messageId: string) => {
    setExpandedSources((prev) => ({
      ...prev,
      [messageId]: !prev[messageId],
    }))
  }

  const clearChat = () => {
    setMessages([])
    setExpandedSources({})
    inputRef.current?.focus()
  }

  return (
      <div className="flex flex-col h-[750px] bg-white rounded-xl border border-border shadow-lg overflow-hidden">
        {/* Header avec design futuriste */}
        <div className="flex items-center justify-between p-6 border-b bg-gradient-to-r from-primary to-secondary text-white relative overflow-hidden flex-shrink-0">
          <div className="absolute inset-0 bg-gradient-to-r from-primary/90 to-secondary/90"></div>
          <div className="flex items-center space-x-4 relative z-10">
            <div className="flex items-center justify-center w-12 h-12 bg-white/20 rounded-full backdrop-blur-sm">
              <Brain className="h-6 w-6 text-white" />
            </div>
            <div>
              <h3 className="font-bold text-lg flex items-center gap-2">
                ARIA - Assistant P&ID
                <Sparkles className="h-4 w-4 animate-pulse" />
              </h3>
              <p className="text-white/90 text-sm">Assistant Robotique Industriel Avancé • GPT-4 Turbo</p>
            </div>
          </div>

          <div className="flex items-center space-x-3 relative z-10">
            <Badge variant="secondary" className="bg-white/20 text-white border-white/30 backdrop-blur-sm">
              <div className="w-2 h-2 bg-green-400 rounded-full mr-2 animate-pulse" />
              En ligne
            </Badge>
            {messages.length > 0 && (
                <Button
                    variant="outline"
                    size="sm"
                    onClick={clearChat}
                    className="bg-white/10 border-white/30 text-white hover:bg-white/20 backdrop-blur-sm"
                >
                  <RefreshCw className="h-4 w-4 mr-2" />
                  Nouveau
                </Button>
            )}
          </div>
        </div>

        {/* Zone de chat avec scrollbar personnalisée - Hauteur flexible */}
        <div className="flex-1 overflow-hidden bg-gray-50">
          <ScrollArea className="h-full p-6" ref={scrollAreaRef}>
            <div className="space-y-6 min-h-full">
              {messages.length === 0 && (
                  <div className="text-center py-12 space-y-8">
                    {/* Avatar IA avec effets */}
                    <div className="relative mx-auto w-24 h-24">
                      <div className="absolute inset-0 bg-gradient-to-r from-primary to-secondary rounded-full opacity-20 animate-pulse"></div>
                      <div className="relative w-full h-full bg-gradient-to-br from-primary to-secondary rounded-full flex items-center justify-center shadow-lg">
                        <Brain className="h-12 w-12 text-white animate-float" />
                      </div>
                      <div className="absolute -top-2 -right-2 w-6 h-6 bg-green-500 rounded-full flex items-center justify-center shadow-md">
                        <Zap className="h-3 w-3 text-white" />
                      </div>
                    </div>

                    <div className="space-y-4">
                      <h4 className="text-2xl font-bold text-gray-800">
                        Bonjour ! Je suis ARIA, votre assistant P&ID
                      </h4>
                      <p className="text-gray-600 max-w-md mx-auto leading-relaxed">
                        Je suis spécialisé dans l'analyse de diagrammes P&ID, les normes industrielles
                        et l'instrumentation. Posez-moi vos questions techniques !
                      </p>
                    </div>

                    {/* Actions rapides */}
                    <div className="flex justify-center gap-3 mb-6">
                      {QUICK_ACTIONS.map((action, index) => (
                          <Button
                              key={index}
                              variant="outline"
                              size="sm"
                              className="bg-white border-primary/20 hover:bg-primary/5 shadow-sm"
                          >
                            <action.icon className={`h-4 w-4 mr-2 ${action.color}`} />
                            {action.label}
                          </Button>
                      ))}
                    </div>

                    {/* Questions suggérées avec design moderne */}
                    <div className="space-y-4">
                      <div className="flex items-center gap-2 justify-center text-sm text-gray-600">
                        <Lightbulb className="h-4 w-4 text-warning animate-pulse" />
                        <span>Questions populaires :</span>
                      </div>
                      <div className="grid gap-3 max-w-3xl mx-auto">
                        {SUGGESTED_QUERIES.slice(0, 3).map((query, index) => (
                            <Button
                                key={index}
                                variant="outline"
                                size="sm"
                                className="text-left justify-start h-auto p-4 whitespace-normal bg-white border-gray-200 hover:border-primary/50 hover:bg-primary/5 shadow-sm transition-all duration-300"
                                onClick={() => handleSuggestedQuery(query)}
                            >
                              <div className="flex items-start gap-3">
                                <div className="w-2 h-2 bg-gradient-to-r from-primary to-secondary rounded-full mt-2 flex-shrink-0"></div>
                                <span className="text-sm text-gray-700">{query}</span>
                              </div>
                            </Button>
                        ))}
                      </div>
                    </div>
                  </div>
              )}

              {/* Messages avec design amélioré - Hauteur automatique */}
              {messages.map((message, index) => (
                  <div key={message.id} className={`flex gap-4 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                    <div className={`max-w-[85%] ${message.role === "user" ? "order-2" : "order-1"}`}>
                      {/* Avatar */}
                      <div className={`flex items-center gap-3 mb-2 ${message.role === "user" ? "justify-end" : "justify-start"}`}>
                        <div className={`w-8 h-8 rounded-full flex items-center justify-center shadow-md ${
                            message.role === "user"
                                ? "bg-gradient-to-r from-secondary to-accent"
                                : "bg-gradient-to-r from-primary to-secondary"
                        }`}>
                          {message.role === "assistant" ? (
                              <Brain className="h-4 w-4 text-white" />
                          ) : (
                              <User className="h-4 w-4 text-white" />
                          )}
                        </div>
                        <span className="text-xs text-gray-600 font-medium">
                      {message.role === "assistant" ? "ARIA" : "Vous"}
                    </span>
                      </div>

                      {/* Bulle de message - Hauteur automatique */}
                      <Card className={`shadow-md border-0 ${
                          message.role === "user"
                              ? "bg-gradient-to-r from-secondary to-accent text-white"
                              : "bg-white border border-gray-200"
                      }`}>
                        <CardContent className="p-4">
                          {/* Contenu du message avec hauteur automatique */}
                          <div className="w-full">
                            <div className={`text-sm leading-relaxed whitespace-pre-wrap break-words ${
                                message.role === "user" ? "text-white" : "text-gray-800"
                            }`}>
                              {message.content}
                            </div>
                          </div>

                          {/* Sources avec design amélioré */}
                          {message.role === "assistant" && message.sources && message.sources.length > 0 && (
                              <div className="mt-4 pt-4 border-t border-gray-200">
                                <Collapsible
                                    open={expandedSources[message.id]}
                                    onOpenChange={() => toggleSources(message.id)}
                                >
                                  <CollapsibleTrigger asChild>
                                    <Button variant="ghost" size="sm" className="h-auto p-0 font-normal hover:bg-primary/5 text-gray-600">
                                      <FileText className="h-4 w-4 mr-2 text-primary" />
                                      <span className="text-xs">
                                  {message.sources.length} source{message.sources.length !== 1 ? "s" : ""} utilisée{message.sources.length !== 1 ? "s" : ""}
                                </span>
                                      {expandedSources[message.id] ? (
                                          <ChevronUp className="h-4 w-4 ml-2" />
                                      ) : (
                                          <ChevronDown className="h-4 w-4 ml-2" />
                                      )}
                                    </Button>
                                  </CollapsibleTrigger>
                                  <CollapsibleContent className="mt-3 space-y-2">
                                    {message.sources.map((source, sourceIndex) => (
                                        <div key={sourceIndex} className="text-xs p-3 bg-gray-50 rounded-lg border border-gray-200">
                                          <div className="flex items-center justify-between mb-2">
                                            <span className="font-medium truncate text-gray-800">{source.source}</span>
                                            <Badge variant="secondary" className="text-xs bg-primary/10 text-primary border-primary/20">
                                              {Math.round(source.relevanceScore * 100)}% pertinence
                                            </Badge>
                                          </div>
                                          <p className="text-gray-600 line-clamp-2">{source.content}</p>
                                        </div>
                                    ))}
                                  </CollapsibleContent>
                                </Collapsible>
                              </div>
                          )}

                          {/* Métadonnées du message */}
                          <div className={`flex items-center justify-between mt-3 text-xs ${
                              message.role === "user" ? "text-white/80" : "text-gray-500"
                          }`}>
                            <span>{message.timestamp.toLocaleTimeString('fr-FR')}</span>
                            {message.processingTime && (
                                <Badge variant="outline" className="text-xs bg-success/10 text-success border-success/20">
                                  <Zap className="h-3 w-3 mr-1" />
                                  {(message.processingTime / 1000).toFixed(1)}s
                                </Badge>
                            )}
                          </div>
                        </CardContent>
                      </Card>
                    </div>
                  </div>
              ))}

              {/* Indicateur de frappe avec animation */}
              {(isLoading || isTyping) && (
                  <div className="flex justify-start">
                    <div className="flex items-center gap-3 mb-2">
                      <div className="w-8 h-8 bg-gradient-to-r from-primary to-secondary rounded-full flex items-center justify-center shadow-md">
                        <Brain className="h-4 w-4 text-white" />
                      </div>
                      <span className="text-xs text-gray-600 font-medium">ARIA</span>
                    </div>
                    <Card className="bg-white border border-gray-200 shadow-md ml-11">
                      <CardContent className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="flex gap-1">
                            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" />
                            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0.1s" }} />
                            <div className="w-2 h-2 bg-primary rounded-full animate-bounce" style={{ animationDelay: "0.2s" }} />
                          </div>
                          <span className="text-xs text-gray-600">ARIA réfléchit...</span>
                        </div>
                      </CardContent>
                    </Card>
                  </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Zone de saisie avec design moderne - Hauteur fixe */}
        <div className="border-t bg-white p-6 flex-shrink-0">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="flex items-center gap-3">
              <div className="relative flex-1">
                <Input
                    ref={inputRef}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder="Posez votre question sur les P&ID..."
                    disabled={isLoading}
                    className="pr-24 h-12 text-base bg-gray-50 border-gray-300 focus:border-primary focus:ring-primary/20"
                />
                <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                  <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 hover:bg-primary/10"
                  >
                    <Paperclip className="h-4 w-4 text-gray-500" />
                  </Button>
                  <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="h-8 w-8 p-0 hover:bg-primary/10"
                  >
                    <Mic className="h-4 w-4 text-gray-500" />
                  </Button>
                </div>
              </div>
              <Button
                  type="submit"
                  disabled={!input.trim() || isLoading}
                  className="h-12 px-6 bg-gradient-to-r from-primary to-secondary hover:from-primary/90 hover:to-secondary/90 text-white shadow-md"
              >
                {isLoading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                ) : (
                    <Send className="h-4 w-4" />
                )}
              </Button>
            </div>

            {/* Suggestions rapides */}
            {messages.length === 0 && (
                <div className="flex flex-wrap gap-2">
                  {SUGGESTED_QUERIES.slice(3, 6).map((query, index) => (
                      <Button
                          key={index}
                          variant="outline"
                          size="sm"
                          onClick={() => handleSuggestedQuery(query)}
                          className="text-xs h-8 bg-primary/5 border-primary/20 hover:bg-primary/10 text-primary"
                      >
                        {query.split(' ').slice(0, 4).join(' ')}...
                      </Button>
                  ))}
                </div>
            )}

            {/* Indicateurs de statut */}
            <div className="flex items-center justify-between text-xs text-gray-500">
              <div className="flex items-center gap-4">
                <span className="flex items-center gap-1">
                  <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
                  Connecté
                </span>
                <span>GPT-4 Turbo</span>
                <span>Réponse &lt; 2s</span>
              </div>
              <div className="flex items-center gap-2">
                <Sparkles className="h-3 w-3 text-primary" />
                <span>ARIA - IA spécialisée P&ID</span>
              </div>
            </div>
          </form>
        </div>
      </div>
  )
}
