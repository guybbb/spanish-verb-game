import { NextRequest, NextResponse } from "next/server"
import { put } from "@vercel/blob"

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { key, data } = body

    if (!key || !data) {
      return NextResponse.json(
        { error: "Missing key or data" },
        { status: 400 }
      )
    }

    // Store the data in Vercel Blob and get a URL
    const { url } = await put(`cache/${key}.json`, JSON.stringify(data), {
      access: "public",
    })

    return NextResponse.json({ message: "Cache stored", url })
  } catch (error) {
    console.error("Failed to store cache:", error)
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    )
  }
}