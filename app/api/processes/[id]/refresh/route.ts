import { NextRequest, NextResponse } from "next/server";
import { getProcess, updateProcess } from "@/lib/db";
import { fetchProcess } from "@/lib/datajud";

export async function POST(
  _req: NextRequest,
  { params }: { params: { id: string } }
) {
  const id = parseInt(params.id, 10);
  if (isNaN(id)) {
    return NextResponse.json({ error: "ID inválido" }, { status: 400 });
  }

  const row = getProcess(id);
  if (!row) {
    return NextResponse.json({ error: "Processo não encontrado" }, { status: 404 });
  }

  const key = process.env.DATAJUD_API_KEY;
  if (!key) {
    return NextResponse.json(
      { error: "DATAJUD_API_KEY não configurada no .env.local" },
      { status: 500 }
    );
  }

  try {
    const data = await fetchProcess(row.numero, row.endpoint, key);
    if (!data) {
      return NextResponse.json(
        { error: "Processo não encontrado na base do DataJud" },
        { status: 404 }
      );
    }
    const now = new Date().toISOString();
    updateProcess(id, JSON.stringify(data), now);
    return NextResponse.json({ ...row, data: JSON.stringify(data), updated_at: now });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    return NextResponse.json({ error: msg }, { status: 502 });
  }
}
