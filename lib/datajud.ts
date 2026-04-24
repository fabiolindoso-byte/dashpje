const BASE_URL = "https://api-publica.datajud.cnj.jus.br";

// Estado courts: TT (01-27) → state abbreviation
const TJ_STATES: Record<string, string> = {
  "01": "ac", "02": "al", "03": "ap", "04": "am", "05": "ba",
  "06": "ce", "07": "df", "08": "es", "09": "go", "10": "ma",
  "11": "mt", "12": "ms", "13": "mg", "14": "pa", "15": "pb",
  "16": "pr", "17": "pe", "18": "pi", "19": "rj", "20": "rn",
  "21": "rs", "22": "ro", "23": "rr", "24": "sc", "25": "sp",
  "26": "se", "27": "to",
};

const TRE_STATES: Record<string, string> = {
  "01": "ac", "02": "al", "03": "ap", "04": "am", "05": "ba",
  "06": "ce", "07": "df", "08": "es", "09": "go", "10": "ma",
  "11": "mt", "12": "ms", "13": "mg", "14": "pa", "15": "pb",
  "16": "pr", "17": "pe", "18": "pi", "19": "rj", "20": "rn",
  "21": "rs", "22": "ro", "23": "rr", "24": "sc", "25": "sp",
  "26": "se", "27": "to",
};

export function cleanNumber(numero: string): string {
  return numero.replace(/\D/g, "");
}

export function detectEndpoint(numero: string): string | null {
  const digits = cleanNumber(numero);
  if (digits.length !== 20) return null;

  const j = digits[13];
  const tt = digits.slice(14, 16);

  switch (j) {
    case "1": return "api_publica_stf";
    case "2": return "api_publica_cnj";
    case "3": return "api_publica_stj";
    case "4": {
      const n = parseInt(tt, 10);
      if (n >= 1 && n <= 6) return `api_publica_trf${n}`;
      return null;
    }
    case "5": {
      const n = parseInt(tt, 10);
      if (n >= 1 && n <= 24) return `api_publica_trt${n}`;
      return null;
    }
    case "6": {
      if (tt === "00") return "api_publica_tse";
      const state = TRE_STATES[tt];
      return state ? `api_publica_tre_${state}` : null;
    }
    case "7": return "api_publica_stm";
    case "8": {
      const state = TJ_STATES[tt];
      return state ? `api_publica_tj${state}` : null;
    }
    case "9": {
      const n = parseInt(tt, 10);
      if (n >= 1 && n <= 3) return `api_publica_cjm${n}`;
      return null;
    }
    default:
      return null;
  }
}

export interface Movimento {
  dataHora: string;
  nome: string;
  codigo: number;
}

export interface ProcessData {
  numeroProcesso: string;
  classe?: { nome: string };
  assuntos?: { nome: string }[];
  orgaoJulgador?: { nome: string };
  dataAjuizamento?: string;
  movimentos: Movimento[];
}

export async function fetchProcess(
  numero: string,
  endpoint: string,
  apiKey: string
): Promise<ProcessData | null> {
  const digits = cleanNumber(numero);
  const url = `${BASE_URL}/${endpoint}/_search`;

  const res = await fetch(url, {
    method: "POST",
    headers: {
      Authorization: apiKey,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query: { match: { numeroProcesso: digits } },
    }),
  });

  if (!res.ok) {
    throw new Error(`DataJud retornou ${res.status}: ${await res.text()}`);
  }

  const json = await res.json();
  const hits = json?.hits?.hits ?? [];
  if (hits.length === 0) return null;

  const source = hits[0]._source as ProcessData;
  // Sort movimentos descending by date
  if (source.movimentos) {
    source.movimentos.sort(
      (a, b) => new Date(b.dataHora).getTime() - new Date(a.dataHora).getTime()
    );
  }
  return source;
}
