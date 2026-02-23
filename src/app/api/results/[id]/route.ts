import { NextRequest, NextResponse } from "next/server";
import { getResult } from "@/lib/store";

export async function GET(
    request: NextRequest,
    { params }: { params: { id: string } }
) {
    const result = getResult(params.id);

    if (!result) {
        return NextResponse.json({ error: "Result not found or expired" }, { status: 404 });
    }

    return NextResponse.json(result);
}
