# Contrato — Arquivo do orçamento (JSON)

Formato que "Salvar orçamento" grava e "Abrir orçamento" aceita (FR-050 a FR-054;
research §12). É uma interface pública: arquivos salvos hoje precisam abrir nas versões
futuras do OrçaPro.

## Estrutura (versão 1)

```json
{
  "formato": "orcapro.orcamento",
  "versao": 1,
  "orcamento": {
    "fornecedor": {
      "nome": "Sofia Costa",
      "nomeFantasia": "Sofia Costa · Design & Estratégia",
      "documento": "12.345.678/0001-95",
      "telefone": "(11) 99999-1234",
      "email": "oi@exemplo.test",
      "endereco": "Rua Exemplo, 100\nSão Paulo, SP"
    },
    "cliente": {
      "nome": "Estúdio Aurora",
      "documento": "",
      "telefone": "",
      "email": "contato@exemplo.test",
      "endereco": ""
    },
    "identificacao": {
      "numero": "ORC-2026-001",
      "titulo": "Identidade visual",
      "emissao": "2026-12-06",
      "validadeDias": 15
    },
    "itens": [
      {
        "descricao": "Identidade visual",
        "unidade": "un",
        "quantidade": "1",
        "valorUnitario": "3500.00"
      },
      {
        "descricao": "Templates para redes sociais",
        "unidade": "un",
        "quantidade": "6",
        "valorUnitario": "200.00"
      }
    ],
    "ajustes": {
      "desconto": { "tipo": "percentual", "valor": "5" },
      "despesas": { "descricao": "", "valor": "0.00" }
    },
    "condicoes": {
      "pagamento": "50% na aprovação e 50% na entrega.",
      "prazo": "15 dias úteis após a aprovação.",
      "garantia": "",
      "observacoes": ""
    },
    "personalizacao": {
      "cor": "#C2410C",
      "assinaturaFornecedor": true,
      "aceiteCliente": false,
      "logotipo": null
    }
  }
}
```

## Regras dos campos

- **Textos**: strings, já sem espaços nas pontas; quebras de linha como `\n`; mesmos
  limites e caracteres permitidos do formulário (research §21, §4). Opcionais vazios
  como `""`.
- **Números como texto canônico**, sem ponto flutuante:
  - dinheiro `"3500.00"` (ponto decimal, exatamente 2 casas, sem milhar);
  - quantidade `"2.5"` (ponto decimal, até 3 casas, sem zeros à direita);
  - percentual `"5"` ou `"7.25"` (até 2 casas).
  - Ao abrir, aceitam só esse formato (não as variações de digitação do formulário).
- `validadeDias`: inteiro de 1 a 365.
- `emissao`: `AAAA-MM-DD` válido. O vencimento **não** é gravado (é derivado).
- `desconto.tipo`: `"nenhum"` (com `valor` `""`), `"percentual"` ou `"fixo"`. Só o tipo
  escolhido é gravado.
- `itens`: de 0 a 100 (0 só num rascunho), sem itens vazios; a ordem é a do documento.
  Sem `id` (gerado de novo ao abrir).
- `cor`: exatamente `#RRGGBB`, aceita pela regra de contraste (research §15).
- `logotipo`: `null` ou string `data:image/png;base64,…` de um PNG ≤ 800 px no lado maior.
- **Codificação**: UTF-8, JSON com indentação de 2 espaços (legível e editável), chaves
  na ordem acima.

## Salvar

- Permitido com o orçamento incompleto (rascunho): campos vazios saem como `""`, lista
  de itens pode sair vazia (`[]`) e `nome` obrigatório vazio é aceito no arquivo.
  Campos preenchidos com formato inválido bloqueiam o salvamento, com a indicação no
  campo (FR-034).
- Nome do arquivo: `orcamento-<número>.json` (número reduzido a `[A-Za-z0-9_-]`, até 40
  caracteres) ou `orcamento-<emissão>.json`.

> Por isso, ao **abrir**, os obrigatórios podem estar vazios: o orçamento aberto é
> validado para o PDF só quando a pessoa pedir o PDF, como se tivesse digitado.

## Abrir: ordem de verificação

O arquivo é recusado inteiro na primeira falha, com a mensagem única de FR-053, e a tela
não muda:

1. Tamanho > 4 MB (antes de ler).
2. Conteúdo que não é JSON válido em UTF-8.
3. Raiz que não é objeto, `formato` diferente de `"orcapro.orcamento"`.
4. `versao` que não é inteiro conhecido. Versão maior que a do app: mensagem específica
   "Este arquivo foi salvo por uma versão mais nova do OrçaPro. Recarregue a página e
   tente de novo." (E26).
5. Qualquer grupo ou campo obrigatório do formato ausente, com tipo errado, fora do
   formato canônico, acima do limite ou com caractere não suportado (E27, E28). Chaves
   desconhecidas são ignoradas.
6. Logotipo que não passa pela verificação de imagem (assinatura PNG, dimensões,
   decodificação, redesenho) (E29).
7. Confirmação de substituição, se houver alterações não salvas (FR-052).

Leitura defensiva: o estado novo é construído campo a campo a partir de uma lista
conhecida de chaves; nenhum objeto do arquivo é espalhado ou mesclado no estado
(protege contra `__proto__`/`constructor`). Nenhum valor é interpretado como HTML, CSS
ou código.

## Compatibilidade

- Mudanças que só acrescentam campos opcionais mantêm `versao: 1` (chaves desconhecidas
  já são ignoradas).
- Mudança de significado ou formato de um campo existente cria `versao: 2`, e o app
  passa a converter a versão 1 ao abrir. A conversão tem teste com arquivo da versão 1
  guardado em `e2e/fixtures/`.

## Fixtures de teste

`e2e/fixtures/orcamentos/`: `valido-completo.json`, `valido-rascunho.json`,
`valido-com-logotipo.json`, `invalido-nao-json.txt`, `invalido-formato.json`,
`invalido-versao-futura.json`, `invalido-numero.json`, `invalido-cor.json`,
`invalido-limite.json`, `invalido-caractere.json`, `invalido-logotipo.json`,
`invalido-grande.json` (gerado no teste, > 4 MB), `prototipo.json` (chave `__proto__`).
