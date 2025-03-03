import { NextRequest, NextResponse } from "next/server"
import { put, list } from "@vercel/blob"
import OpenAI from "openai"
import { z } from "zod"
import { zodResponseFormat } from "openai/helpers/zod"

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
})

const ExampleOutputSchema = z
  .object({
    sentence: z.string(),
    wordTranslations: z.object({}).catchall(z.string()).strict(),
  })
  .strict()

export async function POST(request: NextRequest) {
  try {
    const body = await request.json()
    const { verb, person, tense } = body

    if (!verb || !person || !tense) {
      return NextResponse.json(
        { error: "Missing verb, person, or tense" },
        { status: 400 }
      )
    }

    const cacheKey = `cache/${verb}_${person}_${tense}.json`

    // Check for cached data in Vercel Blob
    const blobs = await list({ prefix: "cache/" })
    const matchingBlob = blobs.blobs.find((blob) => blob.pathname === cacheKey)
    let cachedExamples = []

    if (matchingBlob) {
      console.log('cache found:', verb, person, tense, matchingBlob.url)
      const response = await fetch(matchingBlob.url)
      if (response.ok) {
        cachedExamples = await response.json()
      }
    }

    if (cachedExamples.length >= 2) {
      const randomExample = cachedExamples[Math.floor(Math.random() * cachedExamples.length)]
      console.log(`Returning cached example for: ${verb}, ${person}, ${tense}`)
      return NextResponse.json(randomExample)
    }

    const prompt = `Use the Spanish verb "${verb}" with person:${person} in tense:${tense} but replace the verb with a blank (____). 
    Make the sentence about daily life or some idiomatic expression. generate translation for each word excluding the verb or (____).
    Add trigger word to help with the tense such as ayer, siempre, una vez and more`

    console.log(`Generating new example via AI for: ${verb}, ${person}, ${tense}`)

    const completion = await openai.beta.chat.completions.parse({
      model: "gpt-4o-mini",
      messages: [
        {
          role: "system",
          content: "You are a helpful assistant that outputs strictly structured JSON according to the provided schema.",
        },
        { role: "user", content: prompt },
      ],
      response_format: zodResponseFormat(ExampleOutputSchema, "example_output"),
      temperature: 0.7,
      max_tokens: 200,
    })

    const message = completion.choices[0]?.message
    if (message?.parsed) {
      const cachedExamplesBeforeLength = cachedExamples.length;
      cachedExamples.push(message.parsed)
      
      const { url } = await put(cacheKey, JSON.stringify(cachedExamples), { 
        access: "public",
        addRandomSuffix: false
      })

      console.log('cache status', cachedExamplesBeforeLength, cachedExamples.length)
      console.log('Updated blob stored at:', url)
      return NextResponse.json(message.parsed)
    } else {
      return NextResponse.json(
        { error: "Could not parse model response" },
        { status: 500 }
      )
    }
  } catch (error) {
    console.error("Error generating example:", error)
    return NextResponse.json(
      { error: "Error generating example sentence" },
      { status: 500 }
    )
  }
}
