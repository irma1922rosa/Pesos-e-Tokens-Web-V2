# Pesos e Tokens V2 — completa qualquer texto

Segunda versão do site, ao lado da V1 (que continua existindo sem alterações).
Site 100% estático (HTML/CSS/JavaScript), sem servidor e sem Functions.
O modelo roda no navegador de quem visita. Feito para publicar no
**Cloudflare Pages** a partir do **GitHub**, no plano gratuito.

## O que mudou em relação à V1

- **Completa qualquer texto**, não só histórias: conversa, história, poema,
  e-mail, redação, código HTML/CSS/JavaScript/Python, lista/receita e frase,
  cada um com seu modelinho de domínio (contexto de até 6 tokens) e exemplos
  clicáveis.
- **Modo Tudo junto**: mistura os contextos ligados e tenta perceber o que o
  texto pede. Exemplo: escrever
  `AQUI ESTÁ UM CÓDIGO HTML DE UM RELÓGIO QUE REALMENTE FUNCIONA NO ANDROID:`
  e apertar Completar gera o HTML do relógio.
- **Botões de contexto**: cada domínio tem ativar/desativar próprio. No Tudo
  junto, só os contextos ligados participam; pelo menos um fica ligado.
- **Prévia HTML**: botão que executa o HTML gerado numa iframe isolada
  (`sandbox="allow-scripts"`, sem acesso à página) para ver se funciona.
- **Modelo geral maior**: corpus de ~71 milhões de tokens (V1: ~34 milhões),
  somando Wikiquote, Wikiversidade e Wikisource em português ao corpus da V1.
  Camada Máxima com 98,5 MB de contextos (V1: 48 MB), vocabulário de 65.536.
- Mantém: desenho com rede neural, fonte ativável, dicionário, mini-aulas,
  tema escuro, duas completações ao mesmo tempo, tokens × repetições,
  temperatura e candidatos com porcentagem.

## Camadas do modelo (detecção automática do aparelho)

O site detecta memória aproximada, núcleos, conexão, tela e se é celular, e
escolhe a maior camada que não deve travar. O modelo é dividido em pedaços
pequenos (maior arquivo: ~3,8 MB, bem abaixo do limite de 25 MiB do
Cloudflare Pages) e cada pedaço só baixa quando é usado, com barra de
progresso e cache do navegador. Os modelinhos de domínio são pequenos
(algumas dezenas de KB) e têm variante pequena (Leve/Média) e grande
(Grande/Máxima, contexto de até 6 tokens).

| Camada | Dicionário geral | Tamanho | Contextos (ordem maior) |
|---|---|---|---|
| Leve | 16.000 tokens | ~11,9 MB | 551 mil trigramas |
| Média | 32.000 tokens | ~28,0 MB | 701 mil 4-gramas |
| Grande | 50.000 tokens | ~40,8 MB | 1,22 milhão de 4-gramas |
| Máxima | 65.536 tokens | ~98,5 MB | 3,52 milhões de 4-gramas |

Site total: ~180 MB, ~420 arquivos, maior arquivo ~3,8 MB.

### Botão “Using a powerful model even at the risk of it crashing”

- **Desmarcado** (padrão): automático seguro — a detecção escolhe a camada e
  o seletor manual fica travado.
- **Marcado**: apenas **libera** você para escolher a camada manualmente; o
  site respeita sua escolha e **não rebaixa sozinho** antes de travar. Não
  força a camada máxima sozinho.
- Ao sair do site e entrar de novo, **tudo volta ao normal**: botão
  desmarcado e modelo no automático. Essa preferência não é salva.
- Se o carregamento falhar com a opção marcada, o site mostra o erro e
  oferece voltar ao automático, sem recarregar em loop.

### Botão `Local token model "fixed"`

Correções aplicadas **só no código de geração** — o modelo não foi
reconstruído e nenhum arquivo do modelo mudou (mesmo tamanho de site):

1. **“Limpeza do dataset” em tempo de geração**: antes do sorteio do próximo
   token, candidatos que são extensão de arquivo (`jpg`, `png`, `pdf`…),
   pontuação solta (`;.`, `..`, `?!`…) ou marcação de dicionário
   (`substantivo`, `verbo`, `advérbio`…), além de `nome.extensão`, são
   bloqueados usando o vocabulário/contextos que já existem. Em código o
   filtro não vale (`.jpg`, tags etc. são legítimos).
2. **Penalidade de repetição**: a probabilidade de quem já apareceu nos
   últimos 30 tokens gerados é dividida (penalidade maior a cada repetição e
   se repetiu agorinha), para impedir loops tipo “1 xícara de arroz,
   2 xícaras de farinha”. Em texto a penalidade é forte em palavra de
   conteúdo e leve em palavra de ligação/pontuação; em código é bem leve,
   porque tags e símbolos repetem legitimamente.
3. **Texto acumulado a cada repetição**: no loop “Repetir vezes”, o modelo
   considera todo o texto gerado até o momento como contexto (dentro da
   ordem do n-grama) e o histórico completo para a penalidade — nunca só o
   pedaço novo isolado.

- **Marcado** (padrão): as três correções valem.
- **Desmarcado**: comportamento anterior, para comparar.
- Ao sair e entrar de novo, volta **marcado** (não persiste), seguindo o
  padrão do botão poderoso.

## Como publicar as duas versões (GitHub → Cloudflare Pages)

Forma mais simples e recomendada: **dois projetos no Cloudflare Pages**, um
para cada versão, cada um com seu repositório no GitHub:

1. Crie um repositório novo no GitHub para esta V2 (ex.:
   `pesos-e-tokens-web-v2`), público ou privado.
2. Envie **o conteúdo desta pasta** para o repositório (o `index.html`
   precisa ficar na raiz). Não envie a pasta `.scratch/` (está no
   `.gitignore`).
3. No Cloudflare: **Workers & Pages → Create → Pages → Connect to Git** e
   escolha o repositório.
4. Configuração de build: **Framework preset: None**, **Build command:
   (vazio)**, **Build output directory: `/`** (a raiz).
5. **Save and Deploy**. O site ganha um endereço `*.pages.dev`; cada novo
   envio ao GitHub republica sozinho.
6. Repita o mesmo processo com a pasta da V1
   (`pesos-e-tokens-web`) em outro repositório/projeto, se quiser as duas no
   ar ao mesmo tempo, cada uma com seu endereço.

Alternativa (um repositório só): coloque a V1 na raiz e esta V2 numa pasta
`v2/` do mesmo repositório; a V2 fica em `seu-site.pages.dev/v2/`. Funciona,
mas o repositório fica com os dois modelos somados (~300 MB), então os dois
projetos separados são mais leves de enviar e atualizar.

Limites do plano gratuito respeitados: site estático, ~420 arquivos (limite
20.000), maior arquivo ~3,8 MB (limite 25 MiB), sem Functions.

## Fontes do corpus e atribuições

- Wikinews, Wikivoyage, Wikilivros, Wikiquote, Wikiversidade e Wikisource em
  português — CC BY-SA (dumps de dumps.wikimedia.org).
- Livros em domínio público do Project Gutenberg (Machado de Assis, Eça de
  Queirós, Camilo Castelo Branco e outros), ortografia normalizada.
- Corpus próprio por domínio (conversa, poema, e-mail, redação, lista, frase
  e exemplos de código HTML/CSS/JavaScript/Python escritos para este site) e
  corpus próprio/Wikipédia PT do app Android, com peso maior no treino.

## Limite honesto

O modelo é estatístico (n-gramas com backoff, mistura de contextos): aprendeu
padrões, não entende o mundo, pode perder o fio, escrever frases sem sentido
e gerar código que não funciona de verdade. Não é um LLM. A prévia HTML
existe justamente para você testar o código gerado.

## Ferramentas

- `tools/extract_corpus.py` — extrai texto dos dumps Wikimedia PT.
- `tools/merge_counts.py` — junta as contagens novas com as da V1.
- `tools/gen_corpora.py` — gera os corpora próprios por domínio.
- `tools/build_models.py` — constrói camadas gerais e modelos de domínio.
- `tools/test_site.mjs` — testes locais (`node tools/test_site.mjs`).


## Nota desta cópia de publicação

Nesta cópia, os pedaços binários do modelo estão como texto base64 (arquivos `*.bin.b64`, cerca de 33% maiores) para poderem ser enviados ao GitHub pelo conector, que só aceita texto. O site decodifica no navegador do visitante; o comportamento é o mesmo. O cache de longo prazo em `_headers` continua valendo para `/model/*`.
