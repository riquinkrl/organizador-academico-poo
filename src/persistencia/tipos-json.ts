
import type { Origem, Passo } from "../contratos/tipos";

// Informações comuns a todos os itens
export type DadosItemBase = {
    titulo: string;
    descricao: string;
    workspaceId: string;
    id?: string;
    dataCriacao?: string;
};

// Atividade prática
export type DadosAtividade = DadosItemBase & {
    tipo: "pratica";
    prazo: string;
    origem: Origem;
    checklist?: Passo[];
    linkEntrega?: string;
    dataConclusao?: string;
};

// Trabalho em grupo
export type DadosTrabalhoGrupo = DadosItemBase & {
    tipo: "grupo";
    dataLimite: string;
    papelDoAluno: string;
    colegasDeEquipe?: string[];
    origem?: Origem;
    checklist?: Passo[];
    linkEntrega?: string;
    etapas?: {
        titulo: string;
        responsavel: string;
        entregue: boolean;
    }[];
    dataConclusao?: string;
};

// Lembrete
export type DadosLembrete = DadosItemBase & {
    tipo: "lembrete";
    etiqueta: string;
    dataAviso?: string;
    fixado?: boolean;
};

// União dos três tipos de itens
export type DadosItem =
    | DadosAtividade
    | DadosTrabalhoGrupo
    | DadosLembrete;

// Disciplina
export type DadosWorkspace = {
    codigo: string;
    nome: string;
    professor: string;
    salaOuLink?: string;
    horario?: string;
    itens: DadosItem[];
};

// Estudante e suas disciplinas
export type DadosEstudante = {
    nome: string;
    workspaces: DadosWorkspace[];
};
