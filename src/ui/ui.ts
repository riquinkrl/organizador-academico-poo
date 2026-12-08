import type { Filtro, Ordem } from "../contratos/tipos";
import type { AcoesItemAcademico } from "../contratos/acoes-item";
import { Estudante } from "../dominio/estudante";
import { AtividadePratica } from "../dominio/atividade-academico";
import { TrabalhoEmGrupo } from "../dominio/trabalho-em-grupo";
import { Lembrete } from "../dominio/lembrete";
import { Workspace } from "../dominio/workspace";
import {carregarEstudante, copiarEstudante,criarCenarioInicial,salvarEstudante} from "./estado-local";

function pegarElemento<T extends HTMLElement = HTMLElement>(id: string): T {
    const el = document.getElementById(id);
    if (!el) {
        throw new Error("Elemento não encontrado no HTML: " + id);
    }
    return el as T;
}
function mostrarMensagem(mensagem: string): void{
    escreverTexto("titulo-modal-mensagem", "Atenção!");
    escreverTexto("texto-modal-mensagem", mensagem);

    pegarElemento<HTMLDialogElement>("modal-mensagem").showModal();
}

function escreverTexto(id: string, valor: string | number): void {
    pegarElemento(id).textContent = String(valor);
}

// Um erro de leitura não autoriza substituir os dados existentes.
let gravacaoBloqueada = false;

function carregarDadosIniciais(): Estudante {
    try {
        return carregarEstudante();
    } catch {
        gravacaoBloqueada = true;
        escreverTexto(
            "erro-storage",
            "Não foi possível carregar os dados salvos. Exibindo o cenário inicial somente para consulta. A gravação está bloqueada; use 'Restaurar cenário inicial' se quiser substituir os dados anteriores."
        );
        return criarCenarioInicial();
    }
}

let estudante = carregarDadosIniciais();
let disciplinaAtual: Workspace | undefined = undefined;
let filtroAtual: Filtro = "todos";
let itemEmEdicaoId: string | undefined = undefined;

const campoBuscaDisciplina = pegarElemento<HTMLInputElement>("input-busca-ws");
const seletorOrdenacao = pegarElemento<HTMLSelectElement>("select-ordenacao-ws");
const botoesFiltro = Array.from(pegarElemento("filtros").getElementsByTagName("button"));

function executarESalvar(acao: () => void): boolean {
    if (gravacaoBloqueada) {
        mostrarMensagem("A gravação está bloqueada para preservar os dados anteriores. Use 'Restaurar cenário inicial' para substituí-los explicitamente.");
        atualizarTela();
        return false;
    }

    let copiaAnterior: Estudante;
    try {
        copiaAnterior = copiarEstudante(estudante);
    } catch {
        mostrarMensagem("Não foi possível preparar a alteração. Os dados foram mantidos.");
        atualizarTela();
        return false;
    }
    const codigoAnterior = disciplinaAtual?.codigo;
    const filtroAnterior = filtroAtual;
    const buscaAnterior = campoBuscaDisciplina.value;

    try {
        acao();
        try {
            salvarEstudante(estudante);
        } catch {
            throw new Error("Não foi possível salvar no navegador. A alteração foi desfeita; os campos preenchidos foram mantidos.");
        }
    } catch (erro) {
        // Restaura a cópia em memória, sem depender de outra leitura do navegador.
        estudante = copiaAnterior;
        disciplinaAtual = codigoAnterior === undefined
            ? undefined
            : estudante.buscarWorkspace(codigoAnterior);
        filtroAtual = filtroAnterior;
        campoBuscaDisciplina.value = buscaAnterior;
        if (erro instanceof Error) {
            mostrarMensagem(erro.message);
        } else {
            mostrarMensagem("Ocorreu um erro ao realizar a operação.");
        }
        atualizarTela();
        return false;
    }
    escreverTexto("erro-storage", "");
    atualizarTela();
    return true;
}

function abrirDisciplina(workspace?: Workspace): void {
    disciplinaAtual = workspace;
    filtroAtual = "todos";
    campoBuscaDisciplina.value = "";
    alternarMenuLateral(false);
    pegarElemento<HTMLDialogElement>("modal-busca").close();
    atualizarTela();
}

function criarBotaoDisciplina(codigo: string, textoBotao: string): HTMLButtonElement {
    const botao = document.createElement("button");
    botao.type = "button";
    botao.className = "w-full text-left rounded-xl border border-primario/20 p-3 hover:bg-claro dark:hover:bg-slate-800";
    botao.textContent = textoBotao;
    botao.onclick = function () {
        const ws = estudante.buscarWorkspace(codigo);
        abrirDisciplina(ws);
    };
    return botao;
}

function preencherLista(idContainer: string, elementos: HTMLElement[], mensagemVazia: string): void {
    const container = pegarElemento(idContainer);
    if (elementos.length === 0) {
        container.replaceChildren(mensagemVazia);
    } else {
        container.replaceChildren(...elementos);
    }
}

function criarResumoItem(item: AcoesItemAcademico): HTMLButtonElement {
    const ws = estudante.buscarWorkspace(item.getWorkspaceId());
    const prazo = item.obterPrazo();
    let detalhe = item.getDescricao();
    if (prazo !== undefined) {
        detalhe = prazo.toLocaleDateString("pt-BR");
    }

    let legenda = "";
    if (ws !== undefined) {
        legenda = ws.nome + " · ";
    }
    legenda = legenda + item.getTitulo();
    if (detalhe !== "") {
        legenda = legenda + " · " + detalhe;
    }

    return criarBotaoDisciplina(item.getWorkspaceId(), legenda);
}

function mostrarDashboard(): void {
    const proximosPrazos = estudante.listarProximosPrazosDaSemana();
    const emAtraso = estudante.listarEmAtraso();
    const lembretesFixados = estudante.listarLembretesFixados();

    escreverTexto("metrica-semana", proximosPrazos.length);
    escreverTexto("metrica-atraso", emAtraso.length);
    escreverTexto("metrica-fixados", lembretesFixados.length);
    escreverTexto("metrica-concluidas", estudante.contarConcluidosNaSemana() + " / " + estudante.contarConcluidosNoMes());

    const botoesSemana: HTMLButtonElement[] = [];
    for (const item of proximosPrazos) {
        botoesSemana.push(criarResumoItem(item));
    }
    preencherLista("dashboard-lista-semana", botoesSemana, "Nenhum prazo nos próximos 7 dias.");

    const botoesAtraso: HTMLButtonElement[] = [];
    for (const item of emAtraso) {
        botoesAtraso.push(criarResumoItem(item));
    }
    preencherLista("dashboard-lista-atraso", botoesAtraso, "Nenhuma tarefa em atraso.");

    const botoesFixados: HTMLButtonElement[] = [];
    for (const item of lembretesFixados) {
        botoesFixados.push(criarResumoItem(item));
    }
    preencherLista("dashboard-mural-fixados", botoesFixados, "Nenhum lembrete fixado.");

    const botoesPendentes: HTMLButtonElement[] = [];
    for (const resumo of estudante.contarPendentesPorDisciplina()) {
        const textoResumo = resumo.nome + " · " + resumo.pendentes + " pendente(s)";
        botoesPendentes.push(criarBotaoDisciplina(resumo.codigo, textoResumo));
    }
    preencherLista("dashboard-pendentes-disciplina", botoesPendentes, "Nenhuma disciplina cadastrada.");
}

function criarLinhaPasso(
    containerPassos: HTMLElement,
    tipo: string,
    indice: number,
    legenda: string,
    marcado: boolean,
    aoMarcar: (valor: boolean) => void,
    desabilitado: boolean = false
): void {
    const label = document.createElement("label");
    label.className = "block text-sm";

    const checkbox = document.createElement("input");
    checkbox.type = "checkbox";
    checkbox.dataset.idx = String(indice);
    checkbox.dataset.tipo = tipo;
    checkbox.checked = marcado;
    if (tipo === "etapa" && marcado || desabilitado) {
        checkbox.disabled = true;
    }

    checkbox.onchange = function () {
        executarESalvar(function () {
            aoMarcar(checkbox.checked);
        });
    };

    label.append(checkbox, " " + legenda);
    containerPassos.append(label);
}

function criarCartaoItem(workspace: Workspace, item: AcoesItemAcademico): HTMLElement {
    const template = pegarElemento<HTMLTemplateElement>("modelo-item");
    const cartao = template.content.firstElementChild!.cloneNode(true) as HTMLElement;

    const campoCategoria = cartao.querySelector<HTMLElement>('[data-campo="categoria"]')!;
    const campoTitulo = cartao.querySelector<HTMLElement>('[data-campo="titulo"]')!;
    const campoDescricao = cartao.querySelector<HTMLElement>('[data-campo="descricao"]')!;
    const campoResumo = cartao.querySelector<HTMLElement>('[data-campo="resumo"]')!;
    const campoEquipe = cartao.querySelector<HTMLElement>('[data-campo="equipe"]')!;
    const containerPassos = cartao.querySelector<HTMLElement>('[data-campo="passos"]')!;

    const botaoConcluir = cartao.querySelector<HTMLButtonElement>('[data-btn="concluir"]')!;
    const botaoFixar = cartao.querySelector<HTMLButtonElement>('[data-btn="fixar"]')!;
    const botaoExcluir = cartao.querySelector<HTMLButtonElement>('[data-btn="excluir"]')!;
    const botaoEditar = cartao.querySelector<HTMLButtonElement>('[data-btn="editar"]')!;
    let cabecalho = item.obterCategoria();
    if (item.estaConcluido()) {
        cabecalho = cabecalho + " · Concluída";
    } else if (item.verificarSeAtrasada()) {
        cabecalho = cabecalho + " · Atrasada";
    }

    campoCategoria.textContent = cabecalho;
    campoTitulo.textContent = item.getTitulo();
    campoDescricao.textContent = item.getDescricao();
    campoResumo.textContent = item.obterExibicaoFormatada();

    if (item instanceof AtividadePratica) {
        const checklist = item.listarChecklist();
        for (let i = 0; i < checklist.length; i++) {
            const passo = checklist[i];
            criarLinhaPasso(containerPassos, "checklist", i, passo.descricao, passo.feita, function (valor) {
                item.definirPasso(i, valor);
            },
            item.estaConcluido());
        }

        const linkEntrega = item.obterLinkEntrega();
        if (linkEntrega) {
            const ancora = cartao.querySelector("a")!;
            ancora.href = linkEntrega;
            ancora.hidden = false;
        }
    }

    if (item instanceof TrabalhoEmGrupo) {
        const colegas = item.getColegasDeEquipe().join(", ");
        campoEquipe.textContent = "Papel: " + item.getPapelDoAluno() + " · Equipe: " + colegas;

        const etapas = item.getEtapas();
        for (let i = 0; i < etapas.length; i++) {
            const etapa = etapas[i];
            const legenda = etapa.titulo + " (" + etapa.responsavel + ")";
            criarLinhaPasso(containerPassos, "etapa", i, legenda, etapa.entregue, function () {
                item.marcarEtapaComoEntregue(i);
            });
        }
    }

    if (item instanceof Lembrete) {
        botaoFixar.hidden = false;
        if (item.estaFixado()) {
            botaoFixar.textContent = "Desafixar";
        } else {
            botaoFixar.textContent = "Fixar";
        }
        botaoFixar.onclick = function () {
            executarESalvar(function () {
                item.alternarFixacao();
            });
        };
    }

    if (item.exigeEntrega()) {
        botaoConcluir.hidden = false;
        
        botaoConcluir.textContent = item.estaConcluido()
           ? "Reabrir atividade"
           : "Marcar como concluída";

        botaoConcluir.onclick = function () {
            executarESalvar(function () {
                if(item.estaConcluido()){
                    item.desmarcarComoConcluida();
                } else {
                    item.marcarComoConcluida();
                }
            });
        };
    } else {
        botaoConcluir.remove();
    }

    if(item instanceof AtividadePratica && !item.estaConcluido()){
        botaoEditar.hidden = false;

        botaoEditar.onclick = function(){
            abrirEdicao(item);
        };
    }else{
        botaoEditar.remove();
    }
    botaoExcluir.onclick = function () {
        executarESalvar(function () {
            workspace.removerItem(item.getId());
        });
    };

    return cartao;
}

function mostrarDisciplina(workspace: Workspace): void {
    escreverTexto("ws-titulo", workspace.nome);
    escreverTexto("ws-codigo", workspace.codigo);
    escreverTexto("ws-professor", workspace.professor);
    escreverTexto("ws-sala", workspace.salaOuLink ?? "–");
    escreverTexto("ws-horario", workspace.horario ?? "–");
    escreverTexto("ws-total-atividades", workspace.totalDeAtividades());

    const porcentagem = Math.round(workspace.taxaDeConclusao());
    escreverTexto("ws-progresso-texto", porcentagem + "%");
    const barraProgresso = pegarElemento("ws-progresso-barra");
    barraProgresso.style.width = porcentagem + "%";
    if (barraProgresso.parentElement) {
        barraProgresso.parentElement.setAttribute("aria-valuenow", String(porcentagem));
    }

    let filtrados = workspace.listarItens();
    if (filtroAtual === "pendentes") {
        filtrados = workspace.listarPendentes();
    } else if (filtroAtual === "concluidas") {
        filtrados = workspace.listarConcluidos();
    } else if (filtroAtual === "fixados") {
        filtrados = workspace.listarLembretesFixados();
    }

    const encontradosNaBusca = workspace.buscarPorTexto(campoBuscaDisciplina.value);

    let ordenados: AcoesItemAcademico[];
    const ordemEscolhida = seletorOrdenacao.value as Ordem;
    if (ordemEscolhida === "cadastro") {
        ordenados = workspace.ordenarPorDataCadastro();
    } else if (ordemEscolhida === "origem") {
        ordenados = workspace.ordenarPorOrigem();
    } else {
        ordenados = workspace.ordenarPorPrazo();
    }

    const cartoes: HTMLElement[] = [];
    for (const item of ordenados) {
        if (filtrados.includes(item) && encontradosNaBusca.includes(item)) {
            cartoes.push(criarCartaoItem(workspace, item));
        }
    }

    preencherLista("ws-lista-itens", cartoes, "Nenhum item encontrado.");
}

function atualizarTela(): void {
    escreverTexto("perfil-nome", estudante.getNome());

    const estaNoDashboard = disciplinaAtual === undefined;
    pegarElemento("view-dashboard").classList.toggle("hidden", !estaNoDashboard);
    pegarElemento("view-workspace").classList.toggle("hidden", estaNoDashboard);
    pegarElemento("nav-dashboard").classList.toggle("active", estaNoDashboard);

    const resumosPendentes = estudante.contarPendentesPorDisciplina();
    const itensMenu: HTMLLIElement[] = [];

    for (const ws of estudante.listarWorkspaces()) {
        const li = document.createElement("li");

        let qtdPendentes = 0;
        for (const resumo of resumosPendentes) {
            if (resumo.codigo === ws.codigo) {
                qtdPendentes = resumo.pendentes;
                break;
            }
        }

        let textoMenu = ws.nome + " · " + qtdPendentes;
        if (ws.listarAtrasados().length > 0) {
            textoMenu = textoMenu + " · Em atraso";
        }

        const botao = criarBotaoDisciplina(ws.codigo, textoMenu);
        if (ws === disciplinaAtual) {
            botao.classList.add("font-bold");
        }
        li.append(botao);
        itensMenu.push(li);
    }

    pegarElemento("lista-workspaces-sidebar").replaceChildren(...itensMenu);

    if (disciplinaAtual !== undefined) {
        mostrarDisciplina(disciplinaAtual);
    } else {
        mostrarDashboard();
    }

    for (const botao of botoesFiltro) {
        const ativo = botao.dataset.filtro === filtroAtual;
        botao.classList.toggle("active", ativo);
        botao.setAttribute("aria-pressed", String(ativo));
    }
}

function lerCampo(dados: FormData, nomeCampo: string): string {
    const valor = dados.get(nomeCampo);
    if (valor === null) {
        return "";
    }
    return String(valor).trim();
}

function separarLinhas(texto: string, separador: string): string[] {
    const partes = texto.split(separador);
    const resultado: string[] = [];
    for (const parte of partes) {
        const limpa = parte.trim();
        if (limpa !== "") {
            resultado.push(limpa);
        }
    }
    return resultado;
}

function converterDataFormulario(textoData: string): Date {
    const data = new Date(textoData + "T23:59:59");
    if (Number.isNaN(data.getTime())) {
        throw new Error("Informe uma data válida.");
    }
    return data;
}
function definirValorCampo(
    formulario: HTMLFormElement,
    nome: string,
    valor: string
): void {
    const campo = formulario.elements.namedItem(nome);

    if (
        campo instanceof HTMLInputElement ||
        campo instanceof HTMLTextAreaElement ||
        campo instanceof HTMLSelectElement
    ) {
        campo.value = valor;
    }
}

function formatarDataFormulario(data: Date): string {
    const ano = data.getFullYear();
    const mes = String(data.getMonth() + 1).padStart(2, "0");
    const dia = String(data.getDate()).padStart(2, "0");

    return `${ano}-${mes}-${dia}`;
}

function abrirEdicao(item: AcoesItemAcademico): void {
    if (item.estaConcluido()) {
        return;
    }

    itemEmEdicaoId = item.getId();

    if (item instanceof TrabalhoEmGrupo) {
        const formulario = pegarElemento<HTMLFormElement>("form-grupo");

        definirValorCampo(formulario, "titulo", item.getTitulo());
        definirValorCampo(formulario, "descricao", item.getDescricao());
        definirValorCampo(
            formulario,
            "dataLimite",
            formatarDataFormulario(item.obterPrazo()!)
        );
        definirValorCampo(formulario, "papelDoAluno", item.getPapelDoAluno());
        definirValorCampo(
            formulario,
            "colegas",
            item.getColegasDeEquipe().join(", ")
        );

        const textoEtapas = item.getEtapas()
            .map((etapa) => `${etapa.titulo} - ${etapa.responsavel}`)
            .join("\n");

        definirValorCampo(formulario, "etapas", textoEtapas);

        pegarElemento<HTMLElement>("titulo-modal-grupo").textContent =
            "Editar trabalho em grupo";

        pegarElemento<HTMLDialogElement>("modal-grupo").showModal();

    } else if (item instanceof AtividadePratica) {
        const formulario = pegarElemento<HTMLFormElement>("form-atividade");

        definirValorCampo(formulario, "titulo", item.getTitulo());
        definirValorCampo(formulario, "descricao", item.getDescricao());
        definirValorCampo(
            formulario,
            "dataLimite",
            formatarDataFormulario(item.obterPrazo()!)
        );
        definirValorCampo(
            formulario,
            "origem",
            item.obterOrigem() ?? "PROFESSOR"
        );

        const textoChecklist = item.listarChecklist()
            .map((passo) => passo.descricao)
            .join("\n");

        definirValorCampo(formulario, "checklist", textoChecklist);
        definirValorCampo(
            formulario,
            "linkEntrega",
            item.obterLinkEntrega() ?? ""
        );

        pegarElemento<HTMLElement>("titulo-modal-atividade").textContent =
            "Editar atividade prática";

        pegarElemento<HTMLDialogElement>("modal-atividade").showModal();
    }
}

function processarCadastro(formulario: HTMLFormElement): void {
    const dados = new FormData(formulario);
    const titulo = lerCampo(dados, "titulo");
    const descricao = lerCampo(dados, "descricao");

    if (formulario.id === "form-disciplina") {
        const codigo = lerCampo(dados, "codigo");
        const nome = lerCampo(dados, "nome");
        const professor = lerCampo(dados, "professor");
        const sala = lerCampo(dados, "salaOuLink") || undefined;
        const horario = lerCampo(dados, "horario") || undefined;

        const novoWorkspace = new Workspace(codigo, nome, professor, sala, horario);
        estudante.adicionarWorkspace(novoWorkspace);
        disciplinaAtual = novoWorkspace;
        filtroAtual = "todos";
        campoBuscaDisciplina.value = "";
    } else if (disciplinaAtual !== undefined) {
        const codigoWs = disciplinaAtual.codigo;

        if (formulario.id === "form-atividade") {
            const prazo = converterDataFormulario(lerCampo(dados, "dataLimite"));
            const origem = lerCampo(dados, "origem") === "AUTOESTUDO" ? "AUTOESTUDO" : "PROFESSOR";
            const linkEntrega = lerCampo(dados, "linkEntrega");
            const linhasChecklist = separarLinhas(lerCampo(dados, "checklist"), "\n");
            const passos = [];
            for (const textoPasso of linhasChecklist) {
                passos.push({ descricao: textoPasso, feita: false });
            }

            if(itemEmEdicaoId !== undefined){
                const original = disciplinaAtual.buscarItem(itemEmEdicaoId);
                if(
                    !(original instanceof AtividadePratica) ||
                    original instanceof TrabalhoEmGrupo
                ){ throw new Error("A atividade que você está tentando editar não foi encontrada");
                }

                const atividadeAtualizada = original.criarVersaoEditada(titulo, descricao, prazo, origem, passos, linkEntrega);
                disciplinaAtual.substituirItem(itemEmEdicaoId, atividadeAtualizada);
            } else{
                const atividade = new AtividadePratica(titulo, descricao, codigoWs, prazo, origem, passos, linkEntrega);
                disciplinaAtual.adicionarItem(atividade);
            }
        } else if (formulario.id === "form-grupo") {
            const prazo = converterDataFormulario(lerCampo(dados, "dataLimite"));
            const papel = lerCampo(dados, "papelDoAluno");
            const colegas = separarLinhas(lerCampo(dados, "colegas"), ",");
            const linhasEtapas = separarLinhas(lerCampo(dados, "etapas"), "\n");
            const etapas = [];
            for (const linha of linhasEtapas) {
                const posicaoTraco = linha.indexOf(" - ");
                let nomeEtapa = linha;
                let responsavel = "Equipe";

                if (posicaoTraco >= 0) {
                    nomeEtapa = linha.slice(0, posicaoTraco).trim();
                    responsavel = linha.slice(posicaoTraco + 3).trim() || "Equipe";
                }

                if (nomeEtapa === "") {
                    throw new Error("O título da etapa não pode ficar vazio.");
                }
                etapas.push({titulo: nomeEtapa, responsavel, entregue: false});
            }
            if(itemEmEdicaoId !== undefined){
                const original = disciplinaAtual.buscarItem(itemEmEdicaoId);
                if(!(original instanceof TrabalhoEmGrupo)){
                    throw new Error("O trabalho em grupo que você está tentando editar não foi encontrado.")
                }
                const grupoAtualizado = original.criarVersaoEditadaGrupo(titulo, descricao, prazo, papel, colegas, etapas, original.obterOrigem() ?? "PROFESSOR", original.listarChecklist(), original.obterLinkEntrega());
                disciplinaAtual.substituirItem(itemEmEdicaoId, grupoAtualizado);
            } else {const grupo = new TrabalhoEmGrupo(titulo, descricao, codigoWs, prazo, papel, colegas);
                for(const etapa of etapas){grupo.adicionarEtapa(etapa.titulo, etapa.responsavel);}
                disciplinaAtual.adicionarItem(grupo);
            }
         } else if (formulario.id === "form-lembrete") {
            const textoAviso = lerCampo(dados, "dataAviso");
            const dataAviso = textoAviso !== "" ? converterDataFormulario(textoAviso) : undefined;
            const etiqueta = lerCampo(dados, "etiqueta") || "Aviso";
            const fixado = dados.has("fixado");
            const lembrete = new Lembrete(titulo, descricao, codigoWs, etiqueta, dataAviso, fixado);
            disciplinaAtual.adicionarItem(lembrete);
        }
    }

}

function alternarMenuLateral(aberto: boolean): void {
    pegarElemento("sidebar").classList.toggle("-translate-x-full", !aberto);
    pegarElemento("sidebar-overlay").classList.toggle("hidden", !aberto);
    pegarElemento("btn-toggle-sidebar").setAttribute("aria-expanded", String(aberto));
}

function executarBuscaGlobal(): void {
    const termo = pegarElemento<HTMLInputElement>("input-busca-global").value.trim();
    const botoesResultado: HTMLButtonElement[] = [];

    if (termo !== "") {
        for (const ws of estudante.listarWorkspaces()) {
            const encontrados = ws.buscarPorTexto(termo);
            for (const item of encontrados) {
                botoesResultado.push(criarResumoItem(item));
            }
        }
    }

    const mensagemVazia = termo !== "" ? "Nenhum item encontrado." : "Digite um termo para buscar em todas as disciplinas.";
    preencherLista("resultados-busca-global", botoesResultado, mensagemVazia);
}

// --- Configuração dos eventos da página ---

const idsFormularios = ["form-disciplina", "form-atividade", "form-grupo", "form-lembrete"];
for (const idForm of idsFormularios) {
    const form = pegarElemento<HTMLFormElement>(idForm);
    form.addEventListener("submit", function (evento) {
        evento.preventDefault();
        const sucesso = executarESalvar(function () {
            processarCadastro(form);
        });
        if (sucesso) {
            form.reset();
            form.closest("dialog")?.close();
            if (form.id === "form-atividade") {
                pegarElemento<HTMLElement>("titulo-modal-atividade").textContent = "Nova atividade prática";
            }
            if(form.id === "form-grupo"){
                pegarElemento<HTMLElement>("titulo-modal-grupo").textContent = "Novo trabalho em grupo";
            }
            if(itemEmEdicaoId !== undefined){
                itemEmEdicaoId = undefined;
            }
            if(form.id === "form-disciplina"){
                alternarMenuLateral(false);
            }
        }
    });
}

for (const botao of Array.from(document.getElementsByTagName("button"))) {
    const modalParaAbrir = botao.dataset.abrir;
    const modalParaFechar = botao.dataset.closeModal;

    if (modalParaAbrir) {
        botao.onclick = function () {
            if (modalParaAbrir === "modal-grupo") {
                itemEmEdicaoId = undefined;
                pegarElemento<HTMLFormElement>("form-grupo").reset();
                pegarElemento<HTMLElement>("titulo-modal-grupo").textContent = "Novo trabalho em grupo";}
            
            if (modalParaAbrir === "modal-atividade") {
                itemEmEdicaoId = undefined;
                pegarElemento<HTMLFormElement>("form-atividade").reset();
                pegarElemento<HTMLElement>("titulo-modal-atividade").textContent = "Nova atividade prática";}
            
            if (modalParaAbrir === "modal-busca") {
                executarBuscaGlobal();
            }
            pegarElemento<HTMLDialogElement>(modalParaAbrir).showModal();
        };
    }

    if (modalParaFechar) {
        botao.onclick = function () {
            pegarElemento<HTMLDialogElement>(modalParaFechar).close();
        };
    }
}

for (const botao of botoesFiltro) {
    botao.onclick = function () {
        filtroAtual = (botao.dataset.filtro as Filtro) ?? "todos";
        atualizarTela();
    };
}

pegarElemento("input-busca-global").oninput = executarBuscaGlobal;
campoBuscaDisciplina.oninput = atualizarTela;
seletorOrdenacao.onchange = atualizarTela;

function voltarAoDashboard(evento: Event): void {
    evento.preventDefault();
    abrirDisciplina(undefined);
}
pegarElemento("logo").onclick = voltarAoDashboard;
pegarElemento("nav-dashboard").onclick = voltarAoDashboard;
pegarElemento("btn-voltar-dashboard").onclick = voltarAoDashboard;

pegarElemento("btn-excluir-disciplina").onclick = function () {
    if (disciplinaAtual !== undefined){
        pegarElemento<HTMLDialogElement>("modal-confirmar-exclusao").showModal();}};
pegarElemento("btn-confirmar-exclusao").onclick = function () {
    if (disciplinaAtual === undefined) {
        pegarElemento<HTMLDialogElement>("modal-confirmar-exclusao").close();
        return;
    }
        const codigoParaExcluir = disciplinaAtual.codigo;
        const sucesso = executarESalvar(function () {
        estudante.removerWorkspace(codigoParaExcluir);
        disciplinaAtual = undefined;
    });

    pegarElemento<HTMLDialogElement>("modal-confirmar-exclusao").close();
};

pegarElemento("btn-resetar-dados").onclick = function () {
    if (confirm("Restaurar os dados iniciais?")) {
        try {
            const inicial = criarCenarioInicial();
            salvarEstudante(inicial);
            estudante = inicial;
            gravacaoBloqueada = false;
            escreverTexto("erro-storage", "");
            abrirDisciplina(undefined);
        } catch {
            escreverTexto("erro-storage", "Não foi possível restaurar os dados iniciais.");
        }
    }
};

pegarElemento("btn-toggle-sidebar").onclick = function () {
    const estaFechado = pegarElemento("sidebar").classList.contains("-translate-x-full");
    alternarMenuLateral(estaFechado);
};
pegarElemento("sidebar-overlay").onclick = function () {
    alternarMenuLateral(false);
};
window.matchMedia("(min-width: 1024px)").onchange = function () {
    alternarMenuLateral(false);
};

document.addEventListener("keydown", function (evento) {
    if (evento.key === "Escape") {
        alternarMenuLateral(false);
    }
    if ((evento.ctrlKey || evento.metaKey) && evento.key.toLowerCase() === "k") {
        evento.preventDefault();
        pegarElemento("btn-busca-global").click();
    }
});

try {
    const temaSalvo = localStorage.getItem("theme");
    document.documentElement.classList.toggle("dark", temaSalvo === "dark");
} catch {
    // Ignora se o navegador bloquear leitura do tema
}

pegarElemento("btn-theme-toggle").onclick = function () {
    const modoEscuro = document.documentElement.classList.toggle("dark");
    try {
        localStorage.setItem("theme", modoEscuro ? "dark" : "light");
    } catch {
        escreverTexto("erro-storage", "O navegador não pôde salvar o tema.");
    }
};

atualizarTela();
