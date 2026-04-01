import * as dotenv from "dotenv";
import * as path from "path";

// Load .env.local
dotenv.config({ path: path.resolve(process.cwd(), ".env.local") });

import { getAdminFirestore } from "../src/lib/firebase-admin";

const db = getAdminFirestore();

const indianRecipes = [
  {
    title: "Classic Butter Chicken",
    description:
      "Tender chicken pieces in a rich, creamy, and mildly spiced tomato-based curry.",
    time: "45 mins",
    difficulty: "Medium",
    rating: 4.8,
    reviews: 245,
    servings: 4,
    calories: 550,
    protein: "30g",
    carbs: "12g",
    fats: "40g",
    image: "https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=500",
    tags: ["Indian", "Curry", "Comfort Food", "Gluten-Free"],
    category: "Main Course",
    cuisine: "Indian",
    ingredients: [
      { qty: "500g", name: "Chicken Thighs", category: "meatSeafood" },
      { qty: "2 tbsp", name: "Butter", category: "dairy" },
      { qty: "1 cup", name: "Tomato Puree", category: "pantry" },
      { qty: "1/2 cup", name: "Heavy Cream", category: "dairy" },
      { qty: "2 tsp", name: "Garam Masala", category: "pantry" },
    ],
    steps: [
      {
        title: "Marinate Chicken",
        description:
          "Mix chicken with yogurt, lemon juice, and spices. Let sit for 20 mins.",
        time: 20,
        phase: "Preparation",
      },
      {
        title: "Cook Chicken",
        description: "Sear chicken pieces in a pan until browned.",
        time: 10,
        phase: "Cooking",
      },
      {
        title: "Make Sauce",
        description:
          "Simmer tomato puree with butter and spices. Add cream and chicken. Cook until thick.",
        time: 15,
        phase: "Cooking",
      },
    ],
    author: {
      name: "Chef Priya",
      avatar: "https://ui-avatars.com/api/?name=Priya&background=random",
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    title: "Vegetable Biryani",
    description:
      "A fragrant rice dish cooked with aromatic spices and mixed vegetables.",
    time: "60 mins",
    difficulty: "Medium",
    rating: 4.7,
    reviews: 189,
    servings: 6,
    calories: 420,
    protein: "10g",
    carbs: "60g",
    fats: "12g",
    image: "https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500",
    tags: ["Indian", "Rice", "Vegetarian", "Vegan"],
    category: "Main Course",
    cuisine: "Indian",
    ingredients: [
      { qty: "2 cups", name: "Basmati Rice", category: "pantry" },
      { qty: "2 cups", name: "Mixed Vegetables", category: "produce" },
      { qty: "1", name: "Onion", category: "produce" },
      { qty: "2 tbsp", name: "Biryani Masala", category: "pantry" },
    ],
    steps: [
      {
        title: "Soak Rice",
        description: "Wash and soak basmati rice for 30 minutes.",
        time: 30,
        phase: "Preparation",
      },
      {
        title: "Cook Vegetables",
        description:
          "Sauté onions and spices, then add vegetables and cook until tender.",
        time: 15,
        phase: "Cooking",
      },
      {
        title: "Layer & Steam",
        description:
          "Layer rice and vegetables. Cover and cook on low heat (dum) for 15 mins.",
        time: 15,
        phase: "Cooking",
      },
    ],
    author: {
      name: "Chef Rahul",
      avatar: "https://ui-avatars.com/api/?name=Rahul&background=random",
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
  {
    title: "Palak Paneer",
    description: "Cottage cheese cubes in a smooth, spiced spinach gravy.",
    time: "30 mins",
    difficulty: "Easy",
    rating: 4.9,
    reviews: 312,
    servings: 4,
    calories: 380,
    protein: "18g",
    carbs: "8g",
    fats: "22g",
    image: "https://images.unsplash.com/photo-1565557623262-b51c2513a641?w=500",
    tags: ["Indian", "Vegetarian", "Healthy", "Keto"],
    category: "Main Course",
    cuisine: "Indian",
    ingredients: [
      { qty: "500g", name: "Spinach", category: "produce" },
      { qty: "250g", name: "Paneer", category: "dairy" },
      { qty: "1", name: "Onion", category: "produce" },
      { qty: "2 cloves", name: "Garlic", category: "produce" },
    ],
    steps: [
      {
        title: "Blanch Spinach",
        description:
          "Boil spinach for 2 mins, then plunge into ice water. Blend into a paste.",
        time: 10,
        phase: "Preparation",
      },
      {
        title: "Sauté Masala",
        description: "Cook onions, garlic, and spices until golden.",
        time: 10,
        phase: "Cooking",
      },
      {
        title: "Simmer",
        description:
          "Add spinach puree and paneer cubes. Simmer for 5-10 mins on low heat.",
        time: 10,
        phase: "Cooking",
      },
    ],
    author: {
      name: "Chef Anjali",
      avatar: "https://ui-avatars.com/api/?name=Anjali&background=random",
    },
    createdAt: new Date(),
    updatedAt: new Date(),
  },
];

async function seedIndianRecipes() {
  console.log("Starting Indian recipe seed...");
  try {
    const batch = db.batch();

    for (const recipe of indianRecipes) {
      const ref = db.collection("recipes").doc();
      batch.set(ref, { ...recipe, id: ref.id });
    }

    await batch.commit();
    console.log(`Successfully added ${indianRecipes.length} Indian recipes!`);
  } catch (error) {
    console.error("Error seeding Indian recipes:", error);
  }
}

seedIndianRecipes();
