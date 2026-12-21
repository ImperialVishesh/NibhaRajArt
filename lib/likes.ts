import { ObjectId } from "mongodb";
import { getBackendStatus } from "./env";
import { getDatabase } from "./mongodb";

export async function getLikedPaintingIds(
  visitorId: string | undefined
): Promise<string[]> {
  if (!visitorId || !getBackendStatus().mongodbConfigured) return [];

  const db = await getDatabase();
  const docs = await db
    .collection<{ paintingId: string }>("artwork_likes")
    .find({ visitorId })
    .project<{ paintingId: string }>({ paintingId: 1, _id: 0 })
    .toArray();

  return docs.map((d) => d.paintingId);
}

export async function togglePaintingLike(
  visitorId: string,
  paintingId: string
): Promise<{ liked: boolean; likes: number } | null> {
  if (!getBackendStatus().mongodbConfigured) return null;
  if (!ObjectId.isValid(paintingId)) return null;

  const db = await getDatabase();
  const paintingsCol = db.collection("paintings");
  const likesCol = db.collection("artwork_likes");
  const objectId = new ObjectId(paintingId);

  const paintingExists = await paintingsCol.findOne(
    { _id: objectId, published: true },
    { projection: { _id: 1, likes: 1 } }
  );
  if (!paintingExists) return null;

  const existing = await likesCol.findOne({ visitorId, paintingId });

  if (existing) {
    await likesCol.deleteOne({ _id: existing._id });
    const updated = await paintingsCol.findOneAndUpdate(
      { _id: objectId },
      [
        {
          $set: {
            likes: {
              $max: [0, { $subtract: [{ $ifNull: ["$likes", 0] }, 1] }],
            },
          },
        },
      ],
      { returnDocument: "after", projection: { likes: 1 } }
    );
    return {
      liked: false,
      likes: typeof updated?.likes === "number" ? updated.likes : 0,
    };
  }

  try {
    await likesCol.insertOne({
      visitorId,
      paintingId,
      createdAt: new Date(),
    });
  } catch {
    // Handle concurrent double-tap gracefully
    const current = await paintingsCol.findOne(
      { _id: objectId },
      { projection: { likes: 1 } }
    );
    return {
      liked: true,
      likes: typeof current?.likes === "number" ? current.likes : 1,
    };
  }

  const updated = await paintingsCol.findOneAndUpdate(
    { _id: objectId },
    { $inc: { likes: 1 } },
    { returnDocument: "after", projection: { likes: 1 } }
  );

  return {
    liked: true,
    likes: typeof updated?.likes === "number" ? updated.likes : 1,
  };
}
