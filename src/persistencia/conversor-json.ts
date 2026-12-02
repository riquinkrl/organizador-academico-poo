import { Estudante } from "../dominio/estudante";
import { Workspace } from "../dominio/workspace";
import { AtividadePratica } from "../dominio/atividade-academico";
import { TrabalhoEmGrupo } from "../dominio/trabalho-em-grupo";
import { Lembrete } from "../dominio/lembrete";

import type { AcoesItemAcademico } from "../contratos/acoes-item";

import type {
    DadosEstudante,
    DadosItem,
    DadosWorkspace
} from "./tipos-json";

function converterData(texto: string): Date {
    const data = new Date(texto);

    if (Number.isNaN(data.getTime())) {
        throw new Error(`Data inválida: ${texto}`);
    }

    return data;
}

function converterItem(dados: DadosItem): AcoesItemAcademico {

    if (dados.id !== undefined && dados.dataCriacao === undefined) {
        throw new Error("Falta a data de criação do item.");
    }

    if (dados.id === undefined && dados.dataCriacao !== undefined) {
        throw new Error("Falta o ID do item.");
    }

    switch (dados.tipo) {
        case "pratica": {
            const registro =
                dados.id !== undefined &&
                dados.dataCriacao !== undefined
                    ? {
                        id: dados.id,
                        dataCriacao: converterData(dados.dataCriacao)
                    }
                    : undefined;

            return new AtividadePratica(
                dados.titulo,
                dados.descricao,
                dados.workspaceId,
                converterData(dados.prazo),
                dados.origem,
                dados.checklist,
                dados.linkEntrega,
                registro,
                dados.dataConclusao !== undefined
                    ? converterData(dados.dataConclusao)
                    : undefined
            );
        }

        case "grupo": {
            const registro = dados.id !== undefined && dados.dataCriacao !== undefined
                ? { id: dados.id, dataCriacao: converterData(dados.dataCriacao) }
                : undefined;

            const dataConclusao = dados.dataConclusao !== undefined
                ? converterData(dados.dataConclusao)
                : undefined;

            const trabalho = new TrabalhoEmGrupo(
                dados.titulo,
                dados.descricao,
                dados.workspaceId,
                converterData(dados.dataLimite),
                dados.papelDoAluno,
                dados.colegasDeEquipe,
                dados.origem ?? "PROFESSOR",
                dados.checklist,
                dados.linkEntrega,
                registro
            );

            if (dados.etapas !== undefined) {
                for (const etapa of dados.etapas) {
                    trabalho.adicionarEtapa(etapa.titulo, etapa.responsavel);
                }

                let totalEntregues = 0;

                for (const etapa of dados.etapas) {
                    if (etapa.entregue) {
                        totalEntregues++;
                    }
                }

                if (totalEntregues === dados.etapas.length && totalEntregues > 0 && dataConclusao === undefined) {
                    throw new Error("Trabalho com todas as etapas entregues precisa ter data de conclusão.");
                }

                for (let i = 0; i < dados.etapas.length; i++) {
                    if (dados.etapas[i].entregue) {
                        trabalho.marcarEtapaComoEntregue(i, dataConclusao ?? new Date());
                    }
                }
            }

            if (dataConclusao !== undefined && !trabalho.estaConcluido()) {
                trabalho.marcarComoConcluida(dataConclusao);
            }

            if (trabalho.estaConcluido() && dataConclusao === undefined) {
                throw new Error("Trabalho concluído sem data de conclusão.");
            }

            return trabalho;
        }

        case "lembrete": {
            const registro =
                dados.id !== undefined &&
                dados.dataCriacao !== undefined
                    ? {
                        id: dados.id,
                        dataCriacao: converterData(dados.dataCriacao)
                    }
                    : undefined;

            return new Lembrete(
                dados.titulo,
                dados.descricao,
                dados.workspaceId,
                dados.etiqueta,
                dados.dataAviso !== undefined
                    ? converterData(dados.dataAviso)
                    : undefined,
                dados.fixado ?? false,
                registro
            );
        }

        default:
            throw new Error("Tipo de item acadêmico não reconhecido.");
    }
}

export function converterJSONParaEstudante(
    dados: DadosEstudante
): Estudante {

    const estudante = new Estudante(dados.nome);

    for (const dadosWorkspace of dados.workspaces) {

        const workspace = new Workspace(
            dadosWorkspace.codigo,
            dadosWorkspace.nome,
            dadosWorkspace.professor,
            dadosWorkspace.salaOuLink,
            dadosWorkspace.horario
        );

        for (const dadosItem of dadosWorkspace.itens) {

            if (dadosItem.workspaceId.trim().toUpperCase() !== workspace.codigo) {
                throw new Error(
                    `O item "${dadosItem.titulo}" pertence a outra disciplina.`
                );
            }

            const item = converterItem(dadosItem);

            workspace.adicionarItem(item);
        }

        estudante.adicionarWorkspace(workspace);
    }

    return estudante;
}

export function converterEstudanteParaJSON(
    estudante: Estudante
): DadosEstudante {

    const workspaces: DadosWorkspace[] = [];

    for (const workspace of estudante.listarWorkspaces()) {

        const itens: DadosItem[] = [];

        for (const item of workspace.listarItens()) {

            const dadosComuns = {
                id: item.getId(),
                titulo: item.getTitulo(),
                descricao: item.getDescricao(),
                workspaceId: item.getWorkspaceId(),
                dataCriacao: item.getDataCriacao().toISOString()
            };

            if (item instanceof TrabalhoEmGrupo) {

                itens.push({
                    ...dadosComuns,
                    tipo: "grupo",
                    dataLimite: item.obterPrazo().toISOString(),
                    papelDoAluno: item.getPapelDoAluno(),
                    colegasDeEquipe: [
                        ...item.getColegasDeEquipe()
                    ],
                    origem: item.obterOrigem(),
                    checklist: item.listarChecklist(),
                    linkEntrega: item.obterLinkEntrega(),
                    etapas: item.getEtapas().map(etapa => ({
                        titulo: etapa.titulo,
                        responsavel: etapa.responsavel,
                        entregue: etapa.entregue
                    })),
                    dataConclusao:
                        item.obterDataConclusao()?.toISOString()
                });

            } else if (item instanceof AtividadePratica) {

                itens.push({
                    ...dadosComuns,
                    tipo: "pratica",
                    prazo: item.obterPrazo().toISOString(),
                    origem: item.obterOrigem(),
                    checklist: item.listarChecklist(),
                    linkEntrega: item.obterLinkEntrega(),
                    dataConclusao:
                        item.obterDataConclusao()?.toISOString()
                });

            } else if (item instanceof Lembrete) {

                itens.push({
                    ...dadosComuns,
                    tipo: "lembrete",
                    etiqueta: item.getEtiqueta(),
                    dataAviso: item.getDataAviso()?.toISOString(),
                    fixado: item.estaFixado()
                });

            } else {
                throw new Error(
                    "Tipo de item acadêmico não reconhecido."
                );
            }
        }

        workspaces.push({
            codigo: workspace.codigo,
            nome: workspace.nome,
            professor: workspace.professor,
            salaOuLink: workspace.salaOuLink,
            horario: workspace.horario,
            itens
        });
    }

    return {
        nome: estudante.getNome(),
        workspaces
    };
}
