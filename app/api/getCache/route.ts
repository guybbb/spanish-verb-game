import { NextRequest, NextResponse } from "next/server"
import { list } from "@vercel/blob"

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url)
    const key = searchParams.get('key')

    if (!key) {
      return NextResponse.json(
        { error: "Missing key" },
        { status: 400 }
      )
    }

    // List stored cache files in the "cache/" directory
    const blobs = await list({ prefix: "cache/" })

    // Find the blob matching the requested key
    const matchingBlob = blobs.blobs.find((blob) => blob.pathname === `cache/${key}.json`)

    if (!matchingBlob) {
      return NextResponse.json(
        { error: "Cache not found" },
        { status: 404 }
      )
    }

    // Retrieve cached data via its URL
    const response = await fetch(matchingBlob.url)
    if (!response.ok) {
      throw new Error("Failed to fetch cached data from URL")
    }
    
    const cachedData = await response.json()
    return NextResponse.json(cachedData)
  } catch (error) {
    console.error("Failed to fetch cache:", error)
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    )
  }
}