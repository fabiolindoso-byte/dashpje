import { NextRequest, NextResponse } from "next/server";
import { listProcesses, addProcess } from "@/lib/db";
import { detectEndpoint, cleanNumber } from "@/lib/datajud";

export function GET() {
  const processes = listProcesses();
  return NextResponse.json(processes);
}

export async function POST(req: NextRequest) {
  const { numero } = await req.json();
  if (!numero || typeof numero !== "string") {
    return NextResponse.json({ error: "Número inválido" }, { status: 400 });
  }

  const digits = cleanNumber(numero);
  if (digits.length !== 20) {
    return NextResponse.json(
      { error: "O número do processo deve ter 20 dígitos no formato CNJ" },
      { status: 400 }
    );
  }

  const endpoint = detectEndpoint(digits);
  if (!endpoint) {
    return NextResponse.json(
      { error: "Não foi possível identificar o tribunal pelo número informado" },
      { status: 400 }
    );
  }

  try {
    const process = addProcess(digits, endpoint);
    return NextResponse.json(process, { status: 201 });
  } catch (e: unknown) {
    const msg = e instanceof Error ? e.message : String(e);
    if (msg.includes("UNIQUE")) {
      return NextResponse.json({ error: "Processo já cadastrado" }, { status: 409 });
    }
    return NextResponse.json({ error: msg }, { status: 500 });
  }
}
