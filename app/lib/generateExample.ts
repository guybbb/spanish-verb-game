export async function fetchExample({ verb, person, tense }: { verb: string, person: string, tense: string }) {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL
  try {
    const response = await fetch(`${baseUrl}/api/generateExample`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ verb, person, tense }),
    });

    if (!response.ok) {
      throw new Error(`API error: ${response.status}`);
    }

    return await response.json();
  } catch (error) {
    console.error("Failed to fetch example:", error);
    return {
      sentence: `${person} ____ al parque.`,
      wordTranslations: { al: "to the", parque: "park" },
    };
  }
}