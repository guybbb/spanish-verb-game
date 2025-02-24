// app/api/progress/route.js

import { NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
import { NextRequest } from "next/server";
import { auth } from "@/auth";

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
      progress[verb][tense] = { attempts: {}, successes: {} };
    }

    progress[verb][tense].attempts[person] = 
      (progress[verb][tense].attempts[person] || 0) + 1;
    
    if (isCorrect) {
      progress[verb][tense].successes[person] = 
        (progress[verb][tense].successes[person] || 0) + 1;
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
