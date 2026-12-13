import "./style.css";
import "./calendario.css";
import { chaveData, feriados, nomeMes } from "./datas";
import { obrigacoesDoMes, type Empresa, type Obrigacao, type Regime } from "./regras";

const K_EMP = "calfiscal.empresas";
const K_FEITO = "calfiscal.feitos";

let empresas: Empresa[] = JSON.parse(localStorage.getItem(K_EMP) ?? "[]");
let feitos = new Set<string>(JSON.parse(localStorage.getItem(K_FEITO) ?? "[]"));
const hoje = new Date();
let ano = hoje.getFullYear();
let mes = hoje.getMonth();
let filtro = "";
let diaSelecionado: string | null = null;

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T;
const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
const fmt = (d: Date) => d.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
const semana = (d: Date) => d.toLocaleDateString("pt-BR", { weekday: "short" }).replace(".", "");

const salvar = () => {
  localStorage.setItem(K_EMP, JSON.stringify(empresas));
  localStorage.setItem(K_FEITO, JSON.stringify([...feitos]));
};

function obrigacoes(): Obrigacao[] {
  return empresas
    .filter((e) => !filtro || e.id === filtro)
    .flatMap((e) => obrigacoesDoMes(e, ano, mes))
    .sort((a, b) => a.data.getTime() - b.data.getTime() || a.empresa.nome.localeCompare(b.empresa.nome));
}

function status(o: Obrigacao): "feito" | "atrasado" | "proximo" | "futuro" {
  if (feitos.has(o.id)) return "feito";
  const h = new Date(hoje.getFullYear(), hoje.getMonth(), hoje.getDate());
  const dias = (o.data.getTime() - h.getTime()) / 86400000;
  if (dias < 0) return "atrasado";
  if (dias <= 3) return "proximo";
  return "futuro";
}

// ---------------- Calendário ----------------
function renderCalendario() {
  const nm = nomeMes(mes);
  $("titulo-mes").textContent = `${nm[0].toUpperCase()}${nm.slice(1)} de ${ano}`;
  const sel = $("filtro-empresa") as HTMLSelectElement;
  sel.innerHTML = `<option value="">Todas as empresas</option>` +
    empresas.map((e) => `<option value="${e.id}" ${e.id === filtro ? "selected" : ""}>${esc(e.nome)}</option>`).join("");

  const obs = obrigacoes();
  const cont = { feito: 0, atrasado: 0, proximo: 0, futuro: 0 };
  obs.forEach((o) => cont[status(o)]++);
  $("cards").innerHTML = [
    ["Obrigações no mês", obs.length, ""],
    ["Concluídas", cont.feito, "ok"],
    ["Vencem em até 3 dias", cont.proximo, cont.proximo ? "atencao" : ""],
    ["Atrasadas", cont.atrasado, cont.atrasado ? "ruim" : ""],
  ].map(([t, v, c]) => `<div class="card ${c}"><span>${t}</span><strong>${v}</strong></div>`).join("");

  // Grade do mês
  const porDia = new Map<string, Obrigacao[]>();
  obs.forEach((o) => porDia.set(chaveData(o.data), [...(porDia.get(chaveData(o.data)) ?? []), o]));
  const fer = feriados(ano);
  const primeiro = new Date(ano, mes, 1);
  const total = new Date(ano, mes + 1, 0).getDate();
  const celulas: string[] = ["dom", "seg", "ter", "qua", "qui", "sex", "sáb"].map((d) => `<div class="cab">${d}</div>`);
  for (let i = 0; i < primeiro.getDay(); i++) celulas.push(`<div class="dia vazio"></div>`);
  for (let d = 1; d <= total; d++) {
    const data = new Date(ano, mes, d);
    const k = chaveData(data);
    const lista = porDia.get(k) ?? [];
    const classes = ["dia"];
    if (data.getDay() === 0 || data.getDay() === 6 || fer.has(k)) classes.push("naoutil");
    if (k === chaveData(hoje)) classes.push("hoje");
    if (k === diaSelecionado) classes.push("sel");
    if (lista.length) classes.push("tem");
    const pend = lista.filter((o) => status(o) !== "feito");
    const pior = pend.some((o) => status(o) === "atrasado") ? "atrasado" : pend.some((o) => status(o) === "proximo") ? "proximo" : pend.length ? "futuro" : "feito";
    celulas.push(`<button class="${classes.join(" ")}" data-dia="${k}" ${lista.length ? "" : "disabled"} title="${fer.get(k) ?? ""}">
      <span class="n">${d}</span>
      ${fer.has(k) ? `<span class="fer">${esc(fer.get(k)!)}</span>` : ""}
      ${lista.length ? `<span class="qtd ${pior}">${lista.length}</span>` : ""}
    </button>`);
  }
  $("grade").innerHTML = celulas.join("");
  $("grade").querySelectorAll<HTMLButtonElement>("button.dia").forEach((b) =>
    b.addEventListener("click", () => { diaSelecionado = diaSelecionado === b.dataset.dia ? null : b.dataset.dia!; renderCalendario(); }),
  );

  // Lista
  const visiveis = diaSelecionado ? obs.filter((o) => chaveData(o.data) === diaSelecionado) : obs;
  $("titulo-lista").innerHTML = diaSelecionado
    ? `Vencimentos em ${diaSelecionado.split("-").reverse().join("/")} <button id="ver-todos" class="link">ver o mês todo</button>`
    : "Vencimentos do mês";
  $("ver-todos")?.addEventListener("click", () => { diaSelecionado = null; renderCalendario(); });

  if (!empresas.length) {
    $("lista").innerHTML = `<p class="vazio">Nenhuma empresa cadastrada. Vá na aba <b>Empresas</b> ou clique em <b>Carregar exemplo</b>.</p>`;
    return;
  }
  if (!visiveis.length) {
    $("lista").innerHTML = `<p class="vazio">Nenhum vencimento neste período.</p>`;
    return;
  }
  const rotulo = { feito: "concluída", atrasado: "atrasada", proximo: "vence logo", futuro: "a vencer" };
  $("lista").innerHTML = `<div class="tabela"><table><thead><tr><th></th><th>Vencimento</th><th>Obrigação</th><th>Empresa</th><th>Competência</th><th>Situação</th></tr></thead><tbody>${
    visiveis.map((o) => {
      const s = status(o);
      return `<tr class="${s}">
        <td><input type="checkbox" data-id="${esc(o.id)}" ${s === "feito" ? "checked" : ""} aria-label="Marcar como concluída" /></td>
        <td class="num">${fmt(o.data)} <small>${semana(o.data)}</small></td>
        <td><strong>${esc(o.nome)}</strong> <span class="cat">${o.categoria}</span>${o.obs ? `<br><small>${esc(o.obs)}</small>` : ""}</td>
        <td>${esc(o.empresa.nome)} <small>${o.empresa.regime}</small></td>
        <td>${esc(o.competencia)}</td>
        <td><span class="st ${s}">${rotulo[s]}</span></td>
      </tr>`;
    }).join("")
  }</tbody></table></div>`;
  $("lista").querySelectorAll<HTMLInputElement>("input[type=checkbox]").forEach((c) =>
    c.addEventListener("change", () => {
      c.checked ? feitos.add(c.dataset.id!) : feitos.delete(c.dataset.id!);
      salvar();
      renderCalendario();
    }),
  );
}

// ---------------- Empresas ----------------
const REGIME_NOME: Record<Regime, string> = { MEI: "MEI", Simples: "Simples Nacional", Presumido: "Lucro Presumido", Real: "Lucro Real" };

function renderEmpresas() {
  $("n-empresas").textContent = String(empresas.length);
  if (!empresas.length) {
    $("lista-empresas").innerHTML = `<p class="vazio">Nenhuma empresa cadastrada ainda.</p>`;
    return;
  }
  $("lista-empresas").innerHTML = `<div class="tabela"><table><thead><tr><th>Empresa</th><th>Regime</th><th>UF</th><th>Perfil</th><th></th></tr></thead><tbody>${
    empresas.map((e) => `<tr>
      <td><strong>${esc(e.nome)}</strong></td>
      <td>${REGIME_NOME[e.regime]}</td>
      <td>${esc(e.uf)}</td>
      <td>${[e.funcionarios && "folha", e.icms && `ICMS dia ${e.diaIcms}`, e.iss && `ISS dia ${e.diaIss}`].filter(Boolean).join(" · ") || "—"}</td>
      <td class="num"><button class="link" data-editar="${e.id}">editar</button> <button class="link perigo" data-excluir="${e.id}">excluir</button></td>
    </tr>`).join("")
  }</tbody></table></div>`;
  $("lista-empresas").querySelectorAll<HTMLButtonElement>("[data-editar]").forEach((b) => b.addEventListener("click", () => editar(b.dataset.editar!)));
  $("lista-empresas").querySelectorAll<HTMLButtonElement>("[data-excluir]").forEach((b) =>
    b.addEventListener("click", () => {
      const e = empresas.find((x) => x.id === b.dataset.excluir)!;
      if (!confirm(`Excluir ${e.nome} da carteira?`)) return;
      empresas = empresas.filter((x) => x.id !== e.id);
      if (filtro === e.id) filtro = "";
      salvar();
      renderTudo();
    }),
  );
}

const form = $("form-empresa") as HTMLFormElement;

function editar(id: string) {
  const e = empresas.find((x) => x.id === id)!;
  const f = form.elements as unknown as Record<string, HTMLInputElement>;
  f.id.value = e.id; f.nome.value = e.nome; f.regime.value = e.regime; f.uf.value = e.uf;
  f.funcionarios.checked = e.funcionarios; f.icms.checked = e.icms; f.iss.checked = e.iss;
  f.diaIcms.value = String(e.diaIcms); f.diaIss.value = String(e.diaIss);
  $("btn-salvar").textContent = "Salvar alterações";
  $("btn-cancelar").hidden = false;
  form.scrollIntoView({ behavior: "smooth" });
}

function limparForm() {
  form.reset();
  (form.elements.namedItem("id") as HTMLInputElement).value = "";
  $("btn-salvar").textContent = "Adicionar empresa";
  $("btn-cancelar").hidden = true;
}

form.addEventListener("submit", (ev) => {
  ev.preventDefault();
  const d = new FormData(form);
  const e: Empresa = {
    id: (d.get("id") as string) || crypto.randomUUID(),
    nome: (d.get("nome") as string).trim(),
    regime: d.get("regime") as Regime,
    uf: (d.get("uf") as string).trim().toUpperCase(),
    funcionarios: d.has("funcionarios"),
    icms: d.has("icms"),
    iss: d.has("iss"),
    diaIcms: Number(d.get("diaIcms")) || 20,
    diaIss: Number(d.get("diaIss")) || 10,
  };
  const i = empresas.findIndex((x) => x.id === e.id);
  i >= 0 ? (empresas[i] = e) : empresas.push(e);
  salvar();
  limparForm();
  renderTudo();
});
$("btn-cancelar").addEventListener("click", limparForm);

// ---------------- Exportar .ics ----------------
function exportarIcs() {
  const obs = obrigacoes();
  if (!obs.length) return alert("Não há vencimentos neste mês para exportar.");
  const d8 = (d: Date) => chaveData(d).replace(/-/g, "");
  const limpa = (s: string) => s.replace(/[,;\\]/g, (c) => "\\" + c);
  const eventos = obs.map((o) => {
    const fim = new Date(o.data.getFullYear(), o.data.getMonth(), o.data.getDate() + 1);
    return [
      "BEGIN:VEVENT",
      `UID:${d8(o.data)}-${Math.abs(hash(o.id))}@calendario-fiscal`,
      `DTSTAMP:${d8(new Date())}T000000Z`,
      `DTSTART;VALUE=DATE:${d8(o.data)}`,
      `DTEND;VALUE=DATE:${d8(fim)}`,
      `SUMMARY:${limpa(`${o.nome} – ${o.empresa.nome}`)}`,
      `DESCRIPTION:${limpa(`Competência ${o.competencia}. ${o.obs ?? ""}`)}`,
      "END:VEVENT",
    ].join("\r\n");
  });
  const ics = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Calendario Fiscal//PT-BR", ...eventos, "END:VCALENDAR"].join("\r\n");
  const url = URL.createObjectURL(new Blob([ics], { type: "text/calendar;charset=utf-8" }));
  Object.assign(document.createElement("a"), { href: url, download: `obrigacoes-${ano}-${String(mes + 1).padStart(2, "0")}.ics` }).click();
  URL.revokeObjectURL(url);
}
function hash(s: string) { let h = 0; for (const c of s) h = (h * 31 + c.charCodeAt(0)) | 0; return h; }

// ---------------- Exemplo ----------------
function carregarExemplo() {
  if (empresas.length && !confirm("Substituir as empresas cadastradas pelas de exemplo?")) return;
  const base = { uf: "SP", diaIcms: 20, diaIss: 10 };
  empresas = [
    { ...base, id: crypto.randomUUID(), nome: "Padaria Pão Quente Ltda (exemplo)", regime: "Simples", funcionarios: true, icms: true, iss: false },
    { ...base, id: crypto.randomUUID(), nome: "João Silva Eletricista MEI (exemplo)", regime: "MEI", funcionarios: false, icms: false, iss: true },
    { ...base, id: crypto.randomUUID(), nome: "Consultoria Alfa S.A. (exemplo)", regime: "Presumido", funcionarios: true, icms: false, iss: true },
    { ...base, id: crypto.randomUUID(), nome: "Indústria Beta Ltda (exemplo)", regime: "Real", funcionarios: true, icms: true, iss: false },
  ];
  feitos = new Set();
  filtro = "";
  salvar();
  renderTudo();
}

// ---------------- Navegação ----------------
function renderTudo() { renderCalendario(); renderEmpresas(); }

const mudarMes = (delta: number) => {
  const d = new Date(ano, mes + delta, 1);
  ano = d.getFullYear(); mes = d.getMonth(); diaSelecionado = null;
  renderCalendario();
};
$("mes-ant").addEventListener("click", () => mudarMes(-1));
$("mes-prox").addEventListener("click", () => mudarMes(1));
$("mes-hoje").addEventListener("click", () => { ano = hoje.getFullYear(); mes = hoje.getMonth(); diaSelecionado = null; renderCalendario(); });
$("filtro-empresa").addEventListener("change", (e) => { filtro = (e.target as HTMLSelectElement).value; renderCalendario(); });
$("btn-exemplo").addEventListener("click", carregarExemplo);
$("btn-ics").addEventListener("click", exportarIcs);
document.querySelectorAll<HTMLButtonElement>(".aba").forEach((b) =>
  b.addEventListener("click", () => {
    document.querySelectorAll(".aba").forEach((x) => x.classList.toggle("ativa", x === b));
    $("aba-calendario").hidden = b.dataset.aba !== "calendario";
    $("aba-empresas").hidden = b.dataset.aba !== "empresas";
  }),
);

renderTudo();
