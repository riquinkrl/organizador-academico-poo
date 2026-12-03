import { Estudante } from "../dominio/estudante";
import { Workspace } from "../dominio/workspace";
import { AtividadePratica } from "../dominio/atividade-academico";
import { TrabalhoEmGrupo } from "../dominio/trabalho-em-grupo";
import { Lembrete } from "../dominio/lembrete";
import { converterEstudanteParaJSON, converterJSONParaEstudante } from "../persistencia/conversor-json";

const CHAVE_STORAGE = "academiaflow_estado_v2";

function dataComOffset(dias: number): Date {
    const data = new Date();
    data.setDate(data.getDate() + dias);
    data.setHours(23, 59, 59, 0);
    return data;
}

export function criarCenarioInicial(): Estudante {
    const estudante = new Estudante("Estudante de exemplo");

    // 1. Programação Orientada a Objetos
    const poo = new Workspace(
        "POO0001",
        "Programação Orientada a Objetos",
        "Iallen Gábio",
        "Lab 02",
        "Seg e Qua · 14h às 16h"
    );

    const atvPoo = new AtividadePratica(
        "Exercício de Herança",
        "Implementar classes utilizando herança",
        "POO0001",
        dataComOffset(-2),
        "PROFESSOR",
        [
            { descricao: "Criar a classe mãe", feita: true },
            { descricao: "Implementar a classe filha", feita: true }
        ]
    );
    atvPoo.marcarComoConcluida();
    poo.adicionarItem(atvPoo);

    const grupoPoo = new TrabalhoEmGrupo(
        "Projeto Final de POO",
        "Desenvolver um organizador acadêmico",
        "POO0001",
        dataComOffset(5),
        "Desenvolvimento da interface",
        ["Colega 1", "Colega 2", "Colega 3"]
    );
    grupoPoo.adicionarEtapa("Modelagem das classes", "Colega 1");
    grupoPoo.adicionarEtapa("Persistência em JSON", "Colega 2");
    poo.adicionarItem(grupoPoo);

    poo.adicionarItem(
        new Lembrete(
            "Revisar polimorfismo",
            "Estudar para a avaliação",
            "POO0001",
            "Estudos",
            dataComOffset(2),
            true
        )
    );
    estudante.adicionarWorkspace(poo);

    // 2. Engenharia de Software
    const es = new Workspace(
        "ES0002",
        "Engenharia de Software",
        "Mayllon",
        "Sala 104",
        "Ter e Qui · 16h às 18h"
    );

    es.adicionarItem(
        new AtividadePratica(
            "Elaborar histórias de usuário",
            "Criar histórias de usuário para um sistema de receitas",
            "ES0002",
            dataComOffset(-3),
            "PROFESSOR",
            [
                { descricao: "Identificar as personas", feita: true },
                { descricao: "Escrever as histórias de usuário", feita: false }
            ]
        )
    );

    es.adicionarItem(
        new TrabalhoEmGrupo(
            "Projeto de Engenharia de Software",
            "Organizar o backlog e definir os critérios de qualidade",
            "ES0002",
            dataComOffset(3),
            "Organização do backlog",
            ["Colega 1", "Colega 2"]
        )
    );

    es.adicionarItem(
        new Lembrete(
            "Revisar DoR e DoD",
            "Estudar os acordos de qualidade do backlog",
            "ES0002",
            "Revisão",
            dataComOffset(1),
            false
        )
    );
    estudante.adicionarWorkspace(es);

    // 3. Banco de Dados
    const bd = new Workspace(
        "BD0003",
        "Banco de Dados",
        "Wanderson Vasconcelos",
        "Lab 04",
        "Qua e Sex · 14h às 16h"
    );

    const atvBd = new AtividadePratica(
        "Modelagem de Banco de Dados",
        "Criar um Diagrama Entidade-Relacionamento (DER)",
        "BD0003",
        dataComOffset(-4),
        "PROFESSOR",
        [
            { descricao: "Identificar entidades e atributos", feita: true },
            { descricao: "Definir relacionamentos", feita: true }
        ]
    );
    atvBd.marcarComoConcluida();
    bd.adicionarItem(atvBd);

    bd.adicionarItem(
        new TrabalhoEmGrupo(
            "Projeto de Banco de Dados",
            "Modelar o banco de dados de uma clínica de saúde",
            "BD0003",
            dataComOffset(6),
            "Modelagem do DER",
            ["Colega 1", "Colega 2"]
        )
    );

    bd.adicionarItem(
        new Lembrete(
            "Revisar normalização",
            "Estudar as formas normais de banco de dados",
            "BD0003",
            "Estudos",
            dataComOffset(4),
            false
        )
    );
    estudante.adicionarWorkspace(bd);

    // 4. Sistemas Operacionais
    const so = new Workspace(
        "SO0004",
        "Sistemas Operacionais",
        "Maykol Sampaio",
        "Sala 201",
        "Sex · 16h às 18h"
    );

    so.adicionarItem(
        new AtividadePratica(
            "Exercício sobre Escalonamento de Processos",
            "Resolver exercícios sobre algoritmos de escalonamento",
            "SO0004",
            dataComOffset(-1),
            "PROFESSOR",
            [
                { descricao: "Revisar FIFO e Round Robin", feita: true },
                { descricao: "Resolver lista de exercícios", feita: false }
            ]
        )
    );
    estudante.adicionarWorkspace(so);

    return estudante;
}

export function salvarEstudante(estudante: Estudante): void {
    const objetoJson = converterEstudanteParaJSON(estudante);
    const textoJson = JSON.stringify(objetoJson);
    localStorage.setItem(CHAVE_STORAGE, textoJson);
}

export function carregarEstudante(): Estudante {
    const textoSalvo = localStorage.getItem(CHAVE_STORAGE);

    if (textoSalvo === null) {
        const inicial = criarCenarioInicial();
        try {
            salvarEstudante(inicial);
        } catch {
            // Se o navegador bloquear gravação, ainda devolve os dados em memória
        }
        return inicial;
    }

    const dados = JSON.parse(textoSalvo);
    if (!dados || typeof dados !== "object" || typeof dados.nome !== "string" || !Array.isArray(dados.workspaces)) {
        throw new Error("Formato de dados inválido.");
    }

    return converterJSONParaEstudante(dados);
}