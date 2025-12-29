"use client"

import type React from "react"

import { useState, useRef } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { ScrollArea } from "@/components/ui/scroll-area"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Upload, ImageIcon, Zap, FileImage, X, Eye, MessageSquare } from "lucide-react"

interface AnalysisResult {
  id: string
  filename: string
  imageUrl: string
  analysis: {
    detectedElements: DetectedElement[]
    textExtraction: string
    summary: string
    confidence: number
  }
  timestamp: Date
}

interface DetectedElement {
  type: "instrument" | "equipment" | "piping" | "valve" | "text" | "symbol"
  label: string
  confidence: number
  position: { x: number; y: number; width: number; height: number }
  description: string
}

export function ImageAnalyzer() {
  const [analyses, setAnalyses] = useState<AnalysisResult[]>([])
  const [isAnalyzing, setIsAnalyzing] = useState(false)
  const [selectedAnalysis, setSelectedAnalysis] = useState<AnalysisResult | null>(null)
  const [analysisProgress, setAnalysisProgress] = useState(0)
  const fileInputRef = useRef<HTMLInputElement>(null)

  const handleFileUpload = async (files: FileList) => {
    if (files.length === 0) return

    const file = files[0]
    if (!file.type.startsWith("image/")) {
      alert("Please select an image file")
      return
    }

    setIsAnalyzing(true)
    setAnalysisProgress(0)

    try {
      // Create preview URL
      const imageUrl = URL.createObjectURL(file)

      // Simulate analysis progress
      const progressInterval = setInterval(() => {
        setAnalysisProgress((prev) => {
          if (prev >= 90) {
            clearInterval(progressInterval)
            return 90
          }
          return prev + 10
        })
      }, 300)

      // Upload and analyze image
      const formData = new FormData()
      formData.append("image", file)

      const response = await fetch("/api/images/analyze", {
        method: "POST",
        body: formData,
      })

      clearInterval(progressInterval)
      setAnalysisProgress(100)

      if (!response.ok) {
        throw new Error("Failed to analyze image")
      }

      const result = await response.json()

      const analysisResult: AnalysisResult = {
        id: Date.now().toString(),
        filename: file.name,
        imageUrl,
        analysis: result.analysis,
        timestamp: new Date(),
      }

      setAnalyses((prev) => [analysisResult, ...prev])
      setSelectedAnalysis(analysisResult)
    } catch (error) {
      console.error("Error analyzing image:", error)
      alert("Failed to analyze image. Please try again.")
    } finally {
      setIsAnalyzing(false)
      setAnalysisProgress(0)
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileUpload(files)
    }
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileUpload(files)
    }
  }

  const removeAnalysis = (id: string) => {
    setAnalyses((prev) => prev.filter((analysis) => analysis.id !== id))
    if (selectedAnalysis?.id === id) {
      setSelectedAnalysis(null)
    }
  }

  const askAboutImage = (analysis: AnalysisResult) => {
    // This would integrate with the chat interface
    const question = `Analyze this P&ID diagram: ${analysis.filename}. What can you tell me about the process flow and instrumentation shown?`
    // You could emit an event or call a parent function to add this to the chat
    console.log("Ask about image:", question)
  }

  return (
    <div className="space-y-6">
      {/* Upload Area */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ImageIcon className="h-5 w-5" />
            P&ID Image Analysis
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div
            className="border-2 border-dashed rounded-lg p-8 text-center transition-colors hover:border-muted-foreground/50"
            onDrop={handleDrop}
            onDragOver={(e) => e.preventDefault()}
          >
            <Upload className="mx-auto h-12 w-12 text-muted-foreground mb-4" />
            <h3 className="text-lg font-semibold mb-2">Upload P&ID Diagram</h3>
            <p className="text-muted-foreground mb-4">Drag and drop an image file here, or click to select</p>
            <input ref={fileInputRef} type="file" accept="image/*" onChange={handleFileSelect} className="hidden" />
            <Button onClick={() => fileInputRef.current?.click()} disabled={isAnalyzing}>
              <FileImage className="h-4 w-4 mr-2" />
              Select Image
            </Button>
          </div>

          {isAnalyzing && (
            <div className="mt-4">
              <div className="flex items-center gap-2 mb-2">
                <Zap className="h-4 w-4 animate-pulse" />
                <span className="text-sm font-medium">Analyzing P&ID diagram...</span>
              </div>
              <Progress value={analysisProgress} className="w-full" />
            </div>
          )}
        </CardContent>
      </Card>

      {/* Analysis Results */}
      {analyses.length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Analysis List */}
          <Card>
            <CardHeader>
              <CardTitle>Analysis History</CardTitle>
            </CardHeader>
            <CardContent>
              <ScrollArea className="h-[400px]">
                <div className="space-y-3">
                  {analyses.map((analysis) => (
                    <Card
                      key={analysis.id}
                      className={`cursor-pointer transition-colors ${
                        selectedAnalysis?.id === analysis.id ? "ring-2 ring-primary" : "hover:bg-muted/50"
                      }`}
                      onClick={() => setSelectedAnalysis(analysis)}
                    >
                      <CardContent className="p-4">
                        <div className="flex items-start justify-between">
                          <div className="flex-1 min-w-0">
                            <h4 className="font-medium truncate">{analysis.filename}</h4>
                            <p className="text-sm text-muted-foreground mt-1">
                              {analysis.analysis.detectedElements.length} elements detected
                            </p>
                            <div className="flex items-center gap-2 mt-2">
                              <Badge variant="secondary" className="text-xs">
                                {Math.round(analysis.analysis.confidence * 100)}% confidence
                              </Badge>
                              <span className="text-xs text-muted-foreground">
                                {analysis.timestamp.toLocaleDateString()}
                              </span>
                            </div>
                          </div>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                askAboutImage(analysis)
                              }}
                            >
                              <MessageSquare className="h-4 w-4" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="sm"
                              onClick={(e) => {
                                e.stopPropagation()
                                removeAnalysis(analysis.id)
                              }}
                            >
                              <X className="h-4 w-4" />
                            </Button>
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                  ))}
                </div>
              </ScrollArea>
            </CardContent>
          </Card>

          {/* Selected Analysis Details */}
          {selectedAnalysis && (
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Eye className="h-5 w-5" />
                  Analysis Details
                </CardTitle>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="overview" className="w-full">
                  <TabsList className="grid w-full grid-cols-3">
                    <TabsTrigger value="overview">Overview</TabsTrigger>
                    <TabsTrigger value="elements">Elements</TabsTrigger>
                    <TabsTrigger value="image">Image</TabsTrigger>
                  </TabsList>

                  <TabsContent value="overview" className="space-y-4">
                    <div>
                      <h4 className="font-medium mb-2">Summary</h4>
                      <p className="text-sm text-muted-foreground">{selectedAnalysis.analysis.summary}</p>
                    </div>

                    <div>
                      <h4 className="font-medium mb-2">Extracted Text</h4>
                      <div className="bg-muted p-3 rounded text-sm">
                        {selectedAnalysis.analysis.textExtraction || "No text detected"}
                      </div>
                    </div>

                    <div>
                      <h4 className="font-medium mb-2">Statistics</h4>
                      <div className="grid grid-cols-2 gap-4 text-sm">
                        <div>
                          <span className="text-muted-foreground">Elements:</span>
                          <span className="ml-2 font-medium">{selectedAnalysis.analysis.detectedElements.length}</span>
                        </div>
                        <div>
                          <span className="text-muted-foreground">Confidence:</span>
                          <span className="ml-2 font-medium">
                            {Math.round(selectedAnalysis.analysis.confidence * 100)}%
                          </span>
                        </div>
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="elements" className="space-y-4">
                    <ScrollArea className="h-[300px]">
                      <div className="space-y-3">
                        {selectedAnalysis.analysis.detectedElements.map((element, index) => (
                          <Card key={index}>
                            <CardContent className="p-3">
                              <div className="flex items-start justify-between">
                                <div className="flex-1">
                                  <div className="flex items-center gap-2 mb-1">
                                    <Badge variant="outline" className="text-xs">
                                      {element.type}
                                    </Badge>
                                    <span className="font-medium text-sm">{element.label}</span>
                                  </div>
                                  <p className="text-xs text-muted-foreground">{element.description}</p>
                                </div>
                                <Badge variant="secondary" className="text-xs">
                                  {Math.round(element.confidence * 100)}%
                                </Badge>
                              </div>
                            </CardContent>
                          </Card>
                        ))}
                      </div>
                    </ScrollArea>
                  </TabsContent>

                  <TabsContent value="image" className="space-y-4">
                    <div className="relative">
                      <img
                        src={selectedAnalysis.imageUrl || "/placeholder.svg"}
                        alt={selectedAnalysis.filename}
                        className="w-full h-auto max-h-[400px] object-contain rounded border"
                      />
                    </div>
                    <Button onClick={() => askAboutImage(selectedAnalysis)} className="w-full">
                      <MessageSquare className="h-4 w-4 mr-2" />
                      Ask Questions About This Diagram
                    </Button>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          )}
        </div>
      )}
    </div>
  )
}
