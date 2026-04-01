import { NextResponse } from "next/server";
import { createRecipe } from "@/lib/services/recipe-service";
import type { Recipe } from "@/lib/types";

/**
 * POST /api/recipes/save
 *
 * Saves an external recipe (from Spoonacular or Gemini AI) into Firestore.
 * The user clicks "Save Recipe" on a search result, and this endpoint
 * persists it to the `recipes` collection under their user ID.
 */
export async function POST(req: Request) {
  try {
    const body = await req.json();

    const { recipe, userId } = body as {
      recipe: Partial<Recipe>;
      userId?: string;
    };

    if (!recipe || !recipe.title) {
      return NextResponse.json(
        { error: "A valid recipe object with a title is required" },
        { status: 400 },
      );
    }

    // Build the recipe data, stripping any temporary IDs
    const recipeData: Omit<Recipe, "id"> = {
      title: recipe.title,
      description: recipe.description || "",
      time: recipe.time || "30 mins",
      difficulty: recipe.difficulty || "Medium",
      rating: recipe.rating ?? 0,
      reviews: recipe.reviews ?? 0,
      servings: recipe.servings || 4,
      calories: recipe.calories || 0,
      protein: recipe.protein || "N/A",
      carbs: recipe.carbs || "N/A",
      fats: recipe.fats || "N/A",
      image: recipe.image || "",
      tags: recipe.tags || [],
      category: recipe.category || "Main Course",
      cuisine: recipe.cuisine || "International",
      ingredients: recipe.ingredients || [],
      steps: recipe.steps || [],
      author: recipe.author || { name: "Unknown", avatar: "" },
      // Store the user who saved it and the original source
      ...(userId && { savedBy: userId }),
    };

    const saved = await createRecipe(recipeData);

    return NextResponse.json(
      { recipe: saved, message: "Recipe saved successfully!" },
      { status: 201 },
    );
  } catch (error) {
    console.error("Save Recipe Error:", error);
    return NextResponse.json(
      { error: "Failed to save recipe" },
      { status: 500 },
    );
  }
}
