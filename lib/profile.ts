import { unstable_cache } from "next/cache";
import { isMongoConfigured } from "./env";
import { getDatabase } from "./mongodb";
import { DEFAULT_ARTIST_PROFILE } from "./sample-data";
import type { ArtistProfile } from "./types";

interface ProfileDoc {
  _id: string;
  artistName: string;
  tagline: string;
  location: string;
  statement: string;
  biography: string;
  exhibitions: string[];
  commissionsOpen: boolean;
  contactEmail: string;
  instagramHandle: string;
  updatedAt: Date;
}

const PROFILE_DOC_ID = "artist-profile";

async function fetchArtistProfileFromDb(): Promise<ArtistProfile> {
  try {
    const db = await getDatabase();
    const doc = await db
      .collection<ProfileDoc>("settings")
      .findOne({ _id: PROFILE_DOC_ID });

    if (!doc) {
      return DEFAULT_ARTIST_PROFILE;
    }

    return {
      artistName: doc.artistName || DEFAULT_ARTIST_PROFILE.artistName,
      tagline: doc.tagline || DEFAULT_ARTIST_PROFILE.tagline,
      location: doc.location || DEFAULT_ARTIST_PROFILE.location,
      statement: doc.statement || DEFAULT_ARTIST_PROFILE.statement,
      biography: doc.biography || DEFAULT_ARTIST_PROFILE.biography,
      exhibitions: Array.isArray(doc.exhibitions)
        ? doc.exhibitions
        : DEFAULT_ARTIST_PROFILE.exhibitions,
      commissionsOpen: Boolean(doc.commissionsOpen),
      contactEmail: doc.contactEmail || DEFAULT_ARTIST_PROFILE.contactEmail,
      instagramHandle:
        doc.instagramHandle || DEFAULT_ARTIST_PROFILE.instagramHandle,
      updatedAt:
        doc.updatedAt instanceof Date
          ? doc.updatedAt.toISOString()
          : DEFAULT_ARTIST_PROFILE.updatedAt,
    };
  } catch (err) {
    console.error("Failed to read artist profile from MongoDB:", err);
    return DEFAULT_ARTIST_PROFILE;
  }
}

const getCachedArtistProfile = unstable_cache(
  fetchArtistProfileFromDb,
  ["artist-profile"],
  { tags: ["profile"], revalidate: 300 }
);

export async function getArtistProfile(): Promise<ArtistProfile> {
  if (!isMongoConfigured()) {
    return DEFAULT_ARTIST_PROFILE;
  }

  return getCachedArtistProfile();
}

export async function saveArtistProfile(
  input: Omit<ArtistProfile, "updatedAt">
): Promise<ArtistProfile> {
  const db = await getDatabase();
  const now = new Date();

  const payload: Omit<ProfileDoc, "_id"> = {
    artistName: input.artistName.trim(),
    tagline: input.tagline.trim(),
    location: input.location.trim(),
    statement: input.statement.trim(),
    biography: input.biography.trim(),
    exhibitions: input.exhibitions.map((e) => e.trim()).filter(Boolean),
    commissionsOpen: Boolean(input.commissionsOpen),
    contactEmail: input.contactEmail.trim(),
    instagramHandle: input.instagramHandle.trim(),
    updatedAt: now,
  };

  await db
    .collection<ProfileDoc>("settings")
    .updateOne(
      { _id: PROFILE_DOC_ID },
      { $set: payload },
      { upsert: true }
    );

  return {
    ...payload,
    updatedAt: now.toISOString(),
  };
}
