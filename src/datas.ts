// Datas e dias úteis, considerando feriados nacionais.

function pascoa(ano: number): Date {
  // Algoritmo de Meeus/Jones/Butcher
  const a = ano % 19, b = Math.floor(ano / 100), c = ano % 100;
  const d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25);
  const g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7;
  const m = Math.floor((a + 11 * h + 22 * l) / 451);
  const mes = Math.floor((h + l - 7 * m + 114) / 31);
  const dia = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(ano, mes - 1, dia);
}

const somaDias = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
export const chaveData = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

const cache = new Map<number, Map<string, string>>();

/** Feriados nacionais (e pontos facultativos com efeito bancário: Carnaval). */
export function feriados(ano: number): Map<string, string> {
  if (cache.has(ano)) return cache.get(ano)!;
  const p = pascoa(ano);
  const lista: [Date, string][] = [
    [new Date(ano, 0, 1), "Confraternização Universal"],
    [somaDias(p, -48), "Carnaval"],
    [somaDias(p, -47), "Carnaval"],
    [somaDias(p, -2), "Sexta-feira Santa"],
    [new Date(ano, 3, 21), "Tiradentes"],
    [new Date(ano, 4, 1), "Dia do Trabalho"],
    [somaDias(p, 60), "Corpus Christi"],
    [new Date(ano, 8, 7), "Independência"],
    [new Date(ano, 9, 12), "Nossa Senhora Aparecida"],
    [new Date(ano, 10, 2), "Finados"],
    [new Date(ano, 10, 15), "Proclamação da República"],
    [new Date(ano, 10, 20), "Consciência Negra"],
    [new Date(ano, 11, 25), "Natal"],
  ];
  const m = new Map(lista.map(([d, n]) => [chaveData(d), n]));
  cache.set(ano, m);
  return m;
}

export function ehDiaUtil(d: Date): boolean {
  const dow = d.getDay();
  return dow !== 0 && dow !== 6 && !feriados(d.getFullYear()).has(chaveData(d));
}

/** Dia fixo do mês, limitado ao último dia do mês. */
export function diaDoMes(ano: number, mes: number, dia: number): Date {
  const ultimo = new Date(ano, mes + 1, 0).getDate();
  return new Date(ano, mes, Math.min(dia, ultimo));
}

/** Ajusta para dia útil: antecipa (volta) ou prorroga (avança). */
export function ajustar(d: Date, modo: "antecipa" | "prorroga"): Date {
  let x = d;
  while (!ehDiaUtil(x)) x = somaDias(x, modo === "antecipa" ? -1 : 1);
  return x;
}

export function ultimoDiaUtil(ano: number, mes: number): Date {
  return ajustar(new Date(ano, mes + 1, 0), "antecipa");
}

export function enesimoDiaUtil(ano: number, mes: number, n: number): Date {
  let d = new Date(ano, mes, 1), conta = 0;
  while (true) {
    if (ehDiaUtil(d)) conta++;
    if (conta === n) return d;
    d = somaDias(d, 1);
  }
}

export const nomeMes = (mes: number) =>
  ["janeiro", "fevereiro", "março", "abril", "maio", "junho", "julho", "agosto", "setembro", "outubro", "novembro", "dezembro"][mes];
