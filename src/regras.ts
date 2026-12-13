import { ajustar, diaDoMes, enesimoDiaUtil, nomeMes, ultimoDiaUtil } from "./datas";

export type Regime = "MEI" | "Simples" | "Presumido" | "Real";

export interface Empresa {
  id: string;
  nome: string;
  regime: Regime;
  uf: string;
  funcionarios: boolean;
  icms: boolean; // contribuinte de ICMS (comércio/indústria)
  iss: boolean; // prestador de serviços
  diaIcms: number;
  diaIss: number;
}

export type Categoria = "Guia" | "Declaração" | "Folha";

export interface Obrigacao {
  id: string; // único por empresa + obrigação + data
  empresa: Empresa;
  nome: string;
  categoria: Categoria;
  data: Date;
  competencia: string;
  obs?: string;
}

const comp = (ano: number, mes: number) => {
  const d = new Date(ano, mes - 1, 1);
  return `${nomeMes(d.getMonth())}/${d.getFullYear()}`;
};

/** Gera as obrigações com vencimento no mês informado (mes: 0-11). */
export function obrigacoesDoMes(e: Empresa, ano: number, mes: number): Obrigacao[] {
  const out: Obrigacao[] = [];
  const add = (nome: string, categoria: Categoria, data: Date, competencia: string, obs?: string) => {
    if (data.getMonth() !== mes || data.getFullYear() !== ano) return;
    out.push({ id: `${e.id}|${nome}|${data.toDateString()}`, empresa: e, nome, categoria, data, competencia, obs });
  };
  const anterior = comp(ano, mes);
  const fixo = (dia: number, modo: "antecipa" | "prorroga") => ajustar(diaDoMes(ano, mes, dia), modo);

  // ---- Regimes ----
  if (e.regime === "MEI") {
    add("DAS-MEI", "Guia", fixo(20, "prorroga"), anterior);
    if (mes === 4) add("DASN-SIMEI (declaração anual)", "Declaração", diaDoMes(ano, 4, 31), `${ano - 1}`);
  }

  if (e.regime === "Simples") {
    add("PGDAS-D e DAS", "Guia", fixo(20, "prorroga"), anterior);
    if (mes === 2) add("DEFIS (declaração anual)", "Declaração", diaDoMes(ano, 2, 31), `${ano - 1}`);
  }

  if (e.regime === "Presumido" || e.regime === "Real") {
    add("PIS e COFINS (DARF)", "Guia", fixo(25, "antecipa"), anterior);
    add("EFD-Contribuições", "Declaração", enesimoDiaUtil(ano, mes, 10), comp(ano, mes - 1), "Competência de dois meses antes.");
    add("DCTFWeb (tributos federais)", "Declaração", fixo(15, "antecipa"), anterior);
    add("EFD-Reinf", "Declaração", fixo(15, "antecipa"), anterior);
    add("IRRF sobre serviços e folha (DARF)", "Guia", fixo(20, "antecipa"), anterior, "Se houver retenção na competência.");

    if (e.regime === "Presumido") {
      if ([0, 3, 6, 9].includes(mes)) {
        const tri = Math.floor(((mes + 11) % 12) / 3) + 1;
        add("IRPJ e CSLL trimestral (DARF)", "Guia", ultimoDiaUtil(ano, mes), `${tri}º trimestre/${mes === 0 ? ano - 1 : ano}`, "Pode ser pago em 3 quotas.");
      }
    } else {
      add("IRPJ e CSLL por estimativa (DARF)", "Guia", ultimoDiaUtil(ano, mes), anterior, "Ou trimestral, conforme a opção da empresa.");
    }
    if (mes === 5) add("ECD (escrituração contábil digital)", "Declaração", ultimoDiaUtil(ano, 5), `${ano - 1}`, "Confira a obrigatoriedade no Lucro Presumido.");
    if (mes === 6) add("ECF (escrituração contábil fiscal)", "Declaração", ultimoDiaUtil(ano, 6), `${ano - 1}`);
  }

  // ---- Folha ----
  if (e.funcionarios) {
    add("Salários (5º dia útil)", "Folha", enesimoDiaUtil(ano, mes, 5), anterior);
    add("eSocial: eventos da folha", "Folha", fixo(15, "antecipa"), anterior);
    add("FGTS Digital", "Folha", fixo(20, "antecipa"), anterior);
    if (e.regime !== "MEI") add("INSS da folha (DARF da DCTFWeb)", "Folha", fixo(20, "antecipa"), anterior);
    if (mes === 10) add("13º salário: 1ª parcela", "Folha", ajustar(diaDoMes(ano, 10, 30), "antecipa"), `${ano}`);
    if (mes === 11) add("13º salário: 2ª parcela", "Folha", ajustar(diaDoMes(ano, 11, 20), "antecipa"), `${ano}`);
  }

  // ---- Estaduais e municipais ----
  if (e.icms && e.regime !== "MEI") {
    if (e.regime !== "Simples") {
      add(`ICMS próprio (${e.uf})`, "Guia", fixo(e.diaIcms, "prorroga"), anterior, "Prazo conforme a legislação do estado.");
      add(`EFD ICMS/IPI (${e.uf})`, "Declaração", fixo(e.diaIcms, "prorroga"), anterior, "Prazo conforme a legislação do estado.");
    } else {
      add(`ICMS-ST / DIFAL (${e.uf})`, "Guia", fixo(e.diaIcms, "prorroga"), anterior, "Se houver operações sujeitas.");
    }
  }
  if (e.iss && e.regime !== "MEI" && e.regime !== "Simples") {
    add("ISS próprio", "Guia", fixo(e.diaIss, "prorroga"), anterior, "Prazo conforme a legislação do município.");
  }

  return out;
}
