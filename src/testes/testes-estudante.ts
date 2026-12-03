
import { Estudante } from "../dominio/estudante";
import { Workspace } from "../dominio/workspace";
import { AtividadePratica } from "../dominio/atividade-academico";
import { Lembrete } from "../dominio/lembrete";

// Função para verificar os resultados dos testes
function verificar(descricao: string, condicao: boolean): void {
    if (!condicao) {
        throw new Error(`FALHOU: ${descricao}`);
    }
    console.log(`OK: ${descricao}`);
}

// Calcula uma nova data sem alterar a original
function adicionarDias(data: Date, dias: number): Date {
    const novaData = new Date(data);
    novaData.setDate(novaData.getDate() + dias);
    return novaData;
}

// Data de referência dos testes
const dataReferencia = new Date(2026, 10, 24, 12, 0, 0);

// 1. Testes de gerenciamento de Workspaces
const estudante = new Estudante("Estudante de teste");

const poo = new Workspace("POO0001", "Programação Orientada a Objetos", "Professor A");
const banco = new Workspace("BD0003", "Banco de Dados", "Professor B");

estudante.adicionarWorkspace(poo);
estudante.adicionarWorkspace(banco);

verificar("Cadastrar duas disciplinas", estudante.listarWorkspaces().length === 2);
verificar("Buscar disciplina pelo código", estudante.buscarWorkspace("POO0001") === poo);
verificar("Buscar disciplina inexistente", estudante.buscarWorkspace("XXXX") === undefined);

verificar("Buscar disciplina com letras minúsculas",
    estudante.buscarWorkspace("bd0003") === banco
);

verificar("Buscar disciplina com espaços extras",
    estudante.buscarWorkspace(" BD0003 ") === banco
);

estudante.removerWorkspace(" poo0001 ");

verificar("Remover disciplina usando código em minúsculas",
    estudante.listarWorkspaces().length === 1 &&
    estudante.buscarWorkspace("POO0001") === undefined
);

// Verifica se códigos duplicados são bloqueados
let duplicadoBloqueado: boolean = false;

try {
    const bancoDuplicado = new Workspace("bd0003", "Outra disciplina", "Professor C");
    estudante.adicionarWorkspace(bancoDuplicado);
} catch {
    duplicadoBloqueado = true;
}

verificar("Não permitir disciplinas com códigos duplicados",
    duplicadoBloqueado && estudante.listarWorkspaces().length === 1
);

// 2. Criar os itens acadêmicos para os testes

// Atividade com prazo quatro dias antes da referência
const atividadeAtrasada = new AtividadePratica(
    "Atividade atrasada",
    "Atividade para testar prazos vencidos",
    "BD0003",
    adicionarDias(dataReferencia, -4),
    "PROFESSOR",
    undefined,
    undefined,
    { id: "TESTE-ATRASADA-001", dataCriacao: adicionarDias(dataReferencia, -10) }
);

// Atividade com prazo três dias depois da referência
const atividadeProxima = new AtividadePratica(
    "Atividade da semana",
    "Atividade para testar os próximos prazos",
    "BD0003",
    adicionarDias(dataReferencia, 3),
    "PROFESSOR",
    undefined,
    undefined,
    { id: "TESTE-PROXIMA-001", dataCriacao: adicionarDias(dataReferencia, -2) }
);

// Lembrete fixado
const lembreteFixado = new Lembrete(
    "Revisar matéria",
    "Revisar conteúdo para a prova",
    "BD0003",
    "Estudos",
    undefined,
    true
);

// Lembrete com aviso futuro
const lembreteFuturo = new Lembrete(
    "Lembrete futuro",
    "Testar a contagem de atividades pendentes",
    "BD0003",
    "Estudos",
    adicionarDias(new Date(), 5),
    false
);

banco.adicionarItem(atividadeAtrasada);
banco.adicionarItem(atividadeProxima);
banco.adicionarItem(lembreteFixado);
banco.adicionarItem(lembreteFuturo);

// Criar outra disciplina para testar a ordenação dos prazos
const sistemas = new Workspace("SO0004", "Sistemas Operacionais", "Professor C");

const atividadeMaisProxima = new AtividadePratica(
    "Atividade de Sistemas Operacionais",
    "Atividade com prazo de um dia",
    "SO0004",
    adicionarDias(dataReferencia, 1),
    "PROFESSOR",
    undefined,
    undefined,
    { id: "TESTE-SO-001", dataCriacao: adicionarDias(dataReferencia, -2) }
);

sistemas.adicionarItem(atividadeMaisProxima);
estudante.adicionarWorkspace(sistemas);

// 3. Testes de prazos e lembretes
verificar("Identificar atividade atrasada",
    estudante.listarEmAtraso(dataReferencia).includes(atividadeAtrasada)
);

verificar("Identificar atividade com prazo nesta semana",
    estudante.listarProximosPrazosDaSemana(dataReferencia).includes(atividadeProxima)
);

verificar("Identificar lembrete fixado",
    estudante.listarLembretesFixados().includes(lembreteFixado)
);

verificar("Não incluir atividade atrasada nos próximos prazos",
    !estudante.listarProximosPrazosDaSemana(dataReferencia).includes(atividadeAtrasada)
);

// Testar a ordenação dos prazos
const prazosOrdenados = estudante.listarProximosPrazosDaSemana(dataReferencia);

verificar("Ordenar atividades pelo prazo mais próximo",
    prazosOrdenados.length === 2 &&
    prazosOrdenados[0] === atividadeMaisProxima &&
    prazosOrdenados[1] === atividadeProxima
);

// 4. Testes de pendências por disciplina
verificar("Lembrete com aviso futuro está pendente",
    banco.listarPendentes().includes(lembreteFuturo)
);

const resumoPendencias = estudante.contarPendentesPorDisciplina();
const resumoBanco = resumoPendencias.find(disciplina => disciplina.codigo === "BD0003");

verificar("Contar apenas atividades pendentes em Banco de Dados",
    resumoBanco !== undefined && resumoBanco.pendentes === 2
);

// 5. Testes de atividades concluídas

// Atividade cadastrada cinco dias antes e concluída um dia antes
const atividadeConcluida = new AtividadePratica(
    "Atividade concluída",
    "Atividade para testar contagem de conclusões",
    "BD0003",
    adicionarDias(dataReferencia, -1),
    "PROFESSOR",
    undefined,
    undefined,
    { id: "TESTE-CONCLUIDA-001", dataCriacao: adicionarDias(dataReferencia, -5) }
);

atividadeConcluida.marcarComoConcluida(adicionarDias(dataReferencia, -1));
banco.adicionarItem(atividadeConcluida);

verificar("Contar atividades concluídas na semana",
    estudante.contarConcluidosNaSemana(dataReferencia) === 1
);

verificar("Contar atividades concluídas no mês",
    estudante.contarConcluidosNoMes(dataReferencia) === 1
);

// 6. Testes de conclusões antigas

// Atividade concluída no mês anterior à referência
const atividadeAntiga = new AtividadePratica(
    "Atividade antiga",
    "Atividade concluída no mês anterior",
    "BD0003",
    adicionarDias(dataReferencia, -40),
    "PROFESSOR",
    undefined,
    undefined,
    { id: "TESTE-ANTIGA-001", dataCriacao: adicionarDias(dataReferencia, -45) }
);

atividadeAntiga.marcarComoConcluida(adicionarDias(dataReferencia, -40));
banco.adicionarItem(atividadeAntiga);

verificar("Não contar conclusões antigas na semana",
    estudante.contarConcluidosNaSemana(dataReferencia) === 1
);

verificar("Não contar conclusões de outro mês",
    estudante.contarConcluidosNoMes(dataReferencia) === 1
);

// 7. Testes de validação do nome do estudante
for (const nome of ["", "   "]) {
    let deuErro = false;

    try {
        new Estudante(nome);
    } catch {
        deuErro = true;
    }

    if (!deuErro) {
        throw new Error("O estudante não pode aceitar nome vazio.");
    }
}

console.log("OK: Estudante rejeita nomes vazios");
