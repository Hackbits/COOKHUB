import { google } from "@ai-sdk/google";
import { generateText } from "ai";
import { NextResponse } from "next/server";

/**
 * POST /api/ai/search
 *
 * Gemini "Deep Search" — When Fuse.js and Spoonacular find nothing,
 * this endpoint asks Gemini to generate a complete recipe based on
 * a natural language query like "rainy day spinach comfort food."
 */
export async function POST(req: Request) {
  try {
    const { query } = await req.json();

    if (!query || typeof query !== "string") {
      return NextResponse.json(
        { error: "Query string is required" },
        { status: 400 },
      );
    }

    const prompt = `You are an expert chef. A user is searching for a recipe with this query: "${query}".

Generate a SINGLE recipe that best matches their request. Respond ONLY with valid JSON matching this exact schema (no markdown, no explanation, just raw JSON):

{
  "title": "string",
  "description": "string (2-3 sentences)",
  "time": "string (e.g. '35 mins')",
  "difficulty": "Easy" | "Medium" | "Hard",
  "servings": number,
  "calories": number,
  "protein": "string (e.g. '28g')",
  "carbs": "string (e.g. '45g')",
  "fats": "string (e.g. '12g')",
  "image": "",
  "tags": ["string"],
  "category": "string",
  "cuisine": "string",
  "rating": 0,
  "reviews": 0,
  "ingredients": [
    { "qty": "string", "name": "string", "category": "meatSeafood" | "pantry" | "produce" | "dairy" }
  ],
  "steps": [
    { "title": "string", "description": "string (detailed with sensory cues)", "time": number, "phase": "Preparation" | "Cooking" | "Plating" }
  ],
  "author": { "name": "Gemini AI Chef", "avatar": "" }
}

RULES:
- The recipe must be practical, delicious, and well-structured.
- Steps should include 3-8 clear instructions with realistic timing.
- Ingredients should be categorized accurately.
- Respond with ONLY the JSON object. No backticks, no markdown.`;

    const { text } = await generateText({
      model: google("gemini-2.5-flash"),
      prompt: prompt,
    });

    // Parse the JSON response
    let recipe;
    try {
      // Clean potential markdown code fences if model disobeys
      const cleaned = text
        .replace(/^```(?:json)?\s*/i, "")
        .replace(/\s*```$/i, "")
        .trim();
      recipe = JSON.parse(cleaned);
    } catch {
      console.error("Gemini returned non-JSON:", text.slice(0, 200));
      return NextResponse.json(
        { error: "AI returned an invalid response. Please try again." },
        { status: 502 },
      );
    }

    // Mark as AI-generated
    recipe.id = `ai-${Date.now()}`;
    recipe.author = {
      name: "Gemini AI Chef",
      avatar: "",
    };

    return NextResponse.json({ recipe, source: "ai" });
  } catch (error) {
    console.error("AI Search Error:", error);
    return NextResponse.json(
      { error: "Failed to generate recipe with AI" },
      { status: 500 },
    );
  }
}
