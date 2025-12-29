"use client"

import type React from "react"

import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Badge } from "@/components/ui/badge"
import { BookOpen, Zap, GraduationCap, Wrench } from "lucide-react"

interface ResponseMode {
  id: "detailed" | "concise" | "educational" | "troubleshooting"
  label: string
  description: string
  icon: React.ReactNode
  color: string
}

const RESPONSE_MODES: ResponseMode[] = [
  {
    id: "detailed",
    label: "Detailed",
    description: "Comprehensive explanations with technical depth",
    icon: <BookOpen className="h-4 w-4" />,
    color: "bg-blue-500",
  },
  {
    id: "concise",
    label: "Concise",
    description: "Direct, focused answers",
    icon: <Zap className="h-4 w-4" />,
    color: "bg-green-500",
  },
  {
    id: "educational",
    label: "Educational",
    description: "Learning-focused with examples",
    icon: <GraduationCap className="h-4 w-4" />,
    color: "bg-purple-500",
  },
  {
    id: "troubleshooting",
    label: "Troubleshooting",
    description: "Problem-solving approach",
    icon: <Wrench className="h-4 w-4" />,
    color: "bg-orange-500",
  },
]

interface ResponseModeSelectorProps {
  selectedMode: string
  onModeChange: (mode: string) => void
  className?: string
}

export function ResponseModeSelector({ selectedMode, onModeChange, className }: ResponseModeSelectorProps) {
  return (
    <Card className={className}>
      <CardContent className="p-4">
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="text-sm font-medium">Response Mode:</span>
            <Badge variant="secondary" className="text-xs">
              {RESPONSE_MODES.find((mode) => mode.id === selectedMode)?.label}
            </Badge>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {RESPONSE_MODES.map((mode) => (
              <Button
                key={mode.id}
                variant={selectedMode === mode.id ? "default" : "outline"}
                size="sm"
                className="h-auto p-3 flex flex-col items-start gap-1"
                onClick={() => onModeChange(mode.id)}
              >
                <div className="flex items-center gap-2 w-full">
                  {mode.icon}
                  <span className="font-medium text-xs">{mode.label}</span>
                </div>
                <span className="text-xs text-left opacity-80 leading-tight">{mode.description}</span>
              </Button>
            ))}
          </div>
        </div>
      </CardContent>
    </Card>
  )
}
