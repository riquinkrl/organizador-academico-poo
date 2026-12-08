export function textoObrigatorio(valor: string, campo: string): string {
    const texto: string = valor.trim();
    if(!texto){
        throw new Error(`Preencha ${campo}.`);
    }
    return texto;
}
export function dataValida(data: Date): Date {
    if(!Number.isFinite(data.getTime())){
        throw new Error("Informe uma data válida");
    }
    const anoAtual = new Date().getFullYear();
    if(data.getFullYear()< anoAtual){
        throw new Error (`O ano da data não pode ser anterior a ${anoAtual}.`)
    }
    return new Date(data);
}