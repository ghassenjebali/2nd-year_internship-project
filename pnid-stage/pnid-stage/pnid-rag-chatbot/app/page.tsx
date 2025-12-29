import { ChatInterface } from "@/components/chat-interface"
import { DocumentUpload } from "@/components/document-upload"
import { DocumentManagementDashboard } from "@/components/document-management-dashboard"
import { ImageAnalyzer } from "@/components/image-analyzer"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Badge } from "@/components/ui/badge"
import { Separator } from "@/components/ui/separator"
import { Button } from "@/components/ui/button"
import Image from "next/image"
import { Sparkles, Zap, Brain, Shield, Rocket, Star, MessageCircle, Upload, Image as ImageIcon, BarChart3 } from "lucide-react"

export default function Home() {
  return (
      <div className="min-h-screen bg-gradient-to-br from-background via-background to-primary/5 particles-bg">
        {/* Header avec design ultra-moderne */}
        <header className="border-b glass-effect sticky top-0 z-50 backdrop-blur-xl">
          <div className="container mx-auto px-6 py-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="flex items-center space-x-3">
                  <div className="relative">
                    <Image
                        src="/687627d0-46eb-4a2f-b6b6-3ba347a77870.png"
                        alt="Immensus Logo"
                        width={140}
                        height={46}
                        className="h-10 w-auto animate-float"
                        priority
                    />
                    <div className="absolute -inset-1 immensus-gradient-primary rounded-lg opacity-20 blur-sm animate-pulse-glow"></div>
                  </div>
                  <Separator orientation="vertical" className="h-10 bg-gradient-to-b from-primary/50 to-secondary/50" />
                  <div className="space-y-1">
                    <h1 className="text-xl font-bold immensus-gradient-text">
                      P&ID Assistant IA
                    </h1>
                    <p className="text-xs text-muted-foreground flex items-center gap-1">
                      <Sparkles className="h-3 w-3 text-primary animate-pulse" />
                      Intelligence artificielle pour l'industrie
                    </p>
                  </div>
                </div>
              </div>
              <div className="flex items-center space-x-3">
                <Badge variant="secondary" className="status-online text-white border-0 px-3 py-1">
                  <div className="w-2 h-2 bg-white rounded-full mr-2 animate-pulse" />
                  En ligne
                </Badge>
                <Button variant="outline" size="sm" className="glass-effect border-primary/30 hover:bg-primary/10">
                  <Star className="h-4 w-4 mr-2" />
                  Premium
                </Button>
              </div>
            </div>
          </div>
        </header>

        <div className="container mx-auto px-6 py-8">
          {/* Hero Section avec tailles réduites */}
          <div className="mb-12 text-center space-y-4 relative">
            <div className="absolute inset-0 immensus-gradient-primary opacity-5 rounded-3xl blur-3xl"></div>
            <div className="relative max-w-4xl mx-auto">
              <div className="inline-flex items-center gap-2 bg-primary/10 text-primary px-3 py-1 rounded-full text-xs font-medium mb-3 animate-shimmer">
                <Zap className="h-3 w-3" />
                Nouvelle génération d'IA industrielle
              </div>

              <h2 className="text-2xl md:text-3xl lg:text-4xl font-bold mb-4 leading-tight">
                <span className="immensus-gradient-text">Assistant IA</span>
                <br />
                <span className="text-foreground">pour Diagrammes P&ID</span>
              </h2>

              <p className="text-sm md:text-base text-muted-foreground leading-relaxed max-w-2xl mx-auto mb-6">
                Révolutionnez votre approche des diagrammes de tuyauterie et d'instrumentation
                avec notre assistant IA de nouvelle génération.
              </p>

              {/* Statistiques avec tailles réduites */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
                {[
                  { icon: Brain, label: "IA Avancée", value: "GPT-4", color: "text-primary" },
                  { icon: Zap, label: "Réponses", value: "<2s", color: "text-secondary" },
                  { icon: Shield, label: "Précision", value: "99.5%", color: "text-accent" },
                  { icon: Rocket, label: "Documents", value: "1000+", color: "text-info" }
                ].map((stat, index) => (
                    <div key={index} className="magic-card p-3 text-center animate-float" style={{ animationDelay: `${index * 0.2}s` }}>
                      <stat.icon className={`h-6 w-6 mx-auto mb-1 ${stat.color}`} />
                      <div className="text-lg font-bold immensus-gradient-text">{stat.value}</div>
                      <div className="text-xs text-muted-foreground">{stat.label}</div>
                    </div>
                ))}
              </div>

              {/* Badges de fonctionnalités avec tailles réduites */}
              <div className="flex flex-wrap justify-center gap-2">
                {[
                  { icon: "🧠", text: "IA Conversationnelle", color: "bg-primary/10 text-primary border-primary/20" },
                  { icon: "📊", text: "Analyse Avancée", color: "bg-secondary/10 text-secondary border-secondary/20" },
                  { icon: "⚡", text: "Temps Réel", color: "bg-accent/10 text-accent border-accent/20" },
                  { icon: "🔒", text: "Sécurisé", color: "bg-success/10 text-success border-success/20" }
                ].map((badge, index) => (
                    <Badge
                        key={index}
                        variant="outline"
                        className={`px-3 py-1 text-xs font-medium ${badge.color} hover:scale-105 transition-transform cursor-pointer animate-float`}
                        style={{ animationDelay: `${index * 0.1}s` }}
                    >
                      <span className="mr-1">{badge.icon}</span>
                      {badge.text}
                    </Badge>
                ))}
              </div>
            </div>
          </div>

          {/* Onglets avec design moderne */}
          <Tabs defaultValue="chat" className="w-full">
            <TabsList className="grid w-full grid-cols-4 mb-8 glass-effect p-1 h-auto">
              {[
                { value: "chat", icon: MessageCircle, label: "Chat IA", color: "text-primary" },
                { value: "documents", icon: Upload, label: "Documents", color: "text-secondary" },
                { value: "images", icon: ImageIcon, label: "Images", color: "text-accent" },
                { value: "dashboard", icon: BarChart3, label: "Analytics", color: "text-info" }
              ].map((tab) => (
                  <TabsTrigger
                      key={tab.value}
                      value={tab.value}
                      className="data-[state=active]:bg-background data-[state=active]:shadow-lg data-[state=active]:scale-105 transition-all duration-300 p-4 flex flex-col items-center gap-2"
                  >
                    <tab.icon className={`h-5 w-5 ${tab.color}`} />
                    <span className="font-medium text-sm">{tab.label}</span>
                  </TabsTrigger>
              ))}
            </TabsList>

            <TabsContent value="chat" className="space-y-6">
              <div className="magic-card p-6 animate-float">
                <CardHeader className="pb-6 text-center">
                  <div className="flex items-center justify-center space-x-3 mb-4">
                    <div className="w-12 h-12 immensus-gradient-primary rounded-full flex items-center justify-center">
                      <Brain className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-xl immensus-gradient-text">Assistant IA Conversationnel</CardTitle>
                      <CardDescription className="text-sm mt-2">
                        Dialoguez naturellement avec notre IA spécialisée en P&ID
                      </CardDescription>
                    </div>
                  </div>

                  {/* Indicateurs de performance */}
                  <div className="flex justify-center gap-6 text-xs">
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 status-online rounded-full"></div>
                      <span>Modèle GPT-4 Turbo</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 status-processing rounded-full"></div>
                      <span>Réponse &lt; 2s</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <div className="w-2 h-2 status-online rounded-full"></div>
                      <span>Précision 99.5%</span>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <ChatInterface />
                </CardContent>
              </div>
            </TabsContent>

            <TabsContent value="documents" className="space-y-6">
              <div className="magic-card p-6 animate-float" style={{ animationDelay: "0.1s" }}>
                <CardHeader className="pb-6 text-center">
                  <div className="flex items-center justify-center space-x-3 mb-4">
                    <div className="w-12 h-12 immensus-gradient-secondary rounded-full flex items-center justify-center">
                      <Upload className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-xl">
                      <span className="bg-gradient-to-r from-secondary to-secondary/70 bg-clip-text text-transparent">
                        Gestion Intelligente des Documents
                      </span>
                      </CardTitle>
                      <CardDescription className="text-sm mt-2">
                        Téléchargez, analysez et indexez vos documents techniques automatiquement
                      </CardDescription>
                    </div>
                  </div>

                  {/* Formats supportés */}
                  <div className="flex justify-center gap-3 flex-wrap">
                    {["PDF", "DOCX", "PNG", "JPG", "ZIP", "DWG"].map((format, index) => (
                        <Badge key={format} variant="outline" className="bg-secondary/10 text-secondary border-secondary/20 text-xs">
                          {format}
                        </Badge>
                    ))}
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <DocumentUpload />
                </CardContent>
              </div>
            </TabsContent>

            <TabsContent value="images" className="space-y-6">
              <div className="magic-card p-6 animate-float" style={{ animationDelay: "0.2s" }}>
                <CardHeader className="pb-6 text-center">
                  <div className="flex items-center justify-center space-x-3 mb-4">
                    <div className="w-12 h-12 immensus-gradient-accent rounded-full flex items-center justify-center">
                      <ImageIcon className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-xl">
                      <span className="bg-gradient-to-r from-accent to-accent/70 bg-clip-text text-transparent">
                        Analyse Visuelle P&ID
                      </span>
                      </CardTitle>
                      <CardDescription className="text-sm mt-2">
                        Reconnaissance automatique des symboles et extraction d'informations
                      </CardDescription>
                    </div>
                  </div>

                  {/* Capacités d'analyse */}
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
                    {[
                      "Symboles ISA",
                      "Tags instruments",
                      "Lignes process",
                      "Équipements"
                    ].map((capability) => (
                        <div key={capability} className="flex items-center gap-2 bg-accent/10 px-3 py-2 rounded-lg">
                          <div className="w-2 h-2 bg-accent rounded-full"></div>
                          <span>{capability}</span>
                        </div>
                    ))}
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <ImageAnalyzer />
                </CardContent>
              </div>
            </TabsContent>

            <TabsContent value="dashboard" className="space-y-6">
              <div className="magic-card p-6 animate-float" style={{ animationDelay: "0.3s" }}>
                <CardHeader className="pb-6 text-center">
                  <div className="flex items-center justify-center space-x-3 mb-4">
                    <div className="w-12 h-12 bg-gradient-to-r from-info to-info/70 rounded-full flex items-center justify-center">
                      <BarChart3 className="h-6 w-6 text-white" />
                    </div>
                    <div>
                      <CardTitle className="text-xl">
                      <span className="bg-gradient-to-r from-info to-info/70 bg-clip-text text-transparent">
                        Analytics & Insights
                      </span>
                      </CardTitle>
                      <CardDescription className="text-sm mt-2">
                        Tableau de bord analytique de vos documents et interactions
                      </CardDescription>
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="pt-0">
                  <DocumentManagementDashboard />
                </CardContent>
              </div>
            </TabsContent>
          </Tabs>
        </div>

        {/* Footer moderne avec effets */}
        <footer className="border-t glass-effect mt-20 backdrop-blur-xl">
          <div className="container mx-auto px-6 py-8">
            <div className="flex flex-col md:flex-row justify-between items-center space-y-6 md:space-y-0">
              <div className="flex items-center space-x-4">
                <div className="relative">
                  <Image
                      src="/687627d0-46eb-4a2f-b6b6-3ba347a77870.png"
                      alt="Immensus Logo"
                      width={100}
                      height={33}
                      className="h-8 w-auto opacity-80 hover:opacity-100 transition-opacity"
                  />
                  <div className="absolute -inset-1 immensus-gradient-primary rounded opacity-10 blur-sm"></div>
                </div>
                <Separator orientation="vertical" className="h-8" />
                <div className="text-sm text-muted-foreground">
                  <div className="font-medium">© 2025 Immensus</div>
                  <div className="text-xs">Intelligence artificielle pour l'industrie</div>
                </div>
              </div>

              <div className="flex items-center space-x-6">
                <div className="flex items-center space-x-3 text-sm text-muted-foreground">
                  <Sparkles className="h-4 w-4 text-primary" />
                  <span>Propulsé par l'IA de nouvelle génération</span>
                </div>
                <div className="flex items-center space-x-2">
                  <Badge variant="outline" className="bg-primary/10 text-primary border-primary/20 text-xs">
                    <Brain className="h-3 w-3 mr-1" />
                    GPT-4 Turbo
                  </Badge>
                  <Badge variant="outline" className="bg-success/10 text-success border-success/20 text-xs">
                    <Shield className="h-3 w-3 mr-1" />
                    Sécurisé
                  </Badge>
                </div>
              </div>
            </div>
          </div>
        </footer>
      </div>
  )
}
