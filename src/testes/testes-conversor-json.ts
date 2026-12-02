
import { converterJSONParaEstudante, converterEstudanteParaJSON } from "../persistencia/conversor-json";
import { TrabalhoEmGrupo } from "../dominio/trabalho-em-grupo";
import type { DadosEstudante } from "../persistencia/tipos-json";

// Função de leitura do arquivo JSON
declare function require(nome: string): {
    readFileSync(caminho: string, codificacao: string): string;
};

const { readFileSync } = require("node:fs");

// 1. Ler o JSON inicial
const conteudo = readFileSync("dados-iniciais.json", "utf8");
const dados = JSON.parse(conteudo) as DadosEstudante;
const estudante = converterJSONParaEstudante(dados);

// 2. Testar o carregamento
const workspaces = estudante.listarWorkspaces();

if (workspaces.length !== 4) {
    throw new Error("Quantidade incorreta de disciplinas.");
}
console.log("OK: Carregar 4 disciplinas");

let totalItens = 0;

for (const workspace of workspaces) {
    totalItens += workspace.listarItens().length;
}

if (totalItens !== 12) {
    throw new Error("Quantidade incorreta de itens acadêmicos.");
}
console.log("OK: Carregar 12 itens acadêmicos");

if (estudante.listarLembretesFixados().length !== 2) {
    throw new Error("Quantidade incorreta de lembretes fixados.");
}
console.log("OK: Carregar 2 lembretes fixados");

// 3. Converter os objetos novamente para JSON
const dadosConvertidos = converterEstudanteParaJSON(estudante);
const textoJSON = JSON.stringify(dadosConvertidos);
const dadosRecuperados = JSON.parse(textoJSON) as DadosEstudante;
const estudanteRecuperado = converterJSONParaEstudante(dadosRecuperados);

// 4. Testar a conversão de ida e volta
if (estudanteRecuperado.getNome() !== estudante.getNome()) {
    throw new Error("O nome do estudante não foi preservado.");
}
console.log("OK: Preservar nome do estudante");

if (estudanteRecuperado.listarWorkspaces().length !== 4) {
    throw new Error("As disciplinas não foram preservadas.");
}
console.log("OK: Preservar 4 disciplinas");

let totalRecuperado = 0;

for (const workspace of estudanteRecuperado.listarWorkspaces()) {
    totalRecuperado += workspace.listarItens().length;
}

if (totalRecuperado !== 12) {
    throw new Error("Os itens acadêmicos não foram preservados.");
}
console.log("OK: Preservar 12 itens acadêmicos");

if (estudanteRecuperado.listarLembretesFixados().length !== 2) {
    throw new Error("Os lembretes fixados não foram preservados.");
}
console.log("OK: Preservar 2 lembretes fixados");

// 5. Testar a preservação da atividade concluída
const pooRecuperado = estudanteRecuperado.buscarWorkspace("POO0001");

if (pooRecuperado === undefined) {
    throw new Error("A disciplina POO não foi encontrada.");
}

const atividadeRecuperada = pooRecuperado.listarItens().find(
    item => item.getId() === "POO-ATIVIDADE-001"
);

if (atividadeRecuperada === undefined) {
    throw new Error("A atividade Exercício de Herança não foi encontrada.");
}

if (!atividadeRecuperada.estaConcluido()) {
    throw new Error("A conclusão da atividade não foi preservada.");
}
console.log("OK: Preservar atividade concluída");

const dataConclusao = atividadeRecuperada.obterDataConclusao();

if (dataConclusao === undefined || dataConclusao.getTime() !== new Date("2026-11-18T18:00:00").getTime()) {
    throw new Error("A data de conclusão não foi preservada.");
}
console.log("OK: Preservar data de conclusão");

// 6. Testar a preservação do lembrete
const pooOriginal = estudante.buscarWorkspace("POO0001");

if (pooOriginal === undefined) {
    throw new Error("A disciplina POO não foi encontrada.");
}

let idLembreteOriginal = "";
let dataCriacaoOriginal: Date | undefined;

for (const item of pooOriginal.listarItens()) {
    if (item.obterCategoria() === "Lembrete") {
        idLembreteOriginal = item.getId();
        dataCriacaoOriginal = item.getDataCriacao();
        break;
    }
}

if (dataCriacaoOriginal === undefined) {
    throw new Error("O lembrete original não foi encontrado.");
}

let idPreservado = false;
let dataPreservada = false;

for (const item of pooRecuperado.listarItens()) {
    if (item.getId() === idLembreteOriginal) {
        idPreservado = true;

        if (item.getDataCriacao().getTime() === dataCriacaoOriginal.getTime()) {
            dataPreservada = true;
        }
        break;
    }
}

if (!idPreservado) {
    throw new Error("O ID do lembrete não foi preservado.");
}
console.log("OK: Preservar ID do lembrete");

if (!dataPreservada) {
    throw new Error("A data de criação do lembrete não foi preservada.");
}
console.log("OK: Preservar data de criação do lembrete");

// 7. Testar a recuperação de um trabalho em grupo concluído
const trabalhoOriginal = new TrabalhoEmGrupo(
    "Trabalho de teste",
    "Verificar a persistência das etapas",
    "POO0001",
    new Date(2026, 11, 10, 12),
    "Desenvolvimento",
    ["Colega 1", "Colega 2"],
    "PROFESSOR",
    undefined,
    undefined,
    {
        id: "TESTE-GRUPO-001",
        dataCriacao: new Date(2026, 10, 10, 12)
    }
);

trabalhoOriginal.adicionarEtapa("Pesquisa", "Colega 1");
trabalhoOriginal.adicionarEtapa("Implementação", "Colega 2");

trabalhoOriginal.marcarEtapaComoEntregue(0, new Date(2026, 10, 20, 12));
trabalhoOriginal.marcarEtapaComoEntregue(1, new Date(2026, 10, 21, 12));

const pooTeste = estudante.buscarWorkspace("POO0001");

if (pooTeste === undefined) {
    throw new Error("Workspace POO não encontrado.");
}

pooTeste.adicionarItem(trabalhoOriginal);

// Converter e recuperar novamente
const dadosTeste = converterEstudanteParaJSON(estudante);
const estudanteTeste = converterJSONParaEstudante(dadosTeste);
const pooRestaurado = estudanteTeste.buscarWorkspace("POO0001");

if (pooRestaurado === undefined) {
    throw new Error("Workspace POO não restaurado.");
}

const trabalhoRestaurado = pooRestaurado.buscarItem("TESTE-GRUPO-001");

if (!(trabalhoRestaurado instanceof TrabalhoEmGrupo)) {
    throw new Error("Trabalho em grupo não foi restaurado corretamente.");
}

if (!trabalhoRestaurado.estaConcluido()) {
    throw new Error("A conclusão do trabalho não foi preservada.");
}
console.log("OK: Preservar conclusão do trabalho em grupo");

if (trabalhoRestaurado.getEtapas().length !== 2 ||
    !trabalhoRestaurado.getEtapas()[0].entregue ||
    !trabalhoRestaurado.getEtapas()[1].entregue) {
    throw new Error("As etapas entregues não foram preservadas.");
}
console.log("OK: Preservar etapas entregues");

if (trabalhoRestaurado.getId() !== trabalhoOriginal.getId()) {
    throw new Error("O ID do trabalho não foi preservado.");
}
console.log("OK: Preservar ID do trabalho em grupo");

if (trabalhoRestaurado.getDataCriacao().getTime() !== trabalhoOriginal.getDataCriacao().getTime()) {
    throw new Error("A data de cadastro do trabalho não foi preservada.");
}
console.log("OK: Preservar data de cadastro do trabalho em grupo");

if (trabalhoRestaurado.obterDataConclusao()?.getTime() !== trabalhoOriginal.obterDataConclusao()?.getTime()) {
    throw new Error("A data de conclusão do trabalho não foi preservada.");
}
console.log("OK: Preservar data de conclusão do trabalho em grupo");

// 8. Testar a recuperação de um trabalho parcialmente entregue
const trabalhoPendente = new TrabalhoEmGrupo(
    "Trabalho pendente",
    "Testar recuperação de etapas parciais",
    "POO0001",
    new Date(2026, 11, 15, 12),
    "Pesquisa",
    ["Colega 1"],
    "PROFESSOR",
    undefined,
    undefined,
    {
        id: "TESTE-GRUPO-002",
        dataCriacao: new Date(2026, 10, 15, 12)
    }
);

trabalhoPendente.adicionarEtapa("Pesquisa", "Colega 1");
trabalhoPendente.adicionarEtapa("Relatório", "Estudante");
trabalhoPendente.marcarEtapaComoEntregue(0, new Date(2026, 10, 20, 12));

pooTeste.adicionarItem(trabalhoPendente);

const dadosParciais = converterEstudanteParaJSON(estudante);
const estudanteParcial = converterJSONParaEstudante(dadosParciais);
const pooParcial = estudanteParcial.buscarWorkspace("POO0001");

if (pooParcial === undefined) {
    throw new Error("Workspace POO não encontrado.");
}

const trabalhoParcial = pooParcial.buscarItem("TESTE-GRUPO-002");

if (!(trabalhoParcial instanceof TrabalhoEmGrupo)) {
    throw new Error("Trabalho pendente não foi recuperado.");
}

if (trabalhoParcial.estaConcluido()) {
    throw new Error("O trabalho pendente foi marcado como concluído.");
}
console.log("OK: Preservar trabalho pendente");

const etapasParciais = trabalhoParcial.getEtapas();

if (etapasParciais.length !== 2 || !etapasParciais[0].entregue || etapasParciais[1].entregue) {
    throw new Error("As etapas parciais não foram preservadas.");
}
console.log("OK: Preservar etapas parcialmente entregues");

if (trabalhoParcial.getId() !== trabalhoPendente.getId()) {
    throw new Error("O ID do trabalho pendente não foi preservado.");
}
console.log("OK: Preservar ID do trabalho pendente");

// 9. Testar registro com ID, mas sem data de criação
const dadosSemData = JSON.parse(textoJSON) as DadosEstudante;
dadosSemData.workspaces[0].itens[0].dataCriacao = undefined;

let erroSemData = false;

try {
    converterJSONParaEstudante(dadosSemData);
} catch {
    erroSemData = true;
}

if (!erroSemData) {
    throw new Error("O conversor aceitou um item sem data de criação.");
}
console.log("OK: Rejeitar item com ID sem data de criação");

// 10. Testar registro com data de criação, mas sem ID
const dadosSemId = JSON.parse(textoJSON) as DadosEstudante;
dadosSemId.workspaces[0].itens[0].id = undefined;

let erroSemId = false;

try {
    converterJSONParaEstudante(dadosSemId);
} catch {
    erroSemId = true;
}

if (!erroSemId) {
    throw new Error("O conversor aceitou um item sem ID.");
}
console.log("OK: Rejeitar item com data de criação sem ID");

// 11. Testar o código da disciplina em letras minúsculas
const dadosMinusculos = JSON.parse(textoJSON) as DadosEstudante;
dadosMinusculos.workspaces[0].itens[0].workspaceId = " poo0001 ";

const estudanteMinusculos = converterJSONParaEstudante(dadosMinusculos);
const pooMinusculo = estudanteMinusculos.buscarWorkspace("POO0001");

if (pooMinusculo === undefined || pooMinusculo.buscarItem("POO-ATIVIDADE-001") === undefined) {
    throw new Error("O código da disciplina em minúsculas não foi aceito.");
}
console.log("OK: Aceitar workspaceId em minúsculas e com espaços");
