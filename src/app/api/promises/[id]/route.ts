import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getServiceClient } from "@/lib/supabase";
import { verifySessionToken } from "@/lib/session";

function checkAuth(): boolean {
  const token = cookies().get("admin_token")?.value;
  return !!token && verifySessionToken(token);
}

export async function PUT(
  request: Request,
  { params }: { params: { id: string } }
) {
  if (!checkAuth()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();

    if (!body.politician || !body.title || !body.description) {
      return NextResponse.json(
        { error: "politician, title, and description are required" },
        { status: 400 }
      );
    }

    const allowedStatuses = ["kept", "in_progress", "broken"];
    const allowedCategories = ["Healthcare", "Economy", "Governance", "Infrastructure"];

    if (!allowedStatuses.includes(body.status)) {
      return NextResponse.json({ error: "Invalid status" }, { status: 400 });
    }

    if (!allowedCategories.includes(body.category)) {
      return NextResponse.json({ error: "Invalid category" }, { status: 400 });
    }

    // Only allow http/https URLs to prevent javascript: protocol injection
    function isValidUrl(u: string): boolean {
      try {
        const parsed = new URL(u);
        return parsed.protocol === "http:" || parsed.protocol === "https:";
      } catch {
        return false;
      }
    }

    const sanitized = {
      politician: body.politician.trim(),
      title: body.title.trim(),
      description: body.description.trim(),
      status: body.status,
      category: body.category,
      evidence_urls: Array.isArray(body.evidence_urls)
        ? body.evidence_urls
            .filter((u: unknown) => typeof u === "string")
            .map((u: string) => u.trim())
            .filter((u: string) => Boolean(u) && isValidUrl(u))
        : [],
      date_made: body.date_made || null,
      date_by: body.date_by || null,
    };

    const service = getServiceClient();
    const { data, error } = await service
      .from("promises")
      .update(sanitized)
      .eq("id", params.id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json(data);
  } catch {
    return NextResponse.json(
      { error: "Invalid request body" },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: { id: string } }
) {
  if (!checkAuth()) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const service = getServiceClient();
  const { error } = await service
    .from("promises")
    .delete()
    .eq("id", params.id);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ success: true });
}
