import type { ArtworkCategory } from "./categories";
import { getBackendStatus } from "./env";
import { getDatabase } from "./mongodb";

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

export interface MonthlyVisitorPoint {
  date: string;
  label: string;
  visitors: number;
}

export interface DailyCategoryViewPoint {
  date: string;
  label: string;
  Paintings: number;
  Drawings: number;
  Photography: number;
}

function formatMonthLabel(yearMonth: string): string {
  const [yearStr, monthStr] = yearMonth.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  if (!year || !month) return yearMonth;
  return new Date(Date.UTC(year, month - 1, 1)).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}

function formatDayLabel(isoDate: string): string {
  const [yearStr, monthStr, dayStr] = isoDate.split("-");
  const year = Number(yearStr);
  const month = Number(monthStr);
  const day = Number(dayStr);
  if (!year || !month || !day) return isoDate;
  return new Date(Date.UTC(year, month - 1, day)).toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

export async function recordVisitor(visitorId: string): Promise<void> {
  if (!getBackendStatus().mongodbConfigured) return;

  const db = await getDatabase();
  const now = new Date();

  await db.collection("visitors").updateOne(
    { visitorId },
    {
      $setOnInsert: {
        visitorId,
        firstSeenAt: now,
      },
      $set: {
        lastSeenAt: now,
      },
    },
    { upsert: true }
  );
}

export async function getNewVisitors7dCount(): Promise<number> {
  if (!getBackendStatus().mongodbConfigured) return 0;

  const db = await getDatabase();
  const sevenDaysAgo = new Date(Date.now() - SEVEN_DAYS_MS);

  return db.collection("visitors").countDocuments({
    firstSeenAt: { $gte: sevenDaysAgo },
  });
}

export async function getTotalVisitorsCount(): Promise<number> {
  if (!getBackendStatus().mongodbConfigured) return 0;

  const db = await getDatabase();
  return db.collection("visitors").countDocuments();
}

export async function getMonthlyVisitors(): Promise<MonthlyVisitorPoint[]> {
  if (!getBackendStatus().mongodbConfigured) return [];

  const db = await getDatabase();
  const rawStats = await db
    .collection("visitors")
    .aggregate<{ _id: string; count: number }>([
      { $match: { firstSeenAt: { $ne: null } } },
      {
        $group: {
          _id: { $dateToString: { format: "%Y-%m", date: "$firstSeenAt" } },
          count: { $sum: 1 },
        },
      },
      { $sort: { _id: 1 } },
    ])
    .toArray();

  const countByMonth = new Map<string, number>();
  for (const row of rawStats) {
    if (row._id) countByMonth.set(row._id, row.count);
  }

  const dates: string[] = [];
  const now = new Date();
  if (rawStats.length > 0 && rawStats[0]._id) {
    const start = new Date(`${rawStats[0]._id}-01T00:00:00.000Z`);
    const end = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    for (
      const d = new Date(start);
      d <= end;
      d.setUTCMonth(d.getUTCMonth() + 1)
    ) {
      const year = d.getUTCFullYear();
      const month = String(d.getUTCMonth() + 1).padStart(2, "0");
      dates.push(`${year}-${month}`);
    }
  } else {
    const year = now.getUTCFullYear();
    const month = String(now.getUTCMonth() + 1).padStart(2, "0");
    dates.push(`${year}-${month}`);
  }

  return dates.map((date) => ({
    date,
    label: formatMonthLabel(date),
    visitors: countByMonth.get(date) ?? 0,
  }));
}

export async function recordArtworkView(input: {
  sessionId: string;
  paintingId: string;
  slug: string;
  title: string;
  category: ArtworkCategory;
}): Promise<void> {
  if (!getBackendStatus().mongodbConfigured) return;

  const db = await getDatabase();
  await db.collection("artwork_views").updateOne(
    {
      sessionId: input.sessionId,
      paintingId: input.paintingId,
    },
    {
      $setOnInsert: {
        sessionId: input.sessionId,
        paintingId: input.paintingId,
        slug: input.slug,
        title: input.title,
        category: input.category,
        viewedAt: new Date(),
      },
    },
    { upsert: true }
  );
}

export async function getMonthlyDailyCategoryViews(): Promise<
  DailyCategoryViewPoint[]
> {
  const now = new Date();
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth();
  const monthStart = new Date(Date.UTC(year, month, 1, 0, 0, 0, 0));
  const nextMonthStart = new Date(Date.UTC(year, month + 1, 1, 0, 0, 0, 0));
  const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

  const dailyMap = new Map<
    string,
    { Paintings: number; Drawings: number; Photography: number }
  >();

  const monthStr = String(month + 1).padStart(2, "0");
  for (let day = 1; day <= daysInMonth; day += 1) {
    const dayStr = String(day).padStart(2, "0");
    dailyMap.set(`${year}-${monthStr}-${dayStr}`, {
      Paintings: 0,
      Drawings: 0,
      Photography: 0,
    });
  }

  if (getBackendStatus().mongodbConfigured) {
    const db = await getDatabase();
    const rawStats = await db
      .collection("artwork_views")
      .aggregate<{
        _id: { date: string; category: ArtworkCategory };
        count: number;
      }>([
        {
          $match: {
            viewedAt: { $gte: monthStart, $lt: nextMonthStart },
            category: { $in: ["Paintings", "Drawings", "Photography"] },
          },
        },
        {
          $group: {
            _id: {
              date: { $dateToString: { format: "%Y-%m-%d", date: "$viewedAt" } },
              category: "$category",
            },
            count: { $sum: 1 },
          },
        },
      ])
      .toArray();

    for (const row of rawStats) {
      const bucket = dailyMap.get(row._id.date);
      if (!bucket) continue;
      if (
        row._id.category === "Paintings" ||
        row._id.category === "Drawings" ||
        row._id.category === "Photography"
      ) {
        bucket[row._id.category] = row.count;
      }
    }
  }

  return Array.from(dailyMap.entries()).map(([date, counts]) => ({
    date,
    label: formatDayLabel(date),
    ...counts,
  }));
}
