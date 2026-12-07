import type { AcoesItemAcademico } from "../contratos/acoes-item";
import { AcoesWorkspace } from "../contratos/acoes-workspace";

export class Workspace implements AcoesWorkspace {
    private readonly itens: Array<AcoesItemAcademico> = new Array<AcoesItemAcademico>();

    constructor(
        public readonly codigo: string,
        public readonly nome: string,
        public readonly professor: string,
        public readonly salaOuLink?: string,
        public readonly horario?: string
    ) {
        if(codigo.trim() === ""){
            throw new Error ("O código do workspace não pode ser vazio.");
        }
        if (nome.trim() === ""){
            throw new Error ("O nome do workspace não pode ser vazio.")
        }
        if(professor.trim() === ""){
            throw new Error ("O professor do workspace não pode ser vazio.");
        }
        this.codigo = codigo.trim().toUpperCase();
        this.nome = nome.trim();
        this.professor = professor.trim();
    }

    adicionarItem(item: AcoesItemAcademico): void {
        if(item.getWorkspaceId() !== this.codigo){
            throw new Error ("O item pertence a outra disciplina.");
        }
        if (this.buscarItem(item.getId()) !== undefined){
            throw new Error ("Já existe um item com este identificador.");
        }
        this.itens.push(item);
    }

    buscarItem(id: string): AcoesItemAcademico | undefined {
        return this.itens.find((item) => item.getId() === id);
    }

    removerItem(id: string): boolean {
        const indice = this.itens.findIndex((item) => item.getId() === id);
        if (indice === -1){
            return false;
        }
        this.itens.splice(indice,1);
        return true;
    }

    substituirItem(id: string, novoItem: AcoesItemAcademico): void {
       const indice = this.itens.findIndex((item) => item.getId() === id);

       if (indice === -1) {
         throw new Error("Item não encontrado.");
       }

       if (novoItem.getId() !== id) {
         throw new Error("O item substituto deve manter o mesmo identificador.");
       }

       if (novoItem.getWorkspaceId() !== this.codigo) {
         throw new Error("O item pertence a outra disciplina.");
       }

       this.itens[indice] = novoItem;
    }   

    listarItens():Array<AcoesItemAcademico> {
        return [...this.itens];
    }

    listarPendentes(agora?: Date): Array<AcoesItemAcademico>{
        return this.itens.filter((item) => item.estaPendente(agora));
    }

    listarConcluidos(): Array<AcoesItemAcademico> {
        return this.itens.filter((item) => item.estaConcluido());
    }

    listarAtrasados(agora?: Date): Array<AcoesItemAcademico> {
        return this.itens.filter((item) => item.verificarSeAtrasada(agora));
    }

    private atividades(): Array<AcoesItemAcademico>{
        return this.itens.filter((item) => item.exigeEntrega());
    }
    totalDeAtividades(): number {
        return this.atividades().length;
    }

    taxaDeConclusao(): number {
        const atividades = this.atividades();
        if (atividades.length === 0){
            return 0;
        }
        const concluidas = atividades.filter((item) => item.estaConcluido()).length;
        return (concluidas / atividades.length) * 100;
    }

    listarLembretesFixados(): Array<AcoesItemAcademico> {
        return this.itens.filter((item) => item.estaFixado());
    }

    ordenarPorPrazo(): Array<AcoesItemAcademico> {
        return [...this.itens].sort(Workspace.compararPrazo);
    }

    //método auxiliar
    private static compararPrazo(
        a: AcoesItemAcademico,
        b: AcoesItemAcademico
    ): number{
        const prazoA = a.obterPrazo();
        const prazoB = b.obterPrazo();

        if (prazoA === undefined && prazoB === undefined) return 0;
        if (prazoA === undefined) return 1;
        if (prazoB === undefined) return -1;

        return prazoA.getTime() - prazoB.getTime();
    }
    ordenarPorDataCadastro(): Array<AcoesItemAcademico> {
        return [...this.itens].sort(
            (a,b) => a.getDataCriacao().getTime() -b.getDataCriacao().getTime()
        );
    }

    ordenarPorOrigem(): Array<AcoesItemAcademico> {
        return [...this.itens].sort((a,b) => {
            const diferenca = Workspace.posicaoOrigem(a) - Workspace.posicaoOrigem(b);

            if(diferenca !== 0){
                return diferenca;
            }
            return Workspace.compararPrazo(a,b)
        });
    }

    private static posicaoOrigem(item: AcoesItemAcademico): number {
        const origem = item.obterOrigem();

        if(origem === "PROFESSOR") return 0;
        if(origem === "AUTOESTUDO") return 1;

        return 2;
    }

    buscarPorTexto(termo: string): Array<AcoesItemAcademico>{
        const busca = termo.trim().toLowerCase();
        return this.itens.filter(
            (item) =>
                item.getTitulo().toLowerCase().includes(busca) ||
                item.getDescricao().toLowerCase().includes(busca)
        );
    }
}
