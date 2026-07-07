import type { Metadata, Viewport } from 'next'
import { Geist, Geist_Mono } from 'next/font/google'
import './globals.css'
import { SiteHeader } from '@/components/site-header'

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' })
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' })

export const metadata: Metadata = {
  title: 'Quantum Circuit Visualizer',
  description:
    'Interactive quantum circuit composer and algorithm visualizer. Build circuits, run Deutsch-Jozsa, Grover, and QFT on a local Qiskit Aer simulator, and explore Q-sphere, amplitude, and histogram visualizations.',
}

export const viewport: Viewport = {
  themeColor: '#14181f',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html
      lang="en"
      className={`bg-background ${geistSans.variable} ${geistMono.variable}`}
    >
      <body className="min-h-screen font-sans antialiased">
        <SiteHeader />
        {children}
      </body>
    </html>
  )
}
