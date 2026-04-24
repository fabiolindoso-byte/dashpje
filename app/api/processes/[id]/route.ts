import { NextRequest, NextResponse } from "next/server";
import { deleteProcess } from "@/lib/db";

export async function DELETE(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }
  deleteProcess(id);
  return new NextResponse(null, { status: 204 });
}
