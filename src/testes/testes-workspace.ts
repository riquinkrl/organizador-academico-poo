import { Workspace } from "../dominio/workspace";
import { AtividadePratica } from "../dominio/atividade-academico";
import { TrabalhoEmGrupo } from "../dominio/trabalho-em-grupo";
import { Lembrete } from "../dominio/lembrete";

function verificar(descricao: string, condicao: boolean): void {
    console.log(`${condicao ? "OK    " : "FALHOU"} - ${descricao}`);
    if(!condicao){
        throw new Error(`Teste falhou: ${descricao}`);
    }
}

function lancaErro(acao: () => void): boolean {
    try {
        acao();
        return false;
    } catch {
        return true;
    }
}

const DIA = 24 * 60 * 60 * 1000;
const amanha = new Date(Date.now() + DIA);
const em3Dias = new Date(Date.now() + 3 * DIA);
const em10Dias = new Date(Date.now() + 10 * DIA);

// 1. Invariantes do construtor
console.log("\n--- Invariantes ---");
verificar("código vazio lança erro", lancaErro(() => new Workspace("", "POO", "Prof")));
verificar("nome só com espaços lança erro", lancaErro(() => new Workspace("ADS1", "   ", "Prof")));
const minusculo = new Workspace(" ads0304 ", "POO", "Prof");
verificar("código é guardado sem espaços e em maiúsculas", minusculo.codigo === "ADS0304");
minusculo.adicionarItem(new Lembrete("Aviso", "Teste", "ads0304", "Aviso"));
verificar("item da mesma diciplina é aceito mesmo com caixa diferente", minusculo.listarItens().length === 1);
verificar("professor vazio lança erro", lancaErro(() => new Workspace("ADS1", "POO", " ")));

// 2. Workspace vazio
console.log("\n--- Workspace vazio ---");
const vazio = new Workspace("ADS0001", "Banco de Dados", "Prof");
verificar("total começa em 0", vazio.totalDeAtividades() === 0);
verificar("taxa de conclusão vazia é 0", vazio.taxaDeConclusao() === 0);
verificar("buscar id inexistente devolve undefined", vazio.buscarItem("x") === undefined);
verificar("remover id inexistente devolve false", vazio.removerItem("x") === false);

// 3. Três tipos de item na mesma lista (polimorfismo)
console.log("\n--- Polimorfismo ---");
const ws = new Workspace("ADS0304", "Programação Orientada a Objetos", "Iallen");

const seminario = new TrabalhoEmGrupo(
    "Seminário", "Apresentar padrões de projeto", "ADS0304", em3Dias, "Slides", ["Ana", "Bruno"]
);
seminario.adicionarEtapa("Pesquisa", "Ana");
seminario.adicionarEtapa("Slides", "Eu");

const prova = new Lembrete("Prova", "Levar documento", "ADS0304", "Aviso de Aula", em10Dias, true);
const lista = new AtividadePratica("Lista 1", "Exercícios de herança", "ADS0304", amanha, "PROFESSOR");
const material = new Lembrete("Material", "Levar notebook", "ADS0304", "Material Necessário");

// ordem de inserção diferente da ordem de prazo, de propósito
ws.adicionarItem(seminario);
ws.adicionarItem(prova);
ws.adicionarItem(lista);
ws.adicionarItem(material);

verificar("listarItens tem 4 itens", ws.listarItens().length === 4);
verificar("buscarItem encontra pelo id", ws.buscarItem(lista.getId()) === lista);

verificar("totalDeAtividades conta só quem exige entrega (2)", ws.totalDeAtividades() === 2);
verificar("3 pendentes (lista, seminário e lembrete com aviso futuro)", ws.listarPendentes().length === 3);
verificar("nenhum atrasado hoje", ws.listarAtrasados().length === 0);
verificar("2 atrasados daqui a 10 dias", ws.listarAtrasados(em10Dias).length === 2);

// 4. Filtros, ordenação e busca
console.log("\n--- Filtros, ordenação e busca ---");
verificar("1 lembrete fixado", ws.listarLembretesFixados().length === 1);
verificar("o fixado é a prova", ws.listarLembretesFixados()[0] === prova);
verificar("recusa item de outra disciplina",
    lancaErro(() => ws.adicionarItem(new Lembrete("Aviso de BD", "Outra matéria", "BD0101", "Aviso"))));
verificar("recusa item com id repetido", lancaErro(() => ws.adicionarItem(lista)));
verificar("a lista continua com 4 itens", ws.listarItens().length === 4);
const porPrazo = ws.ordenarPorPrazo();
verificar("ordenarPorPrazo mantém os 4 itens", porPrazo.length === 4);
verificar("prazo mais próximo primeiro (lista)", porPrazo[0] === lista);
verificar("depois o seminário", porPrazo[1] === seminario);
verificar("lembrete da prova aparece em terceiro", porPrazo[2] === prova);
verificar("material sem prazo fica no final", porPrazo[3] === material);
verificar("ordenarPorPrazo mantém os itens sem prazo no final", porPrazo.slice(2).every(item => item.obterPrazo() === undefined));
verificar("ordenar não bagunça a lista interna", ws.listarItens()[0] === seminario);

verificar("ordenarPorDataCadastro devolve os 4 itens", ws.ordenarPorDataCadastro().length === 4);

const porCadastro = ws.ordenarPorDataCadastro();
verificar("ordenarPorDataCadastro preserva todos os itens", porCadastro.length == ws.listarItens().length);
verificar("ordenarPorDataCadastro coloca os amis antigos primeiro", porCadastro.every((item,i) => i === 0 || porCadastro[i - 1].getDataCriacao().getTime() <= item.getDataCriacao().getTime()));

const porOrigem = ws.ordenarPorOrigem();
verificar("ordenarPorOrigem mantém os 4 itens", porOrigem.length === 4);
verificar("item com origem PROFESSOR aparece primeiro", porOrigem[0] === lista);

verificar("itens com origem aparecem antes dos itens sem origem", porOrigem.slice(0,2).every((item) => item.obterOrigem() === "PROFESSOR")&& porOrigem.slice(2).every((item)=> item.obterOrigem()=== undefined));
// Teste específico da ordenação por origem
const testeOrigem = new Workspace("TESTE01", "Disciplina Teste", "Professor");
const atividadeProfessor = new AtividadePratica("Atividade", "Teste", "TESTE01", amanha, "PROFESSOR");
const atividadeAutoestudo = new AtividadePratica("Revisão", "Teste", "TESTE01", amanha, "AUTOESTUDO");
const lembreteTeste = new Lembrete("Aviso", "Teste", "TESTE01", "Estudos");
testeOrigem.adicionarItem(lembreteTeste);
testeOrigem.adicionarItem(atividadeAutoestudo);
testeOrigem.adicionarItem(atividadeProfessor);
const ordem = testeOrigem.ordenarPorOrigem();
verificar("PROFESSOR aparece primeiro", ordem[0] === atividadeProfessor);
verificar("AUTOESTUDO aparece em segundo", ordem[1] === atividadeAutoestudo);
verificar("Lembrete sem origem aparece por último", ordem[2] === lembreteTeste);
verificar("ordenação por origem preserva todos os itens", ordem.length === testeOrigem.listarItens().length);
verificar("busca por título acha o seminário", ws.buscarPorTexto("semin")[0] === seminario);
verificar("busca ignora maiúsculas", ws.buscarPorTexto("PROVA")[0] === prova);
verificar("busca na descrição acha a lista", ws.buscarPorTexto("herança")[0] === lista);
verificar("busca sem resultado devolve lista vazia", ws.buscarPorTexto("zzz").length === 0);

// 5. Encapsulamento
console.log("\n--- Encapsulamento ---");
const copia = ws.listarItens();
copia.length = 0;
verificar("esvaziar a cópia não afeta o workspace", ws.listarItens().length === 4);

// 6. Remoção
console.log("\n--- Remoção ---");
verificar("remover item existente devolve true", ws.removerItem(material.getId()) === true);
verificar("agora são 3 itens", ws.listarItens().length === 3);
verificar("remover de novo devolve false", ws.removerItem(material.getId()) === false);

// 7. Conclusão e taxa
console.log("\n--- Conclusão e taxa ---");
lista.marcarComoConcluida();
verificar("atividade sem checklist pode ser concluída manualmente", lista.estaConcluido());

//tentativa de conclusão com etapas pendentes
verificar("concluir seminário com etapas pendentes lança erro", lancaErro(() => seminario.marcarComoConcluida()));

//conclusão automática ao entregar todas as etapas
seminario.marcarEtapaComoEntregue(0);
verificar("seminário continua pendente enquanto falta uma etapa", !seminario.estaConcluido());
seminario.marcarEtapaComoEntregue(1);
verificar("seminário concluído automaticamente após entregar todas as etapas", seminario.estaConcluido());
verificar("taxa de conclusão é 100", ws.taxaDeConclusao() === 100);

//reabertura do seminário
seminario.desmarcarComoConcluida();
verificar("reabrir seminário remove a conclusão", !seminario.estaConcluido());
verificar("reabri seminário desmarca todas as etapas", seminario.getEtapas().every(etapa => !etapa.entregue))
verificar("taxa volta para 50", ws.taxaDeConclusao() === 50);