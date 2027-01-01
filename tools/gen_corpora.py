# Gera corpora proprios (sinteticos, combinatorios) por dominio em .scratch/corpora/
# Inclui documentos com instrucao no inicio ("ESCREVA UM POEMA...:") seguidos do
# texto, para o modo Tudo junto aprender a responder ao pedido.
import os, random
R = random.Random(20261231)
ROOT = os.path.expanduser('~/workspace/pesos-e-tokens-web-v2/')
OUT = ROOT + '.scratch/corpora/'
os.makedirs(OUT, exist_ok=True)
def pick(a): return R.choice(a)
def many(a, n): return [R.choice(a) for _ in range(n)]

NOMES = 'Ana Bruno Carla Diego Elisa Fabio Gabi Hugo Iara Joao Karina Lucas Maria Nicolas Olivia Pedro Rafaela Samuel Tatiana Ugo Vanessa Wagner Yasmin Ze'.split()
LUGARES = ['a praia','a escola','o parque','a biblioteca','o mercado','a praca','o rio','a montanha','o cinema','a feira','o campo','a cidade','a casa da avo','o estadio','a livraria','o museu','a padaria','o jardim']
TEMAS = ['o mar','a lua','o vento','a saudade','o amor','a noite','o rio','a chuva','o sol','a estrela','o coracao','a estrada','o tempo','a infancia','a esperanca','o sonho','a flor','o passaro','a cidade','o silencio']
COISAS = ['um livro','uma bicicleta','um relogio','uma carta','um violao','uma camera','um mapa','uma chave','um caderno','uma lanterna','um guarda-chuva','uma mochila']
COMIDAS = ['arroz','feijao','frango','bolo de chocolate','salada','sopa de legumes','macarrao','pizza','tapioca','brigadeiro','pao de queijo','feijoada','moqueca','lasanha','panqueca']
ASSUNTOS = ['a tecnologia','a educacao','o meio ambiente','a saude','o esporte','a leitura','a amizade','o trabalho','a internet','a musica','o cinema','a ciencia','a historia','a familia','o futuro']
# versoes acentuadas para os textos finais
ACC = {'praca':'praça','avo':'avó','joao':'João','relogio':'relógio','violao':'violão','camera':'câmera','coracao':'coração','infancia':'infância','esperanca':'esperança','passaro':'pássaro','silencio':'silêncio','feijao':'feijão','macarrao':'macarrão','pao':'pão','educacao':'educação','saude':'saúde','historia':'história','familia':'família','musica':'música','ciencia':'ciência','fabio':'Fábio'}
def acc(t):
    for k,v in ACC.items(): t = t.replace(k, v)
    return t

def conversa():
    docs = []
    abert = ['Oi, tudo bem?','Olá! Como você está?','E aí, beleza?','Bom dia! Dormiu bem?','Oi! Quanto tempo!','Olá, posso te fazer uma pergunta?']
    resp = ['Tudo bem, e você?','Estou bem, obrigado por perguntar.','Beleza! E por aí?','Dormi bem, sim. E você?','Quanto tempo mesmo! Senti sua falta.','Claro, pode perguntar.']
    perguntas = [f'Você já foi para {pick(LUGARES)}?', f'O que você achou de {pick(ASSUNTOS)}?',
                 f'Você gosta de {pick(COMIDAS)}?', 'O que você vai fazer no fim de semana?',
                 'Você viu o jogo de ontem?', 'Como está o trabalho?', 'Você aprendeu alguma coisa nova hoje?',
                 f'Quem te ensinou a gostar de {pick(TEMAS)}?', 'Qual é o seu plano para amanhã?']
    respostas = ['Fui sim, e foi muito legal.','Achei interessante, quero saber mais.','Gosto muito, é um dos meus favoritos.',
                 'Vou descansar e talvez passear um pouco.','Vi sim, foi emocionante até o fim.','Está corrido, mas está dando certo.',
                 'Aprendi sim, foi uma descoberta boa.','Foi minha família, desde pequeno.','Amanhã quero acordar cedo e organizar tudo.',
                 'Ainda não sei, mas quero aproveitar o dia.','Sim, e recomendo para todo mundo.','Não muito, prefiro outra coisa.']
    fechos = ['Que bom conversar com você.','Depois a gente se fala mais.','Um abraço e até logo!','Tchau, se cuida!','Até amanhã, então.']
    for _ in range(2600):
        linhas = []
        if R.random() < 0.35:
            linhas.append(pick(['ESCREVA UMA CONVERSA:','CRIE UM DIÁLOGO:','CONVERSA ENTRE DUAS PESSOAS:']))
        a, b = R.sample(NOMES, 2)
        linhas.append(f'{a}: {pick(abert)}')
        linhas.append(f'{b}: {pick(resp)}')
        for _ in range(R.randint(2, 6)):
            linhas.append(f'{a}: {pick(perguntas)}')
            linhas.append(f'{b}: {pick(respostas)}')
            if R.random() < 0.5:
                linhas.append(f'{a}: {pick(["Entendi.","Que legal!","Sério? Me conta mais.","Faz sentido.","Concordo com você.","Nossa, que bom!"])}')
        linhas.append(f'{a}: {pick(fechos)}')
        linhas.append(f'{b}: {pick(fechos)}')
        docs.append(acc('\n'.join(linhas)))
    return docs

def poema():
    docs = []
    fins = ['mar','luar','cantar','sonhar','olhar','vento','momento','pensamento','coração','canção','solidão','manhã','amanhã','jardim','assim','fim','luz','conduz','céu','véu']
    comecos = ['No silêncio da noite eu vejo','Quando o vento passa eu sinto','Sob a luz da lua eu lembro','Na beira do rio eu espero','Com o coração aberto eu sigo','Entre as flores do campo eu sonho','No caminho longo da vida eu busco','Quando a chuva cai eu escuto']
    meios = ['a saudade que mora em mim','um desejo de recomeçar','a esperança de um novo dia','o brilho antigo do seu olhar','uma canção que não quer calar','o perfume doce da manhã','a lembrança do tempo que passou','um segredo guardado no peito']
    for _ in range(2600):
        linhas = []
        tema = pick(TEMAS)
        if R.random() < 0.4:
            linhas.append(pick([f'ESCREVA UM POEMA SOBRE {tema.upper()}:', f'FAÇA UMA POESIA SOBRE {tema.upper()}:', f'POEMA SOBRE {tema.upper()}:']))
            linhas.append('')
        if R.random() < 0.5:
            linhas.append(acc(tema).capitalize())
            linhas.append('')
        for estrofe in range(R.randint(2, 4)):
            for verso in range(4):
                linhas.append(f'{pick(comecos)} {pick(meios)}' if verso % 2 == 0 else
                              f'e o meu peito aprende a {pick(fins)}' if R.random() < 0.5 else
                              f'guardando a luz do {pick(fins)}')
            linhas.append('')
        docs.append(acc('\n'.join(linhas).strip()))
    return docs

def email():
    docs = []
    assuntos = ['Reunião de amanhã','Pedido de informação','Agradecimento','Convite para o evento','Atualização do projeto','Dúvida sobre o prazo','Confirmação de presença','Proposta de parceria']
    abert_f = ['Prezado senhor,','Prezada senhora,','Prezados,','Caro colega,','Prezada equipe,']
    abert_i = ['Oi, tudo bem?','Olá!','Oi, como vai?','E aí, tudo certo?']
    corpos = ['Escrevo para informar que a reunião foi remarcada para a próxima semana, no mesmo horário.',
              'Gostaria de agradecer pela ajuda e pela atenção de sempre.',
              'Segue em anexo o documento solicitado para sua análise.',
              'Confirmo minha presença no evento e agradeço pelo convite.',
              'Poderia me enviar mais informações sobre o prazo de entrega?',
              'O projeto avançou bem e devemos concluir a primeira etapa em breve.',
              'Peço desculpas pelo atraso na resposta e agradeço a compreensão.',
              'Fico à disposição para conversarmos sobre os próximos passos.',
              'A proposta foi aprovada e começaremos na segunda-feira.',
              'Lembro que o prazo final é sexta-feira, então peço que envie até quinta.']
    fechos_f = ['Atenciosamente,','Cordialmente,','Com os melhores cumprimentos,','Agradeço desde já,']
    fechos_i = ['Um abraço,','Até logo,','Valeu!','Beijos,']
    for _ in range(2600):
        formal = R.random() < 0.6
        linhas = []
        if R.random() < 0.35:
            linhas.append(pick(['ESCREVA UM E-MAIL FORMAL:' if formal else 'ESCREVA UM E-MAIL:',
                                'MANDE UM E-MAIL PARA A EQUIPE:', 'E-MAIL:']))
        linhas.append(f'Assunto: {pick(assuntos)}')
        linhas.append('')
        linhas.append(pick(abert_f if formal else abert_i))
        linhas.append('')
        for _ in range(R.randint(1, 3)):
            linhas.append(pick(corpos))
        linhas.append('')
        linhas.append(pick(fechos_f if formal else fechos_i))
        linhas.append(pick(NOMES))
        docs.append(acc('\n'.join(linhas)))
    return docs

def redacao():
    docs = []
    intros = ['Nos dias de hoje, {t} ocupa um lugar importante na vida das pessoas.',
              'Falar sobre {t} é pensar no presente e também no futuro da sociedade.',
              'Desde cedo, aprendemos que {t} faz parte da nossa história.',
              'Em um mundo que muda tão rápido, {t} merece nossa atenção.']
    meios = ['Por um lado, os benefícios são claros: mais oportunidades, mais conhecimento e mais qualidade de vida para todos.',
             'Por outro lado, ainda existem desafios que precisam ser enfrentados com responsabilidade e diálogo.',
             'Além disso, é importante lembrar que cada pessoa pode contribuir um pouco, começando pelas atitudes do dia a dia.',
             'Dados e exemplos do cotidiano mostram que o tema afeta famílias, escolas e comunidades inteiras.',
             'Portanto, investir em informação e em educação é um caminho seguro para melhorar a realidade.']
    fins = ['Em conclusão, {t} deve ser tratado com cuidado, respeito e esperança, para construirmos um futuro melhor.',
            'Dessa forma, conclui-se que {t} é essencial para o bem de todos e merece ser valorizado.',
            'Assim, fica claro que pensar em {t} é pensar no tipo de sociedade que queremos deixar para as próximas gerações.']
    for _ in range(2400):
        tema = pick(ASSUNTOS)
        linhas = []
        if R.random() < 0.4:
            linhas.append(pick([f'ESCREVA UMA REDAÇÃO SOBRE {tema.upper()}:', f'FAÇA UM TEXTO ESCOLAR SOBRE {tema.upper()}:', f'REDAÇÃO: {tema.upper()}']))
            linhas.append('')
        linhas.append(pick(intros).format(t=tema))
        linhas.append('')
        for m in R.sample(meios, R.randint(2, 4)):
            linhas.append(m)
            linhas.append('')
        linhas.append(pick(fins).format(t=tema))
        docs.append(acc('\n'.join(linhas).strip()))
    return docs

def lista():
    docs = []
    ings = ['2 xícaras de farinha de trigo','1 xícara de açúcar','3 ovos','1 colher de fermento','200 ml de leite','100 g de manteiga','1 pitada de sal','2 colheres de chocolate em pó','1 cebola picada','2 dentes de alho','500 g de frango','3 tomates maduros','1 xícara de arroz','2 xícaras de água','queijo ralado a gosto','azeite para refogar']
    passos = ['Misture os ingredientes secos em uma tigela grande.','Bata os ovos com o açúcar até ficar claro.','Adicione o leite aos poucos, mexendo sempre.','Leve ao forno preaquecido por cerca de 40 minutos.','Refogue a cebola e o alho no azeite até dourar.','Cozinhe em fogo baixo, mexendo de vez em quando.','Tempere com sal e prove antes de servir.','Deixe descansar por dez minutos e sirva quente.','Unte a forma com manteiga e farinha.','Desenforme depois de morno e corte em pedaços.']
    compras = ['arroz','feijão','leite','ovos','pão','queijo','frutas','verduras','café','açúcar','farinha','manteiga','sabão','shampoo','papel higiênico','detergente']
    tarefas = ['acordar cedo','fazer exercício','estudar uma hora','organizar o quarto','ligar para a família','comprar mantimentos','revisar as anotações','descansar sem celular','preparar a mochila','regar as plantas']
    for _ in range(2600):
        tipo = R.random()
        linhas = []
        if tipo < 0.45:
            comida = pick(COMIDAS)
            if R.random() < 0.4: linhas.append(pick([f'RECEITA DE {comida.upper()}:', f'COMO FAZER {comida.upper()}:']))
            linhas.append(f'Receita de {comida}')
            linhas.append('')
            linhas.append('Ingredientes:')
            for i in R.sample(ings, R.randint(4, 8)): linhas.append(f'- {i}')
            linhas.append('')
            linhas.append('Modo de preparo:')
            for n, p in enumerate(R.sample(passos, R.randint(3, 6)), 1): linhas.append(f'{n}. {p}')
        elif tipo < 0.75:
            if R.random() < 0.4: linhas.append('LISTA DE COMPRAS:')
            linhas.append('Lista de compras')
            for i in R.sample(compras, R.randint(5, 10)): linhas.append(f'- {i}')
        else:
            if R.random() < 0.4: linhas.append('LISTA DE TAREFAS:')
            linhas.append('Tarefas do dia')
            for i in R.sample(tarefas, R.randint(4, 8)): linhas.append(f'- {i}')
        docs.append(acc('\n'.join(linhas)))
    return docs

def frase():
    docs = []
    for _ in range(1800):
        linhas = []
        if R.random() < 0.3: linhas.append(pick(['COMPLETE A FRASE:','ESCREVA UMA FRASE:','FRASE DO DIA:']))
        linhas.append(pick([
            f'Hoje eu aprendi que {pick(ASSUNTOS)} pode mudar a nossa vida.',
            f'Quem planta {pick(["esperança","amizade","paciencia","coragem"])} colhe {pick(["alegria","paz","confianca","futuro"])}.',
            f'A melhor parte do dia é quando {pick(["o sol nasce","a familia se reune","a musica comeca","o trabalho termina"])}.',
            f'Não desista dos seus sonhos, porque {pick(["cada passo conta","o tempo ajuda","a pratica melhora tudo","voce e capaz"])}.',
            f'Em {pick(LUGARES)}, encontrei {pick(COISAS)} e um motivo para sorrir.',
        ]))
        docs.append(acc('\n'.join(linhas)))
    return docs

# ---------------- codigo ----------------
CORES = ['#7c4dff','#00bfa5','#ff7043','#42a5f5','#66bb6a','#ab47bc','#ffa726','#26c6da','#ef5350','#5c6bc0']
def html_doc():
    titulo = pick(['Relógio Digital','Minha Página','Calculadora','Lista de Tarefas','Contador','Jogo de Adivinhar','Página do Ugo','Conversor','Cronômetro','Agenda'])
    cor = pick(CORES); cor2 = pick(CORES)
    tipo = titulo
    if 'Relógio' in titulo or 'Cronômetro' in titulo:
        corpo = f'''<h1>{titulo}</h1>
<div id="relogio">00:00:00</div>
<p id="data"></p>
<script>
function atualizar() {{
  const agora = new Date();
  const h = String(agora.getHours()).padStart(2, "0");
  const m = String(agora.getMinutes()).padStart(2, "0");
  const s = String(agora.getSeconds()).padStart(2, "0");
  document.getElementById("relogio").textContent = h + ":" + m + ":" + s;
  document.getElementById("data").textContent = agora.toLocaleDateString("pt-BR");
}}
setInterval(atualizar, 1000);
atualizar();
</script>'''
        estilo = f'''body {{ font-family: Arial, sans-serif; text-align: center; background: #111; color: white; }}
#relogio {{ font-size: 64px; color: {cor}; font-weight: bold; }}'''
    elif 'Calculadora' in titulo:
        corpo = '''<h1>Calculadora</h1>
<input id="a" type="number" placeholder="Primeiro número">
<input id="b" type="number" placeholder="Segundo número">
<button onclick="somar()">Somar</button>
<p id="resultado"></p>
<script>
function somar() {
  const a = Number(document.getElementById("a").value);
  const b = Number(document.getElementById("b").value);
  document.getElementById("resultado").textContent = "Resultado: " + (a + b);
}
</script>'''
        estilo = f'body {{ font-family: Arial, sans-serif; text-align: center; }} button {{ background: {cor}; color: white; padding: 10px 20px; border: none; border-radius: 8px; }}'
    elif 'Contador' in titulo:
        corpo = '''<h1>Contador</h1>
<p id="numero">0</p>
<button onclick="mais()">+1</button>
<button onclick="menos()">-1</button>
<script>
let n = 0;
function mais() { n++; mostrar(); }
function menos() { n--; mostrar(); }
function mostrar() { document.getElementById("numero").textContent = n; }
</script>'''
        estilo = f'body {{ font-family: Arial, sans-serif; text-align: center; }} #numero {{ font-size: 56px; color: {cor}; }}'
    elif 'Tarefas' in titulo or 'Agenda' in titulo:
        corpo = '''<h1>Lista de Tarefas</h1>
<input id="tarefa" placeholder="Nova tarefa">
<button onclick="adicionar()">Adicionar</button>
<ul id="lista"></ul>
<script>
function adicionar() {
  const texto = document.getElementById("tarefa").value;
  if (!texto) return;
  const li = document.createElement("li");
  li.textContent = texto;
  document.getElementById("lista").appendChild(li);
  document.getElementById("tarefa").value = "";
}
</script>'''
        estilo = f'body {{ font-family: Arial, sans-serif; margin: 40px; }} h1 {{ color: {cor}; }}'
    else:
        nome = pick(NOMES)
        corpo = f'''<h1>{titulo}</h1>
<p>Olá! Meu nome é {nome} e esta é a minha página.</p>
<p>Aqui eu mostro {pick(["meus projetos","minhas músicas favoritas","fotos da viagem","o que aprendi programando"])}.</p>
<button onclick="alert('Obrigado pela visita!')">Clique aqui</button>'''
        estilo = f'body {{ font-family: Arial, sans-serif; background: {cor2}; color: #222; text-align: center; }} h1 {{ color: {cor}; }}'
    instr = ''
    r = R.random()
    if r < 0.45:
        alvos = {'Relógio Digital':'UM RELÓGIO QUE REALMENTE FUNCIONA NO ANDROID','Cronômetro':'UM CRONÔMETRO QUE FUNCIONA','Calculadora':'UMA CALCULADORA SIMPLES','Contador':'UM CONTADOR COM BOTÕES','Lista de Tarefas':'UMA LISTA DE TAREFAS','Agenda':'UMA AGENDA SIMPLES'}
        alvo = alvos.get(titulo, 'UMA PÁGINA BONITA')
        instr = pick([f'AQUI ESTÁ UM CÓDIGO HTML DE {alvo}:', f'CRIE UM CÓDIGO HTML DE {alvo}:',
                      f'FAÇA UMA PÁGINA HTML DE {alvo.lower()}:', 'CÓDIGO HTML:']) + '\n'
    return instr + f'''<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{titulo}</title>
<style>
{estilo}
</style>
</head>
<body>
{corpo}
</body>
</html>'''

def css_doc():
    cor = pick(CORES); cor2 = pick(CORES)
    seletores = ['body','h1','p','.botao','.card','#menu','a:hover','.container','img','footer']
    regras = []
    for sel in R.sample(seletores, R.randint(4, 7)):
        props = R.sample([
            f'color: {pick(CORES)};', f'background: {pick(CORES)};', f'font-size: {R.randint(14, 40)}px;',
            f'margin: {R.randint(0, 40)}px;', f'padding: {R.randint(4, 32)}px;', 'text-align: center;',
            f'border-radius: {R.randint(4, 24)}px;', 'font-family: Arial, sans-serif;', 'display: flex;',
            'justify-content: center;', 'align-items: center;', f'width: {R.randint(50, 100)}%;',
            'box-shadow: 0 4px 12px rgba(0,0,0,0.2);', 'font-weight: bold;', 'line-height: 1.6;'], R.randint(2, 5))
        regras.append(sel + ' {\n  ' + '\n  '.join(props) + '\n}')
    instr = pick(['AQUI ESTÁ UM CÓDIGO CSS BONITO:','CRIE UM CSS PARA UMA PÁGINA:','CÓDIGO CSS:','']) 
    return (instr + '\n' if instr else '') + '\n\n'.join(regras)

def js_doc():
    nome = pick(['somar','multiplicar','saudar','calcularMedia','contarVogais','maiorNumero','inverterTexto','ehPar'])
    if nome == 'somar':
        corpo = 'function somar(a, b) {\n  return a + b;\n}\nconsole.log(somar(2, 3));'
    elif nome == 'multiplicar':
        corpo = 'function multiplicar(a, b) {\n  return a * b;\n}\nconsole.log(multiplicar(4, 5));'
    elif nome == 'saudar':
        corpo = 'function saudar(nome) {\n  return "Olá, " + nome + "!";\n}\nconsole.log(saudar("Ugo"));'
    elif nome == 'calcularMedia':
        corpo = 'function calcularMedia(numeros) {\n  let soma = 0;\n  for (const n of numeros) soma += n;\n  return soma / numeros.length;\n}\nconsole.log(calcularMedia([7, 8, 9]));'
    elif nome == 'contarVogais':
        corpo = 'function contarVogais(texto) {\n  let total = 0;\n  for (const letra of texto.toLowerCase()) {\n    if ("aeiou".includes(letra)) total++;\n  }\n  return total;\n}\nconsole.log(contarVogais("banana"));'
    elif nome == 'maiorNumero':
        corpo = 'function maiorNumero(lista) {\n  let maior = lista[0];\n  for (const n of lista) {\n    if (n > maior) maior = n;\n  }\n  return maior;\n}\nconsole.log(maiorNumero([3, 9, 5, 12]));'
    elif nome == 'inverterTexto':
        corpo = 'function inverterTexto(texto) {\n  return texto.split("").reverse().join("");\n}\nconsole.log(inverterTexto("tokens"));'
    else:
        corpo = 'function ehPar(numero) {\n  return numero % 2 === 0;\n}\nconsole.log(ehPar(10));\nconsole.log(ehPar(7));'
    if R.random() < 0.4:
        corpo += '\n\nconst numeros = [1, 2, 3, 4, 5];\nfor (const n of numeros) {\n  console.log("Número", n);\n}'
    instr = pick(['AQUI ESTÁ UM CÓDIGO JAVASCRIPT:','CRIE UM CÓDIGO EM JAVASCRIPT:','CÓDIGO JS:',''])
    return (instr + '\n' if instr else '') + corpo

def py_doc():
    tipo = pick(['soma','media','tabuada','saudacao','lista','par','fatorial','contagem'])
    if tipo == 'soma':
        corpo = 'def somar(a, b):\n    return a + b\n\nprint(somar(2, 3))'
    elif tipo == 'media':
        corpo = 'notas = [7, 8, 9, 10]\nmedia = sum(notas) / len(notas)\nprint("A média é", media)'
    elif tipo == 'tabuada':
        n = R.randint(2, 9)
        corpo = f'numero = {n}\nfor i in range(1, 11):\n    print(numero, "x", i, "=", numero * i)'
    elif tipo == 'saudacao':
        corpo = 'nome = input("Qual é o seu nome? ")\nprint("Olá,", nome + "!")'
    elif tipo == 'lista':
        corpo = 'frutas = ["maçã", "banana", "laranja"]\nfor fruta in frutas:\n    print("Eu gosto de", fruta)'
    elif tipo == 'par':
        corpo = 'numero = int(input("Digite um número: "))\nif numero % 2 == 0:\n    print("É par")\nelse:\n    print("É ímpar")'
    elif tipo == 'fatorial':
        corpo = 'def fatorial(n):\n    resultado = 1\n    for i in range(1, n + 1):\n        resultado *= i\n    return resultado\n\nprint(fatorial(5))'
    else:
        corpo = 'for i in range(1, 11):\n    print("Contando:", i)\nprint("Acabou!")'
    instr = pick(['AQUI ESTÁ UM CÓDIGO PYTHON:','CRIE UM PROGRAMA EM PYTHON:','CÓDIGO PYTHON:',''])
    return (instr + '\n' if instr else '') + corpo

GEN = {
    'conversa': conversa, 'poema': poema, 'email': email, 'redacao': redacao,
    'lista': lista, 'frase': frase,
    'codigo-html': lambda: [html_doc() for _ in range(3000)],
    'codigo-css': lambda: [css_doc() for _ in range(2200)],
    'codigo-js': lambda: [js_doc() for _ in range(2600)],
    'codigo-python': lambda: [py_doc() for _ in range(2600)],
}
for name, fn in GEN.items():
    docs = fn()
    with open(OUT + name + '.txt', 'w', encoding='utf-8') as f:
        f.write('\n\n\f\n\n'.join(docs))
    print(name, len(docs), 'docs', sum(len(d) for d in docs), 'chars')
