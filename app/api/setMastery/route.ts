import { NextRequest, NextResponse } from "next/server";
import { PrismaClient } from "@prisma/client";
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

// Handle POST requests to set mastery status for a verb and tense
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
    const { verb, tense, setAsMastered } = await request.json();

    if (!verb || !tense || typeof setAsMastered !== 'boolean') {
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

    // Ensure the verb and tense structure exists
    if (!progress[verb]) {
      progress[verb] = {};
    }
    if (!progress[verb][tense]) {
      progress[verb][tense] = { attempts: {}, successes: {} };
    }

    // Set mastery by adding synthetic data
    // When mastered is true, we add 10 attempts with 9 successes (90% success rate)
    // When mastered is false, we reset to 0 attempts and 0 successes

    const persons = ["yo", "tú", "ud", "nosotros", "vosotros", "uds", "usted", "ustedes"];
    
    if (setAsMastered) {      
      persons.forEach(person => {
        progress[verb][tense].attempts[person] = 10;
        progress[verb][tense].successes[person] = 10;
      });
    } else {
      // Reset to unmastered
      persons.forEach(person => {
        progress[verb][tense].attempts[person] = 0;
        progress[verb][tense].successes[person] = 0;
      });
    }

    // Update in database
    await prisma.userProgress.upsert({
      where: { userId },
      update: { progress },
      create: { userId, progress },
    });

    return NextResponse.json({ 
      message: setAsMastered ? "Verb marked as mastered" : "Verb mastery reset",
      verb,
      tense,
      mastered: setAsMastered
    });
  } catch (error) {
    console.error("Error setting mastery status:", error);
    return NextResponse.json(
      { error: "Error setting mastery status" },
      { status: 500 }
    );
  }
} 