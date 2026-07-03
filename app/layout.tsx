import type { Viewport } from 'next'
import { Inter } from "next/font/google"
import "./globals.css"
import { loadProgressWithSync } from "@/lib/generateQuestions"
import { Providers } from "./providers"


const inter = Inter({ subsets: ["latin"] })

export const metadata = {
  title: "Spanish Verbs Game",
  description: "Interactive web application to help users practice Spanish verb conjugations",
}

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1.0,
  // viewportFit: 'cover',
  interactiveWidget: 'resizes-content',
}

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  
  return (
    <html lang="en">
      <body className={`${inter.className} antialiased`}>
        <Providers>
          {children}
        </Providers>
      </body>
    </html>
  )
}
