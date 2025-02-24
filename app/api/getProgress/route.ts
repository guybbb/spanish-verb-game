import { NextRequest, NextResponse } from "next/server"
import { sql } from "@vercel/postgres"
import { auth } from "@/auth"
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
interface Progress {
  [verb: string]: {
    [tense: string]: {
      attempts: { [person: string]: number };
      successes: { [person: string]: number };
    };
  };
}

// Handle GET requests to retrieve user progress
export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const userId = searchParams.get('userId');
  if (!userId) {
    return NextResponse.json({ error: 'Missing userId' }, { status: 400 });
  }
  try {
    const userProgress = await prisma.userProgress.findUnique({
      where: { userId },
    });
    return NextResponse.json(userProgress?.progress || {});
  } catch (error) {
    console.error("Error fetching progress:", error);
    return NextResponse.json({ error: 'Error fetching progress' }, { status: 500 });
  }
}

// Handle POST requests to update user progress
export async function POST(request: NextRequest) {
  try {
    const { userId, verb, tense, person, isCorrect } = await request.json();
    if (!userId || !verb || !tense || !person || typeof isCorrect !== 'boolean') {
      return NextResponse.json({ error: 'Missing or invalid parameters' }, { status: 400 });
    }
    
    // Retrieve the current progress
    const existingRecord = await prisma.userProgress.findUnique({
      where: { userId },
    });
    let progress = (existingRecord?.progress || {}) as Progress;
    
    // Ensure nested structure for the verb and tense
    if (!progress[verb]) {
      progress[verb] = {} as Progress[typeof verb];
    }
    if (!progress[verb][tense]) {
      progress[verb][tense] = { attempts: {}, successes: {} };
    }

    // Update attempts and successes for the given person
    progress[verb][tense].attempts[person] = (progress[verb][tense].attempts[person] || 0) + 1;
    if (isCorrect) {
      progress[verb][tense].successes[person] = (progress[verb][tense].successes[person] || 0) + 1;
    }

    // Upsert the updated progress in the database
    await prisma.userProgress.upsert({
      where: { userId },
      update: { progress },
      create: { userId, progress },
    });

    return NextResponse.json({ message: "Progress updated", progress });
  } catch (error) {
    console.error("Error updating progress:", error);
    return NextResponse.json({ error: "Error updating progress" }, { status: 500 });
  }
}