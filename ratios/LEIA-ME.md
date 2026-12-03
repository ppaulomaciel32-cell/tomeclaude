# Ratios (preços) do New API

Estes arquivos definem quanto o New API desconta do saldo do cliente a cada chamada.
Os valores seguem os **preços oficiais da Anthropic** (dezembro de 2026).

## Onde colar

Painel do New API (login de administrador) → **Configurações → Ratios / 倍率**:

| Arquivo | Campo no painel |
|---|---|
| `model-ratio.json` | Model Ratio (preço da entrada) |
| `completion-ratio.json` | Completion Ratio (quantas vezes a saída custa mais que a entrada) |
| `group-ratio.json` | Group Ratio (sua margem) |

Se o painel já tiver outros modelos nesses campos, **acrescente** as linhas em vez de apagar o que existe.

> Os modelos novos (Fable 5.2, Opus 5.5, Sonnet 5.5, Haiku 5.5) **não vêm cadastrados** no New API.
> Sem estes valores ele pode cobrar errado, por exemplo a saída pelo preço da entrada, e você perde dinheiro.

## Como os números são calculados

No New API, **ratio 1 = US$ 2 por milhão de tokens de entrada**, e **US$ 1 = 500.000 de saldo interno**.

| Modelo | Entrada (US$/M) | Saída (US$/M) | Model Ratio | Completion Ratio |
|---|---|---|---|---|
| claude-fable-5-2 | 8,00 | 40,00 | 4 | 5 |
| claude-opus-5-5 | 4,00 | 20,00 | 2 | 5 |
| claude-opus-4-6 | 5,00 | 25,00 | 2,5 | 5 |
| claude-sonnet-5-5 | 2,00 | 10,00 | 1 | 5 |
| claude-haiku-5-5 | 0,10 | 0,50 | 0,05 | 5 |

- Model Ratio = preço de entrada ÷ 2
- Completion Ratio = preço de saída ÷ preço de entrada
- Group Ratio `1.3` = o cliente paga 30% acima do custo. Mude para `1.2`, `1.5` etc. conforme sua margem.

Quando a Anthropic mudar preços, atualize esta tabela e os JSONs.

## Margem na prática

O painel de pedidos (`painel/`) converte o valor pago em reais para saldo em dólar pela `COTACAO_DOLAR`.
Exemplo: pacote de R$ 150, dólar a R$ 5,50 → US$ 27,27 de saldo. Com Group Ratio 1.3, o cliente consome
cerca de US$ 21 de custo real na Anthropic, e a diferença (~US$ 6, ~R$ 34) é a margem bruta, antes de impostos e taxas.

Atualize `COTACAO_DOLAR` no `.env` quando o dólar subir, senão a margem encolhe.

## Modelo econômico (opcional, transparente)

Se quiser oferecer uma opção mais barata, ofereça o **Haiku 5.5 com o nome dele**, ou crie um nome próprio
como `tomeclaude-economico` que o cliente escolhe sabendo que é o Haiku, com o mesmo ratio do Haiku.
Mantenha o **redirecionamento de modelo vazio** nos canais: o modelo que o cliente pede é o que ele recebe e o que aparece no log.
