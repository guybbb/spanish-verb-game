import { Inter } from "next/font/google"
import "./globals.css"
import { loadProgressWithSync } from "@/lib/generateQuestions"
import { Providers } from "./providers"


const inter = Inter({ subsets: ["latin"] })

export const metadata = {
  title: "Spanish Verbs Game",
  description: "Interactive web application to help users practice Spanish verb conjugations",
  viewport: "width=device-width, initial-scale=1.0, viewport-fit=cover, interactive-widget=resizes-content",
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
