import dadosIniciais from "../../dados-iniciais.json";
import type { DadosEstudante } from "../persistencia/tipos-json";
import { Estudante } from "../dominio/estudante";
import {converterJSONParaEstudante,converterEstudanteParaJSON} from "../persistencia/conversor-json";

// Chave utilizada para armazenar os dados no navegador
const CHAVE_LOCAL_STORAGE = "academiaflow-estudante";

// Cria o cenário inicial a partir do arquivo JSON
export function criarCenarioInicial(): Estudante {
    return converterJSONParaEstudante(dadosIniciais as DadosEstudante);
}

// Salva o estudante no LocalStorage
export function salvarEstudante(estudante: Estudante): void {
    const dados = converterEstudanteParaJSON(estudante);
    localStorage.setItem(CHAVE_LOCAL_STORAGE,JSON.stringify(dados));
}

// Carrega o estudante salvo no LocalStorage
export function carregarEstudante(): Estudante {
    const dadosSalvos = localStorage.getItem(CHAVE_LOCAL_STORAGE);

    // Se não houver dados salvos, cria o cenário inicial
    if (dadosSalvos === null) {
        return criarCenarioInicial();
    }

    try {
        const dados = JSON.parse(dadosSalvos) as DadosEstudante;

        return converterJSONParaEstudante(dados);

    } catch (erro) {
        console.error(
            "Erro ao carregar os dados salvos:",
            erro
        );

        // Remove os dados inválidos e inicia novamente
        localStorage.removeItem(CHAVE_LOCAL_STORAGE);

        return criarCenarioInicial();
    }
}

// Cria uma cópia independente do estudante
export function copiarEstudante(estudante: Estudante): Estudante {
    const dados = converterEstudanteParaJSON(estudante);
    return converterJSONParaEstudante(JSON.parse(JSON.stringify(dados)) as DadosEstudante);
}
