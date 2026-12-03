
import type { Workspace } from "../dominio/workspace";
import type { AcoesItemAcademico } from "./acoes-item";

export interface AcoesEstudante {
    adicionarWorkspace(workspace: Workspace): void;
    buscarWorkspace(codigo: string): Workspace | undefined;
    removerWorkspace(codigo: string): void;
    listarWorkspaces(): Workspace[];

    listarProximosPrazosDaSemana(agora?: Date): AcoesItemAcademico[];
    listarEmAtraso(agora?: Date): AcoesItemAcademico[];
    listarLembretesFixados(): AcoesItemAcademico[];

    contarConcluidosNaSemana(agora?: Date): number;
    contarConcluidosNoMes(agora?: Date): number;
    contarPendentesPorDisciplina(): ResumoDisciplina[];
}

export type ResumoDisciplina = {
    codigo: string;
    nome: string;
    pendentes: number;
};
