import { ObjectId, type Document, type WithId } from "mongodb";
import { isMongoConfigured } from "./env";
import { getDatabase } from "./mongodb";
import type { CollectorInquiry, InquiryStatus } from "./types";

interface InquiryDoc extends Document {
  _id: ObjectId;
  name: string;
  email: string;
  paintingId: string | null;
  paintingTitle: string | null;
  subject: string;
  message: string;
  status: InquiryStatus;
  createdAt: Date;
}

function serializeInquiry(doc: WithId<InquiryDoc>): CollectorInquiry {
  return {
    id: doc._id.toHexString(),
    name: doc.name,
    email: doc.email,
    paintingId: doc.paintingId ?? null,
    paintingTitle: doc.paintingTitle ?? null,
    subject: doc.subject,
    message: doc.message,
    status: doc.status || "unread",
    createdAt:
      doc.createdAt instanceof Date
        ? doc.createdAt.toISOString()
        : String(doc.createdAt),
  };
}

export async function listInquiries(): Promise<CollectorInquiry[]> {
  if (!isMongoConfigured()) {
    return [];
  }

  const db = await getDatabase();
  const docs = await db
    .collection<InquiryDoc>("inquiries")
    .find({})
    .sort({ createdAt: -1 })
    .toArray();

  return docs.map(serializeInquiry);
}

export async function createInquiry(input: {
  name: string;
  email: string;
  paintingId?: string | null;
  paintingTitle?: string | null;
  subject: string;
  message: string;
}): Promise<CollectorInquiry> {
  const db = await getDatabase();
  const docToInsert: Omit<InquiryDoc, "_id"> = {
    name: input.name.trim(),
    email: input.email.trim().toLowerCase(),
    paintingId: input.paintingId || null,
    paintingTitle: input.paintingTitle || null,
    subject: input.subject.trim(),
    message: input.message.trim(),
    status: "unread",
    createdAt: new Date(),
  };

  const result = await db
    .collection<InquiryDoc>("inquiries")
    .insertOne(docToInsert as InquiryDoc);

  return serializeInquiry({
    _id: result.insertedId,
    ...docToInsert,
  } as WithId<InquiryDoc>);
}

export async function updateInquiryStatus(
  id: string,
  status: InquiryStatus
): Promise<CollectorInquiry | null> {
  if (!ObjectId.isValid(id)) return null;

  const db = await getDatabase();
  const updated = await db
    .collection<InquiryDoc>("inquiries")
    .findOneAndUpdate(
      { _id: new ObjectId(id) },
      { $set: { status } },
      { returnDocument: "after" }
    );

  return updated ? serializeInquiry(updated) : null;
}

export async function deleteInquiry(id: string): Promise<boolean> {
  if (!ObjectId.isValid(id)) return false;

  const db = await getDatabase();
  const result = await db
    .collection<InquiryDoc>("inquiries")
    .deleteOne({ _id: new ObjectId(id) });

  return result.deletedCount === 1;
}
