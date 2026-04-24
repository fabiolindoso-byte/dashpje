"use client";

import { useState, useEffect, useCallback } from "react";

interface Movimento {
  dataHora: string;
  nome: string;
  codigo: number;
}

interface ProcessData {
  numeroProcesso: string;
  classe?: { nome: string };
  assuntos?: { nome: string }[];
  orgaoJulgador?: { nome: string };
  dataAjuizamento?: string;
  movimentos: Movimento[];
}

interface ProcessRow {
  id: number;
  numero: string;
  endpoint: string;
  updated_at: string | null;
  data: string | null;
}

function formatNumero(num: string): string {
  if (num.length !== 20) return num;
  return `${num.slice(0, 7)}-${num.slice(7, 9)}.${num.slice(9, 13)}.${num[13]}.${num.slice(14, 16)}.${num.slice(16)}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return "—";
  return new Date(iso).toLocaleString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function formatDateShort(iso: string): string {
  return new Date(iso).toLocaleDateString("pt-BR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

export default function Home() {
  const [processes, setProcesses] = useState<ProcessRow[]>([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [refreshingId, setRefreshingId] = useState<number | null>(null);
  const [refreshingAll, setRefreshingAll] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  const loadProcesses = useCallback(async () => {
    const res = await fetch("/api/processes");
    const data = await res.json();
    setProcesses(data);
  }, []);

  useEffect(() => {
    loadProcesses();
  }, [loadProcesses]);

  async function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/processes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ numero: input.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
      } else {
        setInput("");
        await loadProcesses();
      }
    } finally {
      setLoading(false);
    }
  }

  async function handleRefresh(id: number) {
    setRefreshingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/processes/${id}/refresh`, { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error);
      } else {
        setProcesses((prev) =>
          prev.map((p) => (p.id === id ? { ...p, ...data } : p))
        );
      }
    } finally {
      setRefreshingId(null);
    }
  }

  async function handleRefreshAll() {
    setRefreshingAll(true);
    setError(null);
    for (const p of processes) {
      await handleRefresh(p.id);
    }
    setRefreshingAll(false);
  }

  async function handleDelete(id: number) {
    await fetch(`/api/processes/${id}`, { method: "DELETE" });
    setProcesses((prev) => prev.filter((p) => p.id !== id));
    if (expandedId === id) setExpandedId(null);
  }

  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900">DashPJe</h1>
        <p className="text-gray-500 text-sm mt-1">
          Acompanhe andamentos de processos via DataJud / CNJ
        </p>
      </div>

      {/* Add form */}
      <form onSubmit={handleAdd} className="flex gap-2 mb-6">
        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Número do processo (ex: 0001234-56.2023.5.01.0001)"
          className="flex-1 border border-gray-300 rounded-lg px-4 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
          disabled={loading}
        />
        <button
          type="submit"
          disabled={loading || !input.trim()}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg text-sm font-medium hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
        >
          {loading ? "Adicionando..." : "Adicionar"}
        </button>
      </form>

      {error && (
        <div className="mb-4 p-3 bg-red-50 border border-red-200 text-red-700 rounded-lg text-sm">
          {error}
        </div>
      )}

      {/* Actions */}
      {processes.length > 0 && (
        <div className="flex justify-end mb-3">
          <button
            onClick={handleRefreshAll}
            disabled={refreshingAll}
            className="text-sm text-blue-600 hover:text-blue-800 disabled:opacity-50"
          >
            {refreshingAll ? "Atualizando todos..." : "Atualizar todos"}
          </button>
        </div>
      )}

      {/* Process list */}
      {processes.length === 0 ? (
        <div className="text-center py-16 text-gray-400 text-sm">
          Nenhum processo cadastrado ainda.
        </div>
      ) : (
        <ul className="space-y-3">
          {processes.map((p) => {
            const parsed: ProcessData | null = p.data ? JSON.parse(p.data) : null;
            const lastMovimento = parsed?.movimentos?.[0] ?? null;
            const isExpanded = expandedId === p.id;
            const isRefreshing = refreshingId === p.id;

            return (
              <li key={p.id} className="bg-white border border-gray-200 rounded-xl shadow-sm">
                {/* Header */}
                <div
                  className="flex items-start justify-between px-5 py-4 cursor-pointer"
                  onClick={() => setExpandedId(isExpanded ? null : p.id)}
                >
                  <div className="flex-1 min-w-0">
                    <p className="font-mono text-sm font-semibold text-gray-800 truncate">
                      {formatNumero(p.numero)}
                    </p>
                    {parsed?.classe && (
                      <p className="text-xs text-gray-500 mt-0.5">{parsed.classe.nome}</p>
                    )}
                    {parsed?.orgaoJulgador && (
                      <p className="text-xs text-gray-400">{parsed.orgaoJulgador.nome}</p>
                    )}
                    {lastMovimento ? (
                      <p className="text-xs text-gray-600 mt-2">
                        <span className="font-medium">Último andamento:</span>{" "}
                        {lastMovimento.nome}
                        <span className="text-gray-400">
                          {" "}· {formatDateShort(lastMovimento.dataHora)}
                        </span>
                      </p>
                    ) : (
                      <p className="text-xs text-gray-400 mt-2 italic">
                        {p.updated_at ? "Nenhum andamento encontrado" : "Ainda não consultado"}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-2 ml-4 shrink-0">
                    <span className="text-xs text-gray-400">
                      {p.updated_at ? formatDate(p.updated_at) : "—"}
                    </span>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleRefresh(p.id); }}
                      disabled={isRefreshing || refreshingAll}
                      className="text-xs bg-gray-100 hover:bg-blue-50 hover:text-blue-700 text-gray-600 px-3 py-1 rounded-lg disabled:opacity-50"
                    >
                      {isRefreshing ? "..." : "Atualizar"}
                    </button>
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDelete(p.id); }}
                      className="text-xs text-gray-400 hover:text-red-600 px-2 py-1"
                    >
                      ✕
                    </button>
                  </div>
                </div>

                {/* Expanded andamentos */}
                {isExpanded && parsed && (
                  <div className="border-t border-gray-100 px-5 py-4">
                    <p className="text-xs font-semibold text-gray-500 uppercase tracking-wide mb-3">
                      Últimos andamentos
                    </p>
                    {parsed.movimentos && parsed.movimentos.length > 0 ? (
                      <ul className="space-y-2">
                        {parsed.movimentos.slice(0, 10).map((m, i) => (
                          <li key={i} className="flex gap-3 text-sm">
                            <span className="text-gray-400 shrink-0 w-20 text-xs pt-0.5">
                              {formatDateShort(m.dataHora)}
                            </span>
                            <span className="text-gray-700">{m.nome}</span>
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <p className="text-sm text-gray-400 italic">Nenhum andamento disponível.</p>
                    )}
                    {parsed.dataAjuizamento && (
                      <p className="text-xs text-gray-400 mt-4">
                        Ajuizamento: {formatDateShort(parsed.dataAjuizamento)}
                      </p>
                    )}
                    {parsed.assuntos && parsed.assuntos.length > 0 && (
                      <p className="text-xs text-gray-400 mt-1">
                        Assunto: {parsed.assuntos[0].nome}
                      </p>
                    )}
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
