import type { Filtro, Ordem } from "../contratos/tipos";
import type { AcoesItemAcademico } from "../contratos/acoes-item";
import type { AcoesAtividadePratica } from "../contratos/acoes-atividade";
import type { AcoesTrabalhoEmGrupo } from "../contratos/acoes-trabalho-grupo";
import { AtividadePratica } from "../dominio/atividade-academico";
import { TrabalhoEmGrupo } from "../dominio/trabalho-em-grupo";
import { Lembrete } from "../dominio/lembrete";
import { Workspace } from "../dominio/workspace";
import { carregarEstudante, criarCenarioInicial, salvarEstudante } from "./estado-local";

function elemento<T extends HTMLElement = HTMLElement>(id: string): T {
    const encontrado = document.getElementById(id);
    if (!encontrado) throw new Error(`Elemento ausente no HTML: ${id}`);
    return encontrado as T;
}

function texto(id: string, valor: string | number): void {
    elemento(id).textContent = String(valor);
}

function carregar() {
    try {
        return carregarEstudante();
    } catch {
        texto("erro-storage", "Dados salvos corrompidos. Restaurando cenário inicial.");
        const inicial = criarCenarioInicial();
        try {
            salvarEstudante(inicial);
        } catch {}
        return inicial;
    }
}

let estudante = carregar();
let disciplina: Workspace | undefined;
let filtro: Filtro = "todos";
const campoDeBusca = elemento<HTMLInputElement>("input-busca-ws");
const seletorDeOrdem = elemento<HTMLSelectElement>("select-ordenacao-ws");
const botoesDeFiltro = Array.from(elemento("filtros").getElementsByTagName("button"));

function alterar(acao: () => void): void {
    try {
        acao();
        try {
            salvarEstudante(estudante);
            texto("erro-storage", "");
        } catch {
            estudante = carregar(); // Desfaz na memória o que não pôde ser salvo
            texto("erro-storage", "Não foi possível salvar no navegador. A alteração foi desfeita.");
        }
    } catch (erro) {
        alert(erro instanceof Error ? erro.message : "Falha ao alterar o item.");
    }
    renderizar();
}

function abrir(workspace?: Workspace): void {
    disciplina = workspace;
    filtro = "todos";
    campoDeBusca.value = "";
    mostrarMenu(false);
    elemento<HTMLDialogElement>("modal-busca").close();
    renderizar();
}

function botaoDisciplina(codigo: string, legenda: string): HTMLButtonElement {
    const botao = document.createElement("button");
    botao.className = "w-full text-left rounded-xl border border-primario/20 p-3 hover:bg-claro dark:hover:bg-slate-800";
    botao.textContent = legenda;
    botao.onclick = () => abrir(estudante.buscarWorkspace(codigo));
    return botao;
}

function mostrarLista(id: string, itens: HTMLElement[], vazio: string): void {
    elemento(id).replaceChildren(...(itens.length ? itens : [vazio]));
}

function resumo(item: AcoesItemAcademico): HTMLButtonElement {
    const workspace = estudante.buscarWorkspace(item.getWorkspaceId());
    const detalhe = item.obterPrazo()?.toLocaleDateString("pt-BR") ?? item.getDescricao();
    return botaoDisciplina(item.getWorkspaceId(), [workspace?.nome, item.getTitulo(), detalhe].filter(Boolean).join(" · "));
}

function painel(): void {
    const semana = estudante.listarProximosPrazosDaSemana();
    const atrasos = estudante.listarEmAtraso();
    const fixados = estudante.listarLembretesFixados();
    texto("metrica-semana", semana.length);
    texto("metrica-atraso", atrasos.length);
    texto("metrica-fixados", fixados.length);
    texto("metrica-concluidas", `${estudante.contarConcluidosNaSemana()} / ${estudante.contarConcluidosNoMes()}`);
    mostrarLista("dashboard-lista-semana", semana.map(resumo), "Nenhum prazo nos próximos 7 dias.");
    mostrarLista("dashboard-lista-atraso", atrasos.map(resumo), "Nenhuma tarefa em atraso.");
    mostrarLista("dashboard-mural-fixados", fixados.map(resumo), "Nenhum lembrete fixado.");
    const pendentes = estudante.contarPendentesPorDisciplina().map(({ codigo, nome, pendentes }) =>
        botaoDisciplina(codigo, `${nome} · ${pendentes} pendente(s)`));
    mostrarLista("dashboard-pendentes-disciplina", pendentes, "Nenhuma disciplina cadastrada.");
}

function temChecklist(item: AcoesItemAcademico): item is AcoesItemAcademico & AcoesAtividadePratica {
    return "listarChecklist" in item && "definirPasso" in item && "obterLinkEntrega" in item;
}

function temEtapas(item: AcoesItemAcademico): item is AcoesItemAcademico & AcoesTrabalhoEmGrupo {
    return "getEtapas" in item && "marcarEtapaComoEntregue" in item;
}

function criarCartao(workspace: Workspace, item: AcoesItemAcademico): HTMLElement {
    const modelo = elemento<HTMLTemplateElement>("modelo-item");
    const artigo = modelo.content.firstElementChild!.cloneNode(true) as HTMLElement;
    const campo = (nome: string) => artigo.querySelector<HTMLElement>(`[data-campo="${nome}"]`)!;
    const botao = (nome: string) => artigo.querySelector<HTMLButtonElement>(`[data-btn="${nome}"]`)!;
    const situacao = item.estaConcluido() ? "Concluída" : item.verificarSeAtrasada() ? "Atrasada" : "";
    campo("categoria").textContent = [item.obterCategoria(), situacao].filter(Boolean).join(" · ");
    campo("titulo").textContent = item.getTitulo();
    campo("descricao").textContent = item.getDescricao();
    campo("resumo").textContent = item.obterExibicaoFormatada();

    function passo(tipo: string, indice: number, legenda: string, feito: boolean, marcar: (valor: boolean) => void) {
        const linha = document.createElement("label");
        const caixa = document.createElement("input");
        caixa.type = "checkbox";
        caixa.dataset.idx = String(indice);
        caixa.dataset.tipo = tipo;
        caixa.checked = feito;
        caixa.disabled = tipo === "etapa" && feito;
        caixa.onchange = () => alterar(() => marcar(caixa.checked));
        linha.className = "block text-sm";
        linha.append(caixa, " " + legenda);
        campo("passos").append(linha);
    }

    if (temChecklist(item)) {
        item.listarChecklist().forEach((subtarefa, indice) => {
            passo("checklist", indice, subtarefa.descricao, subtarefa.feita, valor => item.definirPasso(indice, valor));
        });
        const enderecoDeEntrega = item.obterLinkEntrega();
        if (enderecoDeEntrega) {
            const link = artigo.querySelector("a")!;
            link.href = enderecoDeEntrega;
            link.hidden = false;
        }
    }
    if (temEtapas(item)) {
        campo("equipe").textContent = `Papel: ${item.getPapelDoAluno()} · Equipe: ${item.getColegasDeEquipe().join(", ")}`;
        item.getEtapas().forEach((etapa, indice) => {
            const legenda = `${etapa.titulo} (${etapa.responsavel})`;
            passo("etapa", indice, legenda, etapa.entregue, () => item.marcarEtapaComoEntregue(indice));
        });
    }
    if ("alternarFixacao" in item && typeof item.alternarFixacao === "function") {
        const alternar = item.alternarFixacao.bind(item);
        botao("fixar").hidden = false;
        botao("fixar").textContent = item.estaFixado() ? "Desafixar" : "Fixar";
        botao("fixar").onclick = () => alterar(alternar);
    }
    const concluir = botao("concluir");
    if (item.exigeEntrega() && !item.estaConcluido()) {
        concluir.hidden = false;
        concluir.onclick = () => alterar(() => item.marcarComoConcluida());
    } else {
        concluir.remove();
    }
    botao("excluir").onclick = () => alterar(() => workspace.removerItem(item.getId()));
    return artigo;
}

function listarDisciplina(workspace: Workspace): void {
    texto("ws-titulo", workspace.nome);
    texto("ws-codigo", workspace.codigo);
    texto("ws-professor", workspace.professor);
    texto("ws-sala", workspace.salaOuLink ?? "–");
    texto("ws-horario", workspace.horario ?? "–");
    texto("ws-total-atividades", workspace.totalDeAtividades());
    const taxa = Math.round(workspace.taxaDeConclusao());
    texto("ws-progresso-texto", `${taxa}%`);
    elemento("ws-progresso-barra").style.width = `${taxa}%`;
    elemento("ws-progresso-barra").parentElement?.setAttribute("aria-valuenow", String(taxa));

    let filtrados = workspace.listarItens();
    if (filtro === "pendentes") filtrados = workspace.listarPendentes();
    if (filtro === "concluidas") filtrados = workspace.listarConcluidos();
    if (filtro === "fixados") filtrados = workspace.listarLembretesFixados();
    const encontrados = new Set(workspace.buscarPorTexto(campoDeBusca.value));
    const disponiveis = new Set(filtrados.filter(item => encontrados.has(item)));
    let ordenados;
    switch (seletorDeOrdem.value as Ordem) {
        case "cadastro": ordenados = workspace.ordenarPorDataCadastro(); break;
        case "origem": ordenados = workspace.ordenarPorOrigem(); break;
        default: ordenados = workspace.ordenarPorPrazo();
    }
    const comOrdem = new Set(ordenados);
    const itens = [...comOrdem, ...[...disponiveis].filter(item => !comOrdem.has(item))]
        .filter(item => disponiveis.has(item));
    mostrarLista("ws-lista-itens", itens.map(item => criarCartao(workspace, item)), "Nenhum item encontrado.");
}

function renderizar(): void {
    texto("perfil-nome", estudante.getNome());
    elemento("view-dashboard").classList.toggle("hidden", !!disciplina);
    elemento("view-workspace").classList.toggle("hidden", !disciplina);
    elemento("nav-dashboard").classList.toggle("active", !disciplina);

    const pendentesPorDisciplina = new Map(
        estudante.contarPendentesPorDisciplina().map(r => [r.codigo, r.pendentes])
    );

    const itensDoMenu = estudante.listarWorkspaces().map(workspace => {
        const itemDoMenu = document.createElement("li");
        const aviso = workspace.listarAtrasados().length ? " · Em atraso" : "";
        const qtdPendentes = pendentesPorDisciplina.get(workspace.codigo) ?? 0;
        const botao = botaoDisciplina(workspace.codigo, `${workspace.nome} · ${qtdPendentes}${aviso}`);
        botao.classList.toggle("font-bold", workspace === disciplina);
        itemDoMenu.append(botao);
        return itemDoMenu;
    });

    elemento("lista-workspaces-sidebar").replaceChildren(...itensDoMenu);
    if (disciplina) listarDisciplina(disciplina);
    else painel();
    for (const botao of botoesDeFiltro) {
        const ativo = botao.dataset.filtro === filtro;
        botao.classList.toggle("active", ativo);
        botao.setAttribute("aria-pressed", String(ativo));
    }
}

function cadastrar(formulario: HTMLFormElement): void {
    const dados = new FormData(formulario);
    const ler = (campo: string) => String(dados.get(campo) ?? "").trim();
    const linhas = (campo: string, separador: string) => ler(campo).split(separador).map(parte => parte.trim()).filter(Boolean);
    const titulo = ler("titulo");
    const descricao = ler("descricao");
    const data = (campo: string) => {
        const convertida = new Date(ler(campo) + "T23:59:59");
        if (Number.isNaN(convertida.getTime())) {
            throw new Error("Informe uma data válida.");
        }
        return convertida;
    };
    if (formulario.id === "form-disciplina") {
        const workspace = new Workspace(ler("codigo"), ler("nome"), ler("professor"), ler("salaOuLink") || undefined, ler("horario") || undefined);
        estudante.adicionarWorkspace(workspace);
        abrir(workspace);
    } else if (disciplina) {
        const codigo = disciplina.codigo;
        switch (formulario.id) {
            case "form-atividade": {
                const passos = linhas("checklist", "\n").map(descricao => ({ descricao, feita: false }));
                const origem = ler("origem") === "AUTOESTUDO" ? "AUTOESTUDO" : "PROFESSOR";
                disciplina.adicionarItem(new AtividadePratica(titulo, descricao, codigo, data("dataLimite"), origem, passos, ler("linkEntrega")));
                break;
            }
            case "form-grupo": {
                const grupo = new TrabalhoEmGrupo(titulo, descricao, codigo, data("dataLimite"), ler("papelDoAluno"), linhas("colegas", ","));
                for (const linha of linhas("etapas", "\n")) {
                    const pos = linha.indexOf(" - ");
                    const etapa = (pos >= 0 ? linha.slice(0, pos) : linha).trim();
                    const responsavel = (pos >= 0 ? linha.slice(pos + 3) : "Equipe").trim();
                    if (!etapa) {
                        throw new Error("O título da etapa não pode ficar vazio.");
                    }
                    grupo.adicionarEtapa(etapa, responsavel || "Equipe");
                }
                disciplina.adicionarItem(grupo);
                break;
            }
            case "form-lembrete": {
                const aviso = ler("dataAviso") ? data("dataAviso") : undefined;
                disciplina.adicionarItem(new Lembrete(titulo, descricao, codigo, ler("etiqueta") || "Aviso", aviso, dados.has("fixado")));
                break;
            }
        }
    }
    formulario.reset();
    formulario.closest("dialog")?.close();
}

function mostrarMenu(aberto: boolean): void {
    elemento("sidebar").classList.toggle("-translate-x-full", !aberto);
    elemento("sidebar-overlay").classList.toggle("hidden", !aberto);
    elemento("btn-toggle-sidebar").setAttribute("aria-expanded", String(aberto));
}

function buscaGlobal(): void {
    const termo = elemento<HTMLInputElement>("input-busca-global").value.trim();
    const itens = termo ? estudante.listarWorkspaces().flatMap(workspace => workspace.buscarPorTexto(termo)) : [];
    mostrarLista(
        "resultados-busca-global",
        itens.map(resumo),
        termo ? "Nenhum item encontrado." : "Digite um termo para buscar em todas as disciplinas."
    );
}
for (const idFormulario of ["form-disciplina", "form-atividade", "form-grupo", "form-lembrete"]) {
    const formulario = elemento<HTMLFormElement>(idFormulario);
    formulario.addEventListener("submit", evento => {
        evento.preventDefault();
        alterar(() => cadastrar(formulario));
    });
}

for (const botao of Array.from(document.getElementsByTagName("button"))) {
    const idParaAbrir = botao.dataset.abrir;
    const idParaFechar = botao.dataset.closeModal;
    if (idParaAbrir) {
        botao.onclick = () => {
            if (idParaAbrir === "modal-busca") buscaGlobal();
            elemento<HTMLDialogElement>(idParaAbrir).showModal();
        };
    }
    if (idParaFechar) {
        botao.onclick = () => elemento<HTMLDialogElement>(idParaFechar).close();
    }
}

for (const botao of botoesDeFiltro) {
    botao.onclick = () => {
        filtro = (botao.dataset.filtro as Filtro) ?? "todos";
        renderizar();
    };
}

elemento("input-busca-global").oninput = buscaGlobal;
campoDeBusca.oninput = renderizar;
seletorDeOrdem.onchange = renderizar;
elemento("logo").onclick = elemento("nav-dashboard").onclick = evento => {
    evento.preventDefault();
    abrir();
};
elemento("btn-excluir-disciplina").onclick = () => {
    if (disciplina && confirm("Excluir esta disciplina e todos os seus itens?")) {
        const codigo = disciplina.codigo;
        alterar(() => {
            estudante.removerWorkspace(codigo);
            abrir();
        });
    }
};
elemento("btn-resetar-dados").onclick = () => {
    if (confirm("Restaurar os dados iniciais?")) {
        try {
            const inicial = criarCenarioInicial();
            salvarEstudante(inicial);
            estudante = inicial;
            texto("erro-storage", "");
            abrir();
        } catch {
            texto("erro-storage", "Não foi possível restaurar os dados iniciais.");
        }
    }
};
elemento("btn-toggle-sidebar").onclick = () => mostrarMenu(elemento("sidebar").classList.contains("-translate-x-full"));
elemento("sidebar-overlay").onclick = () => mostrarMenu(false);
window.matchMedia("(min-width: 1024px)").onchange = () => mostrarMenu(false);
document.addEventListener("keydown", evento => {
    if (evento.key === "Escape") mostrarMenu(false);
    if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        elemento("btn-busca-global").click();
    }
});
try {
    document.documentElement.classList.toggle("dark", localStorage.getItem("theme") === "dark");
} catch {}
elemento("btn-theme-toggle").onclick = () => {
    const escuro = document.documentElement.classList.toggle("dark");
    try {
        localStorage.setItem("theme", escuro ? "dark" : "light");
    } catch {
        texto("erro-storage", "O navegador não pôde salvar o tema.");
    }
};
renderizar();

