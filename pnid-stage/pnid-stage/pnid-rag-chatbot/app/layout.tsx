import type { Metadata } from 'next'
import { Inter } from 'next/font/google'
import './globals.css'

const inter = Inter({
    subsets: ['latin'],
    display: 'swap',
    variable: '--font-inter',
    weight: ['300', '400', '500', '600', '700', '800']
})

export const metadata: Metadata = {
    title: 'P&ID Assistant IA - Immensus',
    description: 'Assistant IA conversationnel spécialisé dans l\'analyse de diagrammes P&ID et l\'instrumentation industrielle',
    generator: 'Immensus AI Platform',
    keywords: ['P&ID', 'IA', 'Intelligence Artificielle', 'Instrumentation', 'Diagrammes', 'Industrie'],
    authors: [{ name: 'Immensus' }],
    viewport: 'width=device-width, initial-scale=1',
    themeColor: '#3b82f6',
}

export default function RootLayout({
                                       children,
                                   }: Readonly<{
    children: React.ReactNode
}>) {
    return (
        <html lang="fr" className={inter.variable}>
        <head>
            <link rel="preconnect" href="https://fonts.googleapis.com" />
            <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
            <style>{`
          :root {
            --font-inter: ${inter.style.fontFamily};
          }
          
          html {
            font-family: var(--font-inter), -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            scroll-behavior: smooth;
          }
          
          body {
            font-feature-settings: 'rlig' 1, 'calt' 1;
            text-rendering: optimizeLegibility;
            -webkit-font-smoothing: antialiased;
            -moz-osx-font-smoothing: grayscale;
          }
        `}</style>
        </head>
        <body className="min-h-screen bg-background text-foreground antialiased">
        <div id="root" className="relative">
            {children}
        </div>
        </body>
        </html>
    )
}
