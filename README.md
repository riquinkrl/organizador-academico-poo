<p align="center">
  <img src="src/ui/img/favicon.png" alt="Logotipo do Flow Academy" width="88" height="88">
</p>

<h1 align="center">AcademiaFlow</h1>

<p align="center">
  <strong>Disciplinas, prazos e trabalhos em um só painel.</strong><br>
  Organizador acadêmico desenvolvido em TypeScript para a disciplina de Programação Orientada a Objetos.
</p>

<p align="center">
  <a href="#como-executar-localmente">Como executar</a> ·
  <a href="#funcionalidades">Funcionalidades</a> ·
  <a href="#arquitetura">Arquitetura</a> ·
  <a href="#build">Build</a> ·
  <a href="#colaboradores">Colaboradores</a>
</p>

---

## Sobre o projeto

O **AcademiaFlow**, apresentado no navegador como **Flow Academy**, ajuda estudantes a planejar a rotina por disciplina. O painel geral reúne entregas próximas, pendências e lembretes fixados. Dentro de cada disciplina, é possível acompanhar uma atividade pelo checklist ou dividir um trabalho em etapas com responsáveis.

O projeto é um trabalho final do curso de **Análise e Desenvolvimento de Sistemas**, orientado pelo **Prof. Iallen Gábio**. O código usa **TypeScript** em modo estrito, **HTML e CSS** na interface, **Tailwind CSS** para estilos utilitários e **Parcel** para desenvolvimento e compilação.

## Como executar localmente

Para usar o AcademiaFlow na sua máquina, clone o repositório com o Git. Tenha também o Node.js com npm e um navegador moderno.

```bash
git clone https://github.com/riquinkrl/organizador-academico-poo.git
cd organizador-academico-poo
npm install
npm start
```

O `npm install` instala as dependências, incluindo o Parcel. O `npm start` inicia o servidor de desenvolvimento do Parcel e abre a aplicação no navegador. Se precisar abrir a página manualmente, use o endereço exibido no terminal, normalmente `http://localhost:1234`. A página carrega o Tailwind CSS e a fonte Inter de serviços externos.

### Primeiros passos na aplicação

1. No **Dashboard Geral**, explore as quatro disciplinas de exemplo ou clique em **Nova disciplina**.
2. Abra uma disciplina e cadastre uma atividade, um trabalho em grupo ou um lembrete.
3. Marque um passo, registre a entrega de uma etapa ou fixe um lembrete. Volte ao painel geral para acompanhar os indicadores.

> [!TIP]
> Abra **Busca rápida** para pesquisar por título ou descrição em todas as disciplinas. Em uma disciplina, a busca pode ser combinada com um filtro e uma ordem de exibição.

## Funcionalidades

| Na aplicação | O que você pode fazer |
| --- | --- |
| **Painel geral** | Ver os prazos dos próximos sete dias, as atividades em atraso, as pendências por disciplina, os lembretes fixados e as conclusões da semana e do mês. |
| **Disciplinas** | Cadastrar nome, código e professor. Acrescentar sala ou link e horário, se necessário. Consultar o total de atividades e a taxa de conclusão. |
| **Atividades práticas** | Cadastrar e editar descrição, prazo, origem, checklist e link de entrega opcional. Marcar os passos e registrar a conclusão. |
| **Trabalhos em grupo** | Cadastrar e editar trabalhos com prazo, colegas, papel do estudante e responsáveis por etapa. Registrar entregas e acompanhar o progresso da equipe. |
| **Lembretes** | Criar lembretes com etiqueta e data de aviso opcional. Fixar um lembrete também o exibe no painel geral. |
| **Busca e organização** | Buscar por título ou descrição. Na disciplina, filtrar pendências, concluídos ou lembretes fixados e ordenar por prazo, data de cadastro ou origem. |
| **Aparência** | Alternar entre os temas claro e escuro. |

## Arquitetura

A interface recebe as ações do usuário e chama os objetos do domínio. O domínio aplica as regras de negócio. O conversor JSON traduz o estado desses objetos para o formato que o navegador armazena e reconstitui as instâncias ao carregar a aplicação.

| Camada | Responsabilidade |
| --- | --- |
| [Apresentação](src/ui/) | `ui.ts` cuida dos eventos, formulários e telas. `estado-local.ts` lê e grava o estado no navegador. |
| [Contratos](src/contratos/) | Interfaces e tipos definem as operações disponíveis para estudantes, disciplinas e itens acadêmicos. |
| [Domínio](src/dominio/) | Classes implementam validações, cálculos de prazo e progresso, filtros e indicadores. |
| [Persistência](src/persistencia/) | Tipos descrevem o formato JSON. O conversor transforma registros em objetos do domínio e vice-versa. |

### Estrutura de pastas

```text
organizador-academico-poo/
├── .gitignore
├── README.md
├── dados-iniciais.json
├── package.json
├── package-lock.json
├── tsconfig.json
└── src/
    ├── index.html
    ├── contratos/
    │   ├── acoes-atividade.ts
    │   ├── acoes-estudante.ts
    │   ├── acoes-item.ts
    │   ├── acoes-lembre.ts
    │   ├── acoes-trabalho-grupo.ts
    │   ├── acoes-workspace.ts
    │   └── tipos.ts
    ├── dominio/
    │   ├── atividade-academico.ts
    │   ├── estudante.ts
    │   ├── item-academico.ts
    │   ├── lembrete.ts
    │   ├── trabalho-em-grupo.ts
    │   ├── validacao.ts
    │   └── workspace.ts
    ├── persistencia/
    │   ├── conversor-json.ts
    │   └── tipos-json.ts
    └── ui/
        ├── estado-local.ts
        ├── img/
        │   └── favicon.png
        ├── style.css
        └── ui.ts
```

O [`package.json`](package.json) define os comandos e as dependências, o `package-lock.json` registra as versões instaladas e o `tsconfig.json` define as opções de tipagem. O Git ignora as pastas geradas `node_modules/`, `.parcel-cache/` e `dist/`.

### Dados e persistência

Na primeira abertura, a aplicação lê [`dados-iniciais.json`](dados-iniciais.json) e monta um cenário com **quatro disciplinas e doze itens**. As datas do exemplo são fixas, por isso os totais de entregas próximas e atrasadas mudam com o calendário.

As alterações ficam no `localStorage` do navegador, na chave `academiaflow-estudante`. Ao recarregar, o conversor restaura disciplinas e itens com seus IDs, datas e estados. Cada navegador, perfil e endereço da aplicação tem seu próprio armazenamento. A preferência de tema fica na chave `theme`.

<details>
<summary>Como restaurar os dados de exemplo</summary>

Nas ferramentas de desenvolvedor do navegador, abra o armazenamento local do endereço da aplicação, exclua a chave `academiaflow-estudante` e recarregue a página. Isso apaga as alterações salvas naquele endereço.

</details>

## Build

Depois de instalar as dependências, gere a versão estática com o Parcel a partir da raiz do projeto.

```bash
npm run build
```

O Parcel gera a versão estática em `dist/` a partir de `src/index.html`. Use `dist/` como a pasta a servir por HTTP ou como diretório de publicação em hospedagem estática.

## Colaboradores

| Nome |
| --- |
| Enrique Carvalho Alves |
| Anna Nathercia |
| Jasmine Benício |
| Alefe Daniel dos Santos Sousa |
