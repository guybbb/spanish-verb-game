// app/api/progress/route.js

import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { NextRequest } from "next/server";
import { auth } from "@/auth";
import { sql } from '@vercel/postgres';

const prisma = new PrismaClient();

interface Progress {
  [verb: string]: {
    [tense: string]: {
      attempts: { [person: string]: number };
      successes: { [person: string]: number };
      completed: boolean;
      completedAt?: string;
    };
  };
}

/**
 * Checks if a verb should be marked as completed based on progress data
 */
function shouldBeCompleted(progress: any, verb: string, tense: string): boolean {
  if (!progress[verb] || !progress[verb][tense]) return false;
  
  // If already completed, no need to check again
  if (progress[verb][tense].completed) return false;
  
  const attempts = progress[verb][tense].attempts;
  const successes = progress[verb][tense].successes;
  
  // Calculate total attempts and successes
  const totalAttempts = Object.values(attempts).reduce<number>(
    (sum: number, count: unknown) => sum + (typeof count === 'number' ? count : 0), 
    0
  );
  
  const totalSuccesses = Object.values(successes).reduce<number>(
    (sum: number, count: unknown) => sum + (typeof count === 'number' ? count : 0), 
    0
  );
  
  // Mark as completed if at least 10 attempts with 90% success rate
  return totalAttempts >= 10 && totalAttempts > 0 && (totalSuccesses / totalAttempts) >= 0.9;
}

// Handle GET requests to retrieve user progress
export async function GET(request: NextRequest) {
  try {
    const session = await auth();
    const userId = session?.user?.email;
    console.log('session', session, userId)

    if (!userId) {
      return NextResponse.json(
        { error: "Unauthorized - Please log in" },
        { status: 401 }
      );
    }

    if (!userId) {
      return NextResponse.json({ error: "Missing userId" }, { status: 400 });
    }
    const userProgress = await prisma.userProgress.findUnique({
      where: { userId },
    });
    return NextResponse.json(userProgress?.progress || {});
  } catch (error) {
    console.error("Error getting progress:", error);
    return NextResponse.json(
      { error: "Error getting   progress" },
      { status: 500 }
    );
  }
}

// Handle POST requests to update user progress
export async function POST(request: NextRequest) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized - Please log in" },
        { status: 401 }
      );
    }

    const userId = session.user.email;
    const { verb, tense, person, isCorrect } = await request.json();

    if (!verb || !tense || !person || typeof isCorrect !== 'boolean') {
      return NextResponse.json(
        { error: "Missing required fields" },
        { status: 400 }
      );
    }

    // Get current progress
    const existingRecord = await prisma.userProgress.findUnique({
      where: { userId },
    });
    let progress = (existingRecord?.progress || {}) as Progress;

    // Update progress for single update
    if (!progress[verb]) {
      progress[verb] = {};
    }
    if (!progress[verb][tense]) {
      progress[verb][tense] = { attempts: {}, successes: {}, completed: false };
    }

    progress[verb][tense].attempts[person] = 
      (progress[verb][tense].attempts[person] || 0) + 1;
    
    if (isCorrect) {
      progress[verb][tense].successes[person] = 
        (progress[verb][tense].successes[person] || 0) + 1;
    }

    // Check if verb should be marked as completed
    if (shouldBeCompleted(progress, verb, tense) && !progress[verb][tense].completed) {
      progress[verb][tense].completed = true;
      progress[verb][tense].completedAt = new Date().toISOString();
      console.log(`Verb ${verb} in tense ${tense} marked as completed!`);
    }

    // Single database update
    await prisma.userProgress.upsert({
      where: { userId },
      update: { progress },
      create: { userId, progress },
    });

    return NextResponse.json({ message: "Progress updated", progress });
  } catch (error) {
    console.error("Error updating progress:", error);
    return NextResponse.json(
      { error: "Error updating progress" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  try {
    const session = await auth();
    if (!session?.user?.email) {
      return NextResponse.json(
        { error: "Unauthorized - Please log in" },
        { status: 401 }
      );
    }

    const userId = session.user.email;
    const { progress } = await request.json();
    
    if (!progress) {
      return NextResponse.json(
        { error: 'Progress data is required' },
        { status: 400 }
      );
    }
    
    // Update the entire progress object using Prisma
    await prisma.userProgress.upsert({
      where: { userId },
      update: { progress },
      create: { userId, progress },
    });
    
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error('Database error:', error);
    return NextResponse.json(
      { error: 'Failed to update progress' },
      { status: 500 }
    );
  }
}
