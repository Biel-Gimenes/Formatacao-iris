# Formatação Iris

Ferramenta web para formatar tarefas e colar como tabela no Microsoft Teams.

## Acesso online

Depois que o GitHub Pages estiver ativo, acesse:

**https://biel-gimenes.github.io/Formatacao-iris/**

## Como usar

1. Abra a ferramenta no navegador.
2. Cole uma linha no formato compacto ou uma tabela copiada do Excel.
3. Clique em **Formatar**.
4. Clique em **Copiar resultado** e cole no Teams.

## Formatos aceitos

### Linha compacta (sem espaços)

```
TRABBE-ALTERACAO DE FRASE-3:00#21312312
```

### Linha compacta (com espaços)

```
trabbe-alteracao e call de alinhamento -3:00 -#12314
```

### Tabela do Excel

Cole diretamente com as colunas `Cliente/assuntos`, `tempo` e `tarefa`.

## Resultado

A ferramenta gera uma tabela com cabeçalho e formata o texto em Title Case na coluna Cliente/assuntos. Ao copiar, o conteúdo é enviado em HTML para o Teams exibir a tabela formatada.

## Rodar localmente

Abra o arquivo `index.html` no navegador. Não é necessário instalar dependências.
