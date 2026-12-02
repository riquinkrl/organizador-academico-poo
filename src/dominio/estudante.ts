import type { Workspace } from "./workspace";
import type { AcoesItemAcademico } from "../contratos/acoes-item";
import type { AcoesEstudante, ResumoDisciplina } from "../contratos/acoes-estudante";
import { textoObrigatorio } from "./validacao";

export class Estudante implements AcoesEstudante {
    private readonly nome: string;
    private readonly workspaces: Workspace[] = [];

    constructor(nome: string) {
        this.nome = textoObrigatorio(nome, "nome do estudante");
    }


    getNome(): string {
        return this.nome;
    }

    listarWorkspaces(): Workspace[] {
        return [...this.workspaces];
    }

    adicionarWorkspace(workspace: Workspace): void {
        for (const existente of this.workspaces) {
            if (existente.codigo === workspace.codigo) {
                throw new Error("Já existe um workspace com esse código!");
            }
        }
        this.workspaces.push(workspace);
    }


    buscarWorkspace(codigo: string): Workspace | undefined {
        const codigoBusca = codigo.trim().toUpperCase();

        for (const workspace of this.workspaces) {
            if (workspace.codigo === codigoBusca) {
                return workspace;
            }
        }
        return undefined;
    }


    removerWorkspace(codigo: string): void {
        const codigoBusca = codigo.trim().toUpperCase();

        for (let i = 0; i < this.workspaces.length; i++) {
            if (this.workspaces[i].codigo === codigoBusca) {
                this.workspaces.splice(i, 1);
                return;
            }
        }
    }

    listarEmAtraso(agora?: Date): AcoesItemAcademico[] {
        const atrasados: AcoesItemAcademico[] = [];

        for (const workspace of this.workspaces) {
            const itensAtrasados = workspace.listarAtrasados(agora);

            for (const item of itensAtrasados) {
                atrasados.push(item);
            }
        }
        return atrasados;
    }

    listarLembretesFixados(): AcoesItemAcademico[] {
        const fixados: AcoesItemAcademico[] = [];

        for (const workspace of this.workspaces) {
            const lembretes = workspace.listarLembretesFixados();

            for (const lembrete of lembretes) {
                fixados.push(lembrete);
            }
        }
        return fixados;
    }

    contarPendentesPorDisciplina(): ResumoDisciplina[] {
        const resumo: ResumoDisciplina[] = [];

        for (const workspace of this.workspaces) {
            let pendentes = 0;

            for (const item of workspace.listarPendentes()) {
                if (item.exigeEntrega()) {
                    pendentes++;
                }
            }

            resumo.push({
                codigo: workspace.codigo,
                nome: workspace.nome,
                pendentes: pendentes
            });
        }

        return resumo;
    }

    listarProximosPrazosDaSemana(agora: Date = new Date()): AcoesItemAcademico[] {
        const proximosPrazos: AcoesItemAcademico[] = [];
        const limiteSemana = new Date(agora);

        limiteSemana.setDate(limiteSemana.getDate() + 7);

        for (const workspace of this.workspaces) {
            const itens = workspace.listarPendentes(agora);

            for (const item of itens) {
                const prazo = item.obterPrazo();

                if (prazo !== undefined && prazo >= agora && prazo <= limiteSemana) {
                    proximosPrazos.push(item);
                }
            }
        }

        proximosPrazos.sort((primeiro, segundo) => {
            const prazoPrimeiro = primeiro.obterPrazo();
            const prazoSegundo = segundo.obterPrazo();

            if (prazoPrimeiro === undefined || prazoSegundo === undefined) {
                return 0;
            }

            return prazoPrimeiro.getTime() - prazoSegundo.getTime();
        });

        return proximosPrazos;
    }

    contarConcluidosNaSemana(agora: Date = new Date()): number {
        let quantidade: number = 0;
        const inicioSemana = new Date(agora);

        inicioSemana.setDate(inicioSemana.getDate() - 7);

        for (const workspace of this.workspaces) {
            const concluidos = workspace.listarConcluidos();

            for (const item of concluidos) {
                const dataConclusao = item.obterDataConclusao();

                if (dataConclusao !== undefined && dataConclusao >= inicioSemana && dataConclusao <= agora) {
                    quantidade++;
                }
            }
        }
        return quantidade;
    }

    contarConcluidosNoMes(agora: Date = new Date()): number {
        let quantidade: number = 0;
        const mesAtual = agora.getMonth();
        const anoAtual = agora.getFullYear();

        for (const workspace of this.workspaces) {
            const concluidos = workspace.listarConcluidos();

            for (const item of concluidos) {
                const dataConclusao = item.obterDataConclusao();

                if (dataConclusao !== undefined && dataConclusao.getMonth() === mesAtual && dataConclusao.getFullYear() === anoAtual) {
                    quantidade++;
                }
            }
        }
        return quantidade;
    }
}
