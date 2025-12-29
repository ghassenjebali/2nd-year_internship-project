"use client"

import type React from "react"
import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Progress } from "@/components/ui/progress"
import { Badge } from "@/components/ui/badge"
import { Upload, File, X, CheckCircle, AlertCircle, FileText, Image as ImageIcon, Archive, Zap, Sparkles, Brain, Shield, Clock, Database } from "lucide-react"

interface UploadedDocument {
  id: string
  name: string
  size: number
  status: "uploading" | "processing" | "completed" | "error"
  progress: number
  type?: string
  processingStage?: string
}

const getFileIcon = (fileName: string) => {
  const extension = fileName.split('.').pop()?.toLowerCase()
  switch (extension) {
    case 'pdf':
      return <FileText className="h-6 w-6 text-red-500" />
    case 'jpg':
    case 'jpeg':
    case 'png':
    case 'gif':
      return <ImageIcon className="h-6 w-6 text-primary" />
    case 'zip':
    case 'rar':
      return <Archive className="h-6 w-6 text-warning" />
    default:
      return <File className="h-6 w-6 text-muted-foreground" />
  }
}

const formatFileSize = (bytes: number) => {
  if (bytes === 0) return '0 Bytes'
  const k = 1024
  const sizes = ['Bytes', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

const PROCESSING_STAGES = [
  { stage: "upload", label: "Téléchargement", icon: Upload },
  { stage: "scan", label: "Analyse", icon: Brain },
  { stage: "extract", label: "Extraction", icon: Zap },
  { stage: "index", label: "Indexation", icon: Database },
  { stage: "complete", label: "Terminé", icon: CheckCircle }
]

const FILE_TYPES = [
  { ext: "PDF", color: "bg-red-500/10 text-red-600 border-red-500/20", icon: FileText },
  { ext: "JPG/PNG", color: "bg-primary/10 text-primary border-primary/20", icon: ImageIcon },
  { ext: "ZIP/RAR", color: "bg-warning/10 text-warning border-warning/20", icon: Archive },
  { ext: "DOCX", color: "bg-success/10 text-success border-success/20", icon: FileText },
  { ext: "DWG", color: "bg-accent/10 text-accent border-accent/20", icon: File },
  { ext: "XLSX", color: "bg-info/10 text-info border-info/20", icon: File }
]

export function DocumentUpload() {
  const [documents, setDocuments] = useState<UploadedDocument[]>([])
  const [isDragging, setIsDragging] = useState(false)
  const [uploadStats, setUploadStats] = useState({
    totalFiles: 0,
    totalSize: 0,
    processed: 0
  })

  const handleFileUpload = async (files: FileList) => {
    const newDocuments: UploadedDocument[] = Array.from(files).map((file) => ({
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      name: file.name,
      size: file.size,
      status: "uploading",
      progress: 0,
      type: file.type,
      processingStage: "upload"
    }))

    setDocuments((prev) => [...prev, ...newDocuments])
    setUploadStats(prev => ({
      ...prev,
      totalFiles: prev.totalFiles + newDocuments.length,
      totalSize: prev.totalSize + newDocuments.reduce((sum, doc) => sum + doc.size, 0)
    }))

    for (const doc of newDocuments) {
      const file = Array.from(files).find((f) => f.name === doc.name)
      if (!file) continue

      try {
        const formData = new FormData()
        formData.append("file", file)

        // Envoi réel au backend
        const response = await fetch("http://localhost:5000/api/documents/upload", {
          method: "POST",
          body: formData,
        })


        if (!response.ok) throw new Error("Upload échoué")

        // Mettre à jour le statut du fichier après upload
        setDocuments((prev) =>
            prev.map((d) =>
                d.id === doc.id
                    ? { ...d, progress: 100, status: "completed", processingStage: "complete" }
                    : d
            )
        )
        setUploadStats(prev => ({ ...prev, processed: prev.processed + 1 }))

      } catch (error) {
        console.error("Upload error:", error)
        setDocuments((prev) =>
            prev.map((d) =>
                d.id === doc.id
                    ? { ...d, status: "error", progress: 0, processingStage: "error" }
                    : d
            )
        )
      }
    }
  }

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
    const files = e.dataTransfer.files
    if (files.length > 0) {
      handleFileUpload(files)
    }
  }

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(true)
  }

  const handleDragLeave = (e: React.DragEvent) => {
    e.preventDefault()
    setIsDragging(false)
  }

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files
    if (files && files.length > 0) {
      handleFileUpload(files)
    }
  }

  const removeDocument = (id: string) => {
    const doc = documents.find(d => d.id === id)
    if (doc) {
      setUploadStats(prev => ({
        ...prev,
        totalFiles: prev.totalFiles - 1,
        totalSize: prev.totalSize - doc.size,
        processed: doc.status === "completed" ? prev.processed - 1 : prev.processed
      }))
    }
    setDocuments((prev) => prev.filter((doc) => doc.id !== id))
  }

  const getStatusBadge = (doc: UploadedDocument) => {
    switch (doc.status) {
      case "uploading":
        return (
            <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20">
              <Upload className="h-3 w-3 mr-1" />
              Téléchargement...
            </Badge>
        )
      case "processing":
        const currentStage = PROCESSING_STAGES.find(s => s.stage === doc.processingStage)
        return (
            <Badge variant="secondary" className="bg-warning/10 text-warning border-warning/20">
              {currentStage && <currentStage.icon className="h-3 w-3 mr-1" />}
              {currentStage?.label || "Traitement..."}
            </Badge>
        )
      case "completed":
        return (
            <Badge variant="secondary" className="status-online text-white border-0">
              <CheckCircle className="h-3 w-3 mr-1" />
              Terminé
            </Badge>
        )
      case "error":
        return (
            <Badge variant="destructive" className="status-error text-white border-0">
              <AlertCircle className="h-3 w-3 mr-1" />
              Erreur
            </Badge>
        )
      default:
        return null
    }
  }

  return (
      <div className="space-y-8">
        {/* Statistiques en temps réel */}
        {uploadStats.totalFiles > 0 && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              {[
                { label: "Fichiers", value: uploadStats.totalFiles, icon: File, color: "text-primary" },
                { label: "Taille totale", value: formatFileSize(uploadStats.totalSize), icon: Database, color: "text-secondary" },
                { label: "Traités", value: uploadStats.processed, icon: CheckCircle, color: "text-success" },
                { label: "Taux", value: `${Math.round((uploadStats.processed / uploadStats.totalFiles) * 100)}%`, icon: Zap, color: "text-accent" }
              ].map((stat, index) => (
                  <Card key={index} className="magic-card p-4 text-center">
                    <stat.icon className={`h-6 w-6 mx-auto mb-2 ${stat.color}`} />
                    <div className="text-lg font-bold">{stat.value}</div>
                    <div className="text-xs text-muted-foreground">{stat.label}</div>
                  </Card>
              ))}
            </div>
        )}

        {/* Zone de téléchargement */}
        <div
            className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-500 overflow-hidden ${
                isDragging
                    ? "border-primary bg-primary/10 scale-105 shadow-2xl"
                    : "border-muted-foreground/25 hover:border-primary/50 hover:bg-primary/5"
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
        >
          <div className="absolute inset-0 particles-bg opacity-30"></div>
          <div className="relative z-10 flex flex-col items-center space-y-6">
            <div className={`relative flex items-center justify-center w-20 h-20 rounded-full transition-all duration-500 ${
                isDragging
                    ? "immensus-gradient-primary scale-110 animate-pulse-glow"
                    : "bg-gradient-to-br from-muted/50 to-muted/30 hover:scale-105"
            }`}>
              <Upload className={`h-10 w-10 transition-all duration-500 ${
                  isDragging ? "text-white animate-bounce" : "text-muted-foreground"
              }`} />
              {isDragging && (
                  <div className="absolute inset-0 rounded-full bg-white/20 animate-ping"></div>
              )}
            </div>
            <div className="space-y-3">
              <h3 className={`text-2xl font-bold transition-all duration-300 ${
                  isDragging ? "immensus-gradient-text scale-105" : "text-foreground"
              }`}>
                {isDragging ? "Déposez vos fichiers maintenant !" : "Téléchargez vos documents P&ID"}
              </h3>
              <p className="text-muted-foreground max-w-lg leading-relaxed">
                Glissez-déposez vos fichiers ou cliquez pour sélectionner.
                Notre IA analysera automatiquement vos documents techniques.
              </p>
            </div>
            <div className="flex flex-col sm:flex-row gap-4">
              <Button
                  variant="default"
                  size="lg"
                  className="btn-magic px-8 py-3"
                  onClick={() => document.getElementById("file-upload")?.click()}
              >
                <Upload className="h-5 w-5 mr-2" />
                Sélectionner des fichiers
              </Button>
              <Button
                  variant="outline"
                  size="lg"
                  className="glass-effect border-primary/30 hover:bg-primary/10 px-8 py-3"
              >
                <Brain className="h-5 w-5 mr-2" />
                Analyse IA
              </Button>
              <input
                  id="file-upload"
                  type="file"
                  multiple
                  accept=".pdf,.jpg,.jpeg,.png,.zip,.rar,.docx,.dwg,.xlsx"
                  onChange={handleFileSelect}
                  className="hidden"
              />
            </div>
            <div className="flex flex-wrap justify-center gap-2">
              {FILE_TYPES.map((type, index) => (
                  <Badge
                      key={index}
                      variant="outline"
                      className={`${type.color} hover:scale-105 transition-transform cursor-pointer`}
                  >
                    <type.icon className="h-3 w-3 mr-1" />
                    {type.ext}
                  </Badge>
              ))}
            </div>
          </div>
        </div>

        {/* Liste des documents */}
        {documents.length > 0 && (
            <div className="space-y-6">
              <div className="flex items-center justify-between">
                <h4 className="text-xl font-bold immensus-gradient-text flex items-center gap-2">
                  <Database className="h-5 w-5" />
                  Documents en cours de traitement
                </h4>
                <Badge variant="secondary" className="bg-primary/10 text-primary border-primary/20 px-3 py-1">
                  {documents.length} fichier{documents.length !== 1 ? "s" : ""}
                </Badge>
              </div>
              <div className="grid gap-4">
                {documents.map((doc, index) => (
                    <Card key={doc.id} className="magic-card overflow-hidden animate-float" style={{ animationDelay: `${index * 0.1}s` }}>
                      <CardContent className="p-6">
                        <div className="flex items-center space-x-4">
                          <div className="flex-shrink-0 relative">
                            {getFileIcon(doc.name)}
                            {doc.status === "processing" && (
                                <div className="absolute -inset-1 bg-primary/20 rounded-full animate-ping"></div>
                            )}
                          </div>
                          <div className="flex-1 min-w-0 space-y-3">
                            <div className="flex items-center justify-between">
                              <div className="flex-1 min-w-0">
                                <p className="text-sm font-medium truncate">{doc.name}</p>
                                <div className="flex items-center gap-3 text-xs text-muted-foreground mt-1">
                                  <span>{formatFileSize(doc.size)}</span>
                                  <span>•</span>
                                  <span className="flex items-center gap-1">
                              <Clock className="h-3 w-3" />
                                    {new Date().toLocaleTimeString('fr-FR')}
                            </span>
                                </div>
                              </div>
                              <div className="flex items-center space-x-3">
                                {getStatusBadge(doc)}
                                <Button
                                    variant="ghost"
                                    size="sm"
                                    onClick={() => removeDocument(doc.id)}
                                    className="h-8 w-8 p-0 hover:bg-destructive/10 hover:text-destructive"
                                >
                                  <X className="h-4 w-4" />
                                </Button>
                              </div>
                            </div>
                            {(doc.status === "uploading" || doc.status === "processing") && (
                                <div className="space-y-2">
                                  <Progress value={doc.progress} className="h-2" />
                                  <div className="flex justify-between items-center">
                                    <div className="flex items-center gap-4">
                                      {PROCESSING_STAGES.map((stage, stageIndex) => (
                                          <div
                                              key={stage.stage}
                                              className={`flex items-center gap-1 text-xs transition-all duration-300 ${
                                                  doc.processingStage === stage.stage
                                                      ? "text-primary font-medium"
                                                      : stageIndex < PROCESSING_STAGES.findIndex(s => s.stage === doc.processingStage!)
                                                          ? "text-success"
                                                          : "text-muted-foreground"
                                              }`}
                                          >
                                            <stage.icon className="h-3 w-3" />
                                            <span>{stage.label}</span>
                                          </div>
                                      ))}
                                    </div>
                                    <span className="text-xs text-muted-foreground">
                                {Math.round(doc.progress)}%
                              </span>
                                  </div>
                                </div>
                            )}
                            {doc.status === "completed" && (
                                <div className="flex items-center gap-2 pt-2">
                                  <Button variant="outline" size="sm" className="h-8 text-xs">
                                    <Sparkles className="h-3 w-3 mr-1" />
                                    Analyser
                                  </Button>
                                  <Button variant="outline" size="sm" className="h-8 text-xs">
                                    <Brain className="h-3 w-3 mr-1" />
                                    Chat IA
                                  </Button>
                                  <Button variant="outline" size="sm" className="h-8 text-xs">
                                    <Shield className="h-3 w-3 mr-1" />
                                    Sécurité
                                  </Button>
                                </div>
                            )}
                          </div>
                        </div>
                      </CardContent>
                    </Card>
                ))}
              </div>
            </div>
        )}
      </div>
  )
}
