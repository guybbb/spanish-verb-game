import { NextRequest, NextResponse } from "next/server"
import { sql } from "@vercel/postgres"
import { auth } from "@/auth"

export async function POST(request: NextRequest) {
  try {
    const session = await auth()

    
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized - Please log in" },
        { status: 401 }
      )
    }

    const body = await request.json()
    const { verb, tense, person, attempts, successes } = body

    if (!verb || !tense || !person || attempts === undefined || successes === undefined) {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      )
    }

    console.log('storing progress for user:', session.user.id);

    await sql`
      INSERT INTO progress (user_id, verb, tense, person, attempts, successes)
      VALUES (${session.user.email}, ${verb}, ${tense}, ${person}, ${attempts}, ${successes})
      ON CONFLICT (user_id, verb, tense, person)
      DO UPDATE SET
        attempts = EXCLUDED.attempts,
        successes = EXCLUDED.successes;
    `

    return NextResponse.json({ message: "Progress updated successfully" })
  } catch (error) {
    console.error("Database error:", error)
    return NextResponse.json(
      { error: "Internal Server Error" },
      { status: 500 }
    )
  }
}