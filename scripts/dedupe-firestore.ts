/**
 * COOKHUB — Firestore Deduplication Script
 *
 * Scans the "recipes" collection and deletes any documents that share
 * the same title as an earlier document (keeps the first one found).
 *
 * Run: npx tsx scripts/dedupe-firestore.ts
 */

import { initializeApp, cert, type ServiceAccount } from "firebase-admin/app";
import { getFirestore } from "firebase-admin/firestore";
import * as path from "path";
import * as fs from "fs";

const serviceAccountPath = path.resolve(__dirname, "../service-account.json");
if (!fs.existsSync(serviceAccountPath)) {
  console.error("❌  Missing service-account.json!");
  process.exit(1);
}

const serviceAccount = JSON.parse(
  fs.readFileSync(serviceAccountPath, "utf-8"),
) as ServiceAccount;

const app = initializeApp({ credential: cert(serviceAccount) });
const db = getFirestore(app, "default");

async function dedupeRecipes() {
  console.log("🔍  Scanning Firestore for duplicate recipes...\n");

  const snapshot = await db
    .collection("recipes")
    .orderBy("createdAt", "asc")
    .get();

  const seen = new Map<string, string>(); // title → first doc ID kept
  const toDelete: string[] = [];

  for (const doc of snapshot.docs) {
    const title = (doc.data().title as string)?.trim().toLowerCase();
    if (!title) continue;

    if (seen.has(title)) {
      toDelete.push(doc.id);
      console.log(
        `  🗑️  Duplicate: "${doc.data().title}" (${doc.id}) — will delete`,
      );
    } else {
      seen.set(title, doc.id);
      console.log(`  ✅  Keep: "${doc.data().title}" (${doc.id})`);
    }
  }

  if (toDelete.length === 0) {
    console.log("\n✨  No duplicates found — Firestore is already clean!");
    return;
  }

  console.log(
    `\n🗑️  Deleting ${toDelete.length} duplicate document(s) in batches...`,
  );

  // Firestore batch limit is 500 ops
  const chunkSize = 450;
  for (let i = 0; i < toDelete.length; i += chunkSize) {
    const batch = db.batch();
    const chunk = toDelete.slice(i, i + chunkSize);
    for (const id of chunk) {
      batch.delete(db.collection("recipes").doc(id));
    }
    await batch.commit();
    console.log(`  ✅  Batch deleted ${chunk.length} docs`);
  }

  console.log(
    `\n🎉  Done! Removed ${toDelete.length} duplicate(s). ${seen.size} unique recipes remain.`,
  );
}

dedupeRecipes().catch((err) => {
  console.error("❌  Dedup failed:", err);
  process.exit(1);
});
