import { NextResponse } from "next/server";
import { getStudioAuth } from "@/lib/auth";
import { isMongoConfigured } from "@/lib/env";
import {
  createInquiry,
  deleteInquiry,
  listInquiries,
  updateInquiryStatus,
} from "@/lib/inquiries";
import type { InquiryStatus } from "@/lib/types";

const VALID_STATUSES = new Set<InquiryStatus>([
  "unread",
  "read",
  "replied",
  "archived",
]);

export async function GET() {
  const auth = await getStudioAuth();
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const inquiries = await listInquiries();
    return NextResponse.json({ inquiries });
  } catch (err) {
    console.error("GET /api/inquiries failed:", err);
    return NextResponse.json(
      { error: "Failed to load inquiries." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  if (!isMongoConfigured()) {
    return NextResponse.json(
      {
        error:
          "Collector inquiries require MongoDB to be configured (MONGODB_URI).",
      },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      name?: string;
      email?: string;
      paintingId?: string | null;
      paintingTitle?: string | null;
      subject?: string;
      message?: string;
    };

    if (!body.name?.trim() || !body.email?.trim() || !body.message?.trim()) {
      return NextResponse.json(
        { error: "Name, email, and message are required." },
        { status: 400 }
      );
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email.trim())) {
      return NextResponse.json(
        { error: "Please provide a valid email address." },
        { status: 400 }
      );
    }

    const inquiry = await createInquiry({
      name: body.name,
      email: body.email,
      paintingId: body.paintingId ?? null,
      paintingTitle: body.paintingTitle ?? null,
      subject:
        body.subject?.trim() ||
        (body.paintingTitle
          ? `Inquiry: ${body.paintingTitle}`
          : "General Portfolio Inquiry"),
      message: body.message,
    });

    return NextResponse.json({ inquiry }, { status: 201 });
  } catch (err) {
    console.error("POST /api/inquiries failed:", err);
    return NextResponse.json(
      { error: "Failed to submit inquiry." },
      { status: 500 }
    );
  }
}

export async function PATCH(request: Request) {
  const auth = await getStudioAuth();
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as {
      id?: string;
      status?: InquiryStatus;
    };

    if (
      typeof body.id !== "string" ||
      typeof body.status !== "string" ||
      !VALID_STATUSES.has(body.status)
    ) {
      return NextResponse.json(
        { error: "Valid inquiry id and status are required." },
        { status: 400 }
      );
    }

    const updated = await updateInquiryStatus(body.id, body.status);
    if (!updated) {
      return NextResponse.json(
        { error: "Inquiry not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ inquiry: updated });
  } catch (err) {
    console.error("PATCH /api/inquiries failed:", err);
    return NextResponse.json(
      { error: "Failed to update inquiry." },
      { status: 500 }
    );
  }
}

export async function DELETE(request: Request) {
  const auth = await getStudioAuth();
  if (!auth.authorized) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (!isMongoConfigured()) {
    return NextResponse.json(
      { error: "MongoDB is not configured." },
      { status: 503 }
    );
  }

  try {
    const body = (await request.json()) as { id?: unknown };
    if (typeof body.id !== "string" || !body.id.trim()) {
      return NextResponse.json(
        { error: "Valid inquiry id is required." },
        { status: 400 }
      );
    }

    const deleted = await deleteInquiry(body.id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Feedback not found." },
        { status: 404 }
      );
    }

    return NextResponse.json({ deleted: true });
  } catch (err) {
    console.error("DELETE /api/inquiries failed:", err);
    return NextResponse.json(
      { error: "Failed to delete feedback." },
      { status: 500 }
    );
  }
}
