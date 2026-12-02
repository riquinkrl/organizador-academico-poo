import dadosIniciais from "../../dados-iniciais.json";
import type { Estudante } from "../dominio/estudante";
import { converterEstudanteParaJSON, converterJSONParaEstudante } from "../persistencia/conversor-json";
import type { DadosEstudante } from "../persistencia/tipos-json";

const CHAVE_STORAGE = "academiaflow_estado_v2";

export function criarCenarioInicial(): Estudante {
    return converterJSONParaEstudante(dadosIniciais as DadosEstudante);
}

export function salvarEstudante(estudante: Estudante): void {
    const dados = converterEstudanteParaJSON(estudante);
    localStorage.setItem(CHAVE_STORAGE, JSON.stringify(dados));
}

export function carregarEstudante(): Estudante {
    const textoSalvo = localStorage.getItem(CHAVE_STORAGE);
    if (textoSalvo !== null) {
        const dados: DadosEstudante = JSON.parse(textoSalvo);
        return converterJSONParaEstudante(dados);
    }

    // Item 3.3: salva imediatamente o cenário inicial no primeiro acesso
    const inicial = criarCenarioInicial();
    salvarEstudante(inicial);
    return inicial;
}