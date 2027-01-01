'use strict';
/* Pesos e Tokens V2 — completa qualquer texto, tudo no navegador. */
const TIERS=['leve','media','grande','maxima'];
const TIER_LABEL={leve:'Leve',media:'Média',grande:'Grande',maxima:'Máxima'};
const CONTEXTS=[
  {id:'conversa',label:'💬 Conversa',kind:'text'},
  {id:'historia',label:'📖 História (geral)',kind:'text'},
  {id:'poema',label:'🌙 Poema',kind:'text'},
  {id:'email',label:'✉️ E-mail',kind:'text'},
  {id:'redacao',label:'📝 Redação',kind:'text'},
  {id:'codigo-html',label:'🌐 Código HTML',kind:'code'},
  {id:'codigo-css',label:'🎨 Código CSS',kind:'code'},
  {id:'codigo-js',label:'⚙️ Código JavaScript',kind:'code'},
  {id:'codigo-python',label:'🐍 Código Python',kind:'code'},
  {id:'lista',label:'🧾 Lista/Receita',kind:'text'},
  {id:'frase',label:'💡 Frase',kind:'text'},
];
const MODES=[
  {id:'tudo',label:'✨ Tudo junto',info:'Mistura os contextos ligados e tenta perceber o que o seu texto pede: código, poema, e-mail, história… Escreva o pedido ou o começo e aperte Completar.'},
  {id:'conversa',label:'💬 Conversa',info:'Continua um diálogo entre pessoas.'},
  {id:'historia',label:'📖 História',info:'Continua uma história com o modelo geral maior.'},
  {id:'poema',label:'🌙 Poema',info:'Continua versos de poema ou letra de música.'},
  {id:'email',label:'✉️ E-mail',info:'Completa e-mails formais e informais.'},
  {id:'redacao',label:'📝 Redação',info:'Completa redação e texto escolar.'},
  {id:'codigo-html',label:'🌐 HTML',info:'Completa páginas HTML (com CSS e JavaScript dentro). Use a Prévia HTML para ver o resultado.'},
  {id:'codigo-css',label:'🎨 CSS',info:'Completa estilos CSS.'},
  {id:'codigo-js',label:'⚙️ JavaScript',info:'Completa código JavaScript.'},
  {id:'codigo-python',label:'🐍 Python',info:'Completa código Python.'},
  {id:'lista',label:'🧾 Lista/Receita',info:'Completa listas de compras, tarefas e receitas.'},
  {id:'frase',label:'💡 Frase',info:'Completa frases curtas e frases do dia.'},
];
const EXAMPLES={
  tudo:['AQUI ESTÁ UM CÓDIGO HTML DE UM RELÓGIO QUE REALMENTE FUNCIONA NO ANDROID:',
        'ESCREVA UM POEMA SOBRE A LUA:','MANDE UM E-MAIL PARA A EQUIPE:',
        'RECEITA DE BOLO DE CHOCOLATE:','Era uma vez um robô que aprendeu a sonhar'],
  conversa:['Ana: Oi, tudo bem?\nBruno: Tudo bem, e você?','Oi! Você já foi para a praia?'],
  historia:['Era uma vez um menino que morava numa casa','Naquela manhã, a cidade acordou com um barulho'],
  poema:['ESCREVA UM POEMA SOBRE O MAR:','No silêncio da noite eu vejo'],
  email:['Assunto: Reunião de amanhã\n\nPrezada equipe,','Oi, tudo bem?\n\nEscrevo para agradecer'],
  redacao:['ESCREVA UMA REDAÇÃO SOBRE A TECNOLOGIA:','Nos dias de hoje, a educação ocupa'],
  'codigo-html':['AQUI ESTÁ UM CÓDIGO HTML DE UM RELÓGIO QUE REALMENTE FUNCIONA NO ANDROID:','<!DOCTYPE html>\n<html lang="pt-BR">'],
  'codigo-css':['body {\n  font-family: Arial, sans-serif;','.botao {'],
  'codigo-js':['function somar(a, b) {','const numeros = [1, 2, 3, 4, 5];'],
  'codigo-python':['def somar(a, b):','for i in range(1, 11):'],
  lista:['Receita de bolo de chocolate\n\nIngredientes:','Lista de compras\n- arroz\n- feijão'],
  frase:['Hoje eu aprendi que','Não desista dos seus sonhos, porque'],
};

/* ---------- lógica pura (testável) ---------- */
function chooseTier(p){
  const reasons=[]; let score=0;
  if(p.memoryGB!=null){ if(p.memoryGB>=8){score+=3;reasons.push('memória alta ('+p.memoryGB+' GB ou mais)');}
    else if(p.memoryGB>=4){score+=2;reasons.push('memória boa ('+p.memoryGB+' GB)');}
    else if(p.memoryGB>=2){score+=1;reasons.push('memória média ('+p.memoryGB+' GB)');}
    else reasons.push('pouca memória ('+p.memoryGB+' GB)'); }
  else { score+=p.mobile?1:2; reasons.push(p.mobile?'celular sem informar memória':'computador sem informar memória'); }
  if(p.cores!=null){ if(p.cores>=8){score+=2;reasons.push(p.cores+' núcleos');}
    else if(p.cores>=6){score+=1;reasons.push(p.cores+' núcleos');}
    else if(p.cores<=2){score-=1;reasons.push('só '+p.cores+' núcleos');} }
  const conn=p.effectiveType||'';
  if(p.saveData){score-=2;reasons.push('economia de dados ligada');}
  else if(conn==='slow-2g'||conn==='2g'){score-=2;reasons.push('conexão muito lenta ('+conn+')');}
  else if(conn==='3g'){score-=1;reasons.push('conexão 3G');}
  else if(conn==='4g'){score+=1;reasons.push('conexão rápida (4G)');}
  if(p.mobile&&p.screenW&&p.screenW<360){score-=1;reasons.push('tela pequena');}
  const tier=score>=6?'maxima':score>=4?'grande':score>=2?'media':'leve';
  return {tier,score,reasons};
}
function resolveTier(prefs,profile){
  if(!prefs.powerful){
    const c=chooseTier(profile);
    return {tier:c.tier,forced:false,manualUnlocked:false,reasons:c.reasons,score:c.score};
  }
  if(prefs.manual&&prefs.manual!=='auto')
    return {tier:prefs.manual,forced:false,manualUnlocked:true,reasons:['camada escolhida manualmente por você (sem rebaixamento automático)']};
  const c=chooseTier(profile);
  return {tier:c.tier,forced:false,manualUnlocked:true,reasons:c.reasons.concat(['escolha manual liberada']),score:c.score};
}
const TEXT_RE=/[a-zà-öø-ÿ]+(?:[-'][a-zà-öø-ÿ]+)*|\d+(?:[.,]\d+)?|[.!?…]+|[,;:()«»"“”\-—]|\n/g;
function tokenizeText(text){ return (String(text).toLowerCase().match(TEXT_RE)||[]); }
function tokenizeCode(text){
  const lines=String(text).split('\n').map(line=>{
    const stripped=line.replace(/^ +/,'');
    const indent=Math.floor((line.length-stripped.length)/2);
    return '⇥'.repeat(indent)+stripped;
  });
  text=lines.join('\n');
  const re=new RegExp('"[^"\\n]*"|\'[^\'\\n]*\'|<!DOCTYPE|===|!==|==|!=|<=|>=|\\+\\+|--|\\+=|-=|\\*=|=>|<\\/|\\/>|[A-Za-z_À-ÿ][\\wÀ-ÿ-]*|\\d+(?:\\.\\d+)?|\\n|⇥|[^\\s\\w]','g');
  return String(text).match(re)||[];
}
function detokenizeText(tokens){
  let out='';
  for(const t of tokens){
    if(t==='\n'){ out=out.replace(/ +$/,'')+'\n'; continue; }
    if(!out||out.endsWith('\n')) out+=t;
    else if(/^[,.!?…;:%)»”]$/.test(t)) out+=t;
    else if(/^[(\[«“]$/.test(out.slice(-1))) out+=t;
    else out+=' '+t;
  }
  out=out.replace(/(^\s*[a-zà-öø-ÿ])|([.!?…]\s+[a-zà-öø-ÿ])|(\n\s*[a-zà-öø-ÿ])/g,m=>m.toUpperCase());
  return out;
}
function detokenizeCode(tokens){
  let out='';
  for(const t of tokens){
    if(t==='\n'){ out=out.replace(/ +$/,'')+'\n'; continue; }
    if(t==='⇥'){ out+='  '; continue; }
    if(!out||out.endsWith('\n')||out.endsWith('  ')&&/(^|\n) *$/.test(out)) { out+=t; continue; }
    if(/^[;,.\)\]\}:>]$/.test(t)) { out+=t; continue; }
    if(t==='>'&&/<\/?[A-Za-z][^>]*$/.test(out)) { out+=t; continue; }
    if(/^[(\[.<#]$/.test(out.slice(-1))) { out+=t; continue; }
    if(out.endsWith('</')) { out+=t; continue; }
    out+=' '+t;
  }
  return out;
}
function detectIntent(text){
  const t=String(text).toLowerCase();
  const has=(...ws)=>ws.some(w=>t.includes(w));
  if(has('<!doctype','<html','<div','<body','código html','codigo html','página html','pagina html')||(has('html')&&has('código','codigo','página','pagina','relógio','relogio','site')))
    return {mode:'codigo-html',why:'parece pedido de página/código HTML'};
  if(has('código css','codigo css','estilo css')||/^[.#][\w-]+\s*\{/m.test(text)||has('css:'))
    return {mode:'codigo-css',why:'parece pedido de CSS'};
  if(has('javascript','código js','codigo js','function ','console.log','const ','let '))
    return {mode:'codigo-js',why:'parece pedido de JavaScript'};
  if(has('python','def ','print(','import '))
    return {mode:'codigo-python',why:'parece pedido de Python'};
  if(has('código','codigo','programa','relógio','relogio','calculadora','cronômetro','cronometro'))
    return {mode:'codigo-html',why:'parece pedido de código (vou de HTML)'};
  if(has('poema','poesia','verso','letra de música','letra de musica'))
    return {mode:'poema',why:'parece pedido de poema'};
  if(has('e-mail','email','prezado','prezada','assunto:'))
    return {mode:'email',why:'parece e-mail'};
  if(has('redação','redacao','texto escolar','dissertação','dissertacao'))
    return {mode:'redacao',why:'parece redação'};
  if(has('receita','ingredientes','lista de compras','lista de tarefas','modo de preparo'))
    return {mode:'lista',why:'parece lista ou receita'};
  if(has('conversa','diálogo','dialogo')||/^\w+:\s/m.test(text)&&has('oi','olá','ola','tudo bem'))
    return {mode:'conversa',why:'parece conversa'};
  if(has('era uma vez','história','historia','conto'))
    return {mode:'historia',why:'parece história'};
  if(String(text).trim().split(/\s+/).length<=6)
    return {mode:'frase',why:'texto curto, parece frase'};
  return {mode:'historia',why:'sem pista forte, usando o modelo geral'};
}
/* mistura de candidatos de vários contextos: [{context, weight, list:[[token,peso],...]}] */
function mergeCandidates(parts){
  const acc=new Map();
  for(const part of parts){
    if(!part.list||!part.list.length) continue;
    let sum=0; for(const [,w] of part.list) sum+=w;
    if(sum<=0) continue;
    for(const [tok,w] of part.list){
      const cur=acc.get(tok)||{p:0,from:new Set()};
      cur.p+=part.weight*(w/sum); cur.from.add(part.context);
      acc.set(tok,cur);
    }
  }
  return Array.from(acc.entries()).map(([tok,v])=>[tok,v.p,Array.from(v.from)]);
}
/* ---------- correções "fixed" (só código de geração, sem reconstruir o modelo) ---------- */
/* 1) "Limpeza do dataset" em tempo de geração: candidatos que são extensão de
   arquivo, pontuação solta ou marcação de dicionário são bloqueados antes do
   sorteio, usando o vocabulário/contextos que já existem. */
const DIRTY_EXTENSIONS=new Set(['jpg','jpeg','png','gif','svg','webp','bmp','tiff',
  'pdf','mp3','mp4','wav','ogg','zip','rar','exe','dll','doc','docx','xls','xlsx',
  'ppt','pptx','odt','epub','mobi','djvu','webm','avi','mov','mkv','flac','midi',
  'swf','ico','ttf','woff','txt','xml','json','htm','asp','aspx','jsp','mid','cur']);
const FILENAME_EXTENSIONS=new Set([...DIRTY_EXTENSIONS,'html','css','js','php']);
const DICT_MARKERS=new Set(['substantivo','verbo','adjetivo','advérbio','adverbio',
  'pronome','preposição','preposicao','conjunção','conjuncao','interjeição',
  'interjeicao','artigo','numeral','transitivo','intransitivo','etimologia',
  'sinônimo','sinonimo','antônimo','antonimo']);
const STRAY_PUNCT_RE=/^[.!?…;:,]{2,}$/;
function isDirtyToken(token,prevToken,kind){
  if(kind==='code') return false; // em código, .jpg/.png/tags são legítimos
  const t=String(token).toLowerCase();
  if(DIRTY_EXTENSIONS.has(t)||DICT_MARKERS.has(t)||t==='notoc') return true;
  if(STRAY_PUNCT_RE.test(t)&&t!=='...'&&t!=='…') return true;
  if(prevToken==='.'&&FILENAME_EXTENSIONS.has(t)) return true; // nome.extensão
  return false;
}
function filterDirtyCandidates(merged,history,kind){
  const prev=history&&history.length?history[history.length-1]:null;
  const kept=merged.filter(([tok])=>!isDirtyToken(tok,prev,kind));
  return kept.length?kept:merged;
}
/* 2) Penalidade de repetição: divide a probabilidade de quem já apareceu nos
   últimos 30 tokens gerados (no log, subtrai). Texto: forte em palavra de
   conteúdo, leve em palavra de ligação/pontuação. Código: bem leve, porque
   tags e símbolos repetem legitimamente. */
const FUNCTION_WORDS=new Set(['de','a','o','e','que','do','da','em','para','um','uma',
  'os','as','com','é','no','na','por','se','ao','à','dos','das','nos','nas','ou','mas',
  'como','mais','muito','já','eu','você','ele','ela','meu','minha','seu','sua','isso']);
function repetitionPenalty(token,history,kind){
  const window=(history||[]).slice(-30);
  let count=0,lastAt=-1;
  window.forEach((t,i)=>{ if(t===token){count++;lastAt=i;} });
  if(!count) return 0;
  let base;
  if(kind==='code') base=0.18;
  else if(/^[^\wà-öø-ÿ]+$/i.test(token)||FUNCTION_WORDS.has(String(token).toLowerCase())) base=0.35;
  else if(/^\d/.test(token)) base=0.9;
  else base=1.5;
  let penalty=base*(1+0.7*(count-1));
  if(window.length-1-lastAt<5) penalty+=0.5*base; // repetiu agorinha: pesa mais
  return Math.min(penalty,base*3.5);
}
function pickToken(merged,temperature,recent,rng,opts){
  rng=rng||Math.random;
  opts=opts||{};
  const history=opts.history||recent||[];
  if(opts.fixed) merged=filterDirtyCandidates(merged,history,opts.kind);
  const scored=merged.map(([tok,p,from])=>{
    let s=Math.log(p+1e-12)/temperature;
    if(opts.fixed) s-=repetitionPenalty(tok,history,opts.kind);
    else if(recent.includes(tok)) s-=(tok==='-'||tok==='—')?4:1.2;
    return [tok,s,from];
  });
  const max=Math.max(...scored.map(x=>x[1]));
  let sum=0; const probs=scored.map(([tok,s,from])=>{const p=Math.exp(s-max);sum+=p;return[tok,p,from];});
  let r=rng()*sum;
  for(const [tok,p,from] of probs){r-=p; if(r<=0) return {token:tok,probs:probs.map(([t,q,f])=>[t,q/sum,f])};}
  const last=probs[probs.length-1];
  return {token:last[0],probs:probs.map(([t,q,f])=>[t,q/sum,f])};
}
function canDisableContext(enabled,id){
  const on=Object.keys(enabled).filter(k=>enabled[k]);
  return !(on.length===1&&on[0]===id);
}
function extractHtml(text){
  const i=text.search(/<!DOCTYPE|<html/i);
  if(i>=0) return text.slice(i);
  if(/<[a-z][\s\S]*>/i.test(text)) return text;
  return null;
}

function parseShardBuf(buf){
  const dv=new DataView(buf);
  const magic=String.fromCharCode(...new Uint8Array(buf,0,4));
  const order=dv.getUint8(4), entries=dv.getUint32(8,true), trans=dv.getUint32(12,true);
  let off=16, keys=null, ctxIds=null, ctxLen=order-1;
  if(magic==='PTM1'){
    keys=new Float64Array(entries);
    for(let i=0;i<entries;i++) keys[i]=Number(dv.getBigUint64(off+i*8,true));
    off+=entries*8;
  } else if(magic==='PTM2'){
    ctxLen=dv.getUint8(5);
    ctxIds=new Uint16Array(buf.slice(off,off+entries*ctxLen*2));
    off+=entries*ctxLen*2;
  } else throw new Error('Pedaço do modelo inválido');
  const starts=new Uint32Array(buf.slice(off,off+entries*4)); off+=entries*4;
  const cnts=new Uint8Array(buf.slice(off,off+entries)); off+=entries;
  if((entries*4+entries)%2) off+=1;
  const tokens=new Uint16Array(buf.slice(off,off+trans*2)); off+=trans*2;
  const weights=new Uint8Array(buf.slice(off,off+trans));
  return {order,ctxLen,keys,ctxIds,starts,cnts,tokens,weights};
}
function lookupShard(shard,ctxIds){
  let lo=0,hi=(shard.keys?shard.keys.length:shard.starts.length)-1;
  let key=0; if(shard.keys) for(const id of ctxIds) key=key*65536+id;
  while(lo<=hi){const mid=(lo+hi)>>1; let cmp;
    if(shard.keys){ const v=shard.keys[mid]; cmp=v<key?-1:(v>key?1:0); }
    else { cmp=0;
      for(let k=0;k<shard.ctxLen;k++){
        const v=shard.ctxIds[mid*shard.ctxLen+k];
        if(v!==ctxIds[k]){ cmp=v<ctxIds[k]?-1:1; break; }
      }
    }
    if(cmp===0){const s=shard.starts[mid],n=shard.cnts[mid],out=[];
      for(let i=0;i<n;i++) out.push([shard.tokens[s+i],Math.pow(2,shard.weights[s+i]/16)]);
      return out;}
    if(cmp<0) lo=mid+1; else hi=mid-1;}
  return null;
}
if(typeof module!=='undefined'&&module.exports){
  module.exports={chooseTier,resolveTier,tokenizeText,tokenizeCode,detokenizeText,detokenizeCode,
    detectIntent,mergeCandidates,pickToken,canDisableContext,extractHtml,parseShardBuf,lookupShard,
    isDirtyToken,filterDirtyCandidates,repetitionPenalty,TIERS,CONTEXTS,MODES};
}

/* ---------- navegador ---------- */
if(typeof document!=='undefined'){
const $=id=>document.getElementById(id);
const store={get(k,d){try{const v=localStorage.getItem(k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
             set(k,v){try{localStorage.setItem(k,JSON.stringify(v));}catch(e){}}};
let manifest=null, general=null, nn=null, currentTier='leve';
const modelCache=new Map(), shardCache=new Map();
let loadedBytes=0, tierTotalBytes=1;
let currentMode='tudo';
const enabledContexts={}; CONTEXTS.forEach(c=>enabledContexts[c.id]=true);

function profile(){
  const c=navigator.connection||{};
  return {mobile:/Android|iPhone|iPad|Mobile/i.test(navigator.userAgent)||('ontouchstart' in window&&screen.width<820),
    memoryGB:navigator.deviceMemory||null,cores:navigator.hardwareConcurrency||null,
    effectiveType:c.effectiveType||null,downlink:c.downlink||null,saveData:!!c.saveData,
    screenW:screen.width};
}
function fmtMB(b){return (b/1048576).toFixed(1).replace('.',',')+' MB';}
function setProgress(){
  const pct=Math.min(100,Math.round(100*loadedBytes/Math.max(1,tierTotalBytes)));
  $('loadBar').style.width=pct+'%';
  $('loadInfo').textContent='Baixado nesta visita: '+fmtMB(loadedBytes)+' (pedaços sob demanda; o resto só baixa se for usado).';
}
async function fetchBuf(url){
  // Cópia de publicação: os pedaços binários do modelo vão como texto base64
  // (arquivo .bin.b64) e são decodificados aqui, no navegador do visitante.
  const realUrl=url.endsWith('.bin')?url+'.b64':url;
  let r=await fetch(realUrl); let text='';
  if(r.ok){ text=await r.text(); }
  else{ // pedaço grande dividido em .part0, .part1, ... para caber no envio ao GitHub
    for(let i=0;;i++){ const pr=await fetch(realUrl+'.part'+i); if(!pr.ok){ if(i===0) throw new Error('Não consegui baixar '+realUrl+' ('+r.status+')'); break; } text+=await pr.text(); }
  }
  loadedBytes+=text.length; setProgress();
  const clean=text.replace(/\s+/g,'');
  const bin=atob(clean); const bytes=new Uint8Array(bin.length);
  for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
  return bytes.buffer;
}
async function loadShard(model,order,shard){
  const key=model.base+'/'+order+'/'+shard;
  if(shardCache.has(key)) return shardCache.get(key);
  const buf=await fetchBuf(model.base+'/o'+order+'-'+shard+'.bin');
  const parsed=parseShardBuf(buf); shardCache.set(key,parsed); return parsed;
}
async function loadModelAt(base,info,kind){
  if(modelCache.has(base)) return modelCache.get(base);
  const vocab=await (await fetch(base+'/vocab.json')).json();
  loadedBytes+=JSON.stringify(vocab).length; setProgress();
  const uni=new Uint8Array(await fetchBuf(base+'/unigram.bin'));
  const idmap=new Map(); vocab.forEach((t,i)=>idmap.set(t,i));
  const model={base,vocab,idmap,uni,info,kind,bigram:null};
  model.bigram=await loadShard(model,2,0);
  if(info.orders['2']&&info.orders['2'].shards>1) model.bigramShards=info.orders['2'].shards;
  modelCache.set(base,model);
  return model;
}
async function loadGeneral(tier){
  if(!manifest) manifest=await (await fetch('model/manifest.json')).json();
  const info=manifest.general.tiers[tier];
  tierTotalBytes=info.totalBytes; loadedBytes=0; setProgress();
  general=await loadModelAt('model/'+tier,info,'text');
  currentTier=tier;
  return general;
}
async function loadContextModel(ctxId){
  if(ctxId==='historia') return general;
  const variant=(currentTier==='grande'||currentTier==='maxima')?'grande':'pequeno';
  const info=manifest.modes[ctxId].variants[variant];
  return loadModelAt('model/modes/'+ctxId+'/'+variant,info,manifest.modes[ctxId].kind);
}
async function candidatesFor(model,tokenStrings){
  const ids=tokenStrings.map(t=>{
    const key=model.kind==='code'?t:t.toLowerCase();
    return model.idmap.has(key)?model.idmap.get(key):1;
  });
  const orders=model.info.orders;
  const orderList=Object.keys(orders).map(Number).sort((a,b)=>b-a);
  for(const order of orderList){
    if(ids.length<order-1) continue;
    const ctx=ids.slice(-(order-1));
    let shard;
    if(order===2&&!model.bigramShards) shard=model.bigram;
    else shard=await loadShard(model,order,ctx[0]%orders[String(order)].shards);
    const found=lookupShard(shard,ctx);
    if(found&&found.length)
      return {order,list:found.map(([id,w])=>[model.vocab[id],w]).filter(([t])=>t!=='<unk>'&&t!=='<s>')};
  }
  const list=[];
  for(let i=2;i<model.vocab.length;i++) if(model.uni[i]>0) list.push([model.vocab[i],Math.pow(2,model.uni[i]/12)]);
  list.sort((a,b)=>b[1]-a[1]);
  return {order:1,list:list.slice(0,120)};
}
function contextKind(id){ const c=CONTEXTS.find(x=>x.id===id); return c?c.kind:'text'; }
async function planGeneration(mode,text){
  // retorna {kind, parts:[{context,weight}], note}
  const enabled=CONTEXTS.filter(c=>enabledContexts[c.id]).map(c=>c.id);
  if(mode==='tudo'){
    const intent=detectIntent(text);
    const kind=contextKind(intent.mode);
    if(kind==='code'){
      if(enabled.includes(intent.mode))
        return {kind:'code',intent,parts:[{context:intent.mode,weight:6}],
          note:'Tudo junto percebeu: '+intent.why+'.'};
      const otherCode=enabled.find(id=>contextKind(id)==='code');
      if(otherCode) return {kind:'code',intent,parts:[{context:otherCode,weight:6}],
        note:'Tudo junto percebeu: '+intent.why+', mas esse contexto está desligado; usando '+otherCode+'.'};
      return {kind:'text',intent,parts:enabled.map(id=>({context:id,weight:id==='historia'?3:1})),
        note:'Tudo junto percebeu: '+intent.why+', mas os contextos de código estão desligados.'};
    }
    const parts=enabled.filter(id=>contextKind(id)==='text').map(id=>({
      context:id, weight:id===intent.mode?6:(id==='historia'?2:1)}));
    if(!parts.length) parts.push({context:enabled[0],weight:1});
    return {kind:'text',intent,parts,
      note:'Tudo junto percebeu: '+intent.why+'. Misturando: '+parts.map(p=>p.context).join(', ')+'.'};
  }
  // modo individual: so o proprio contexto (+ geral p/ texto se historia ligada)
  if(!enabled.includes(mode))
    return {kind:contextKind(mode),parts:[],note:'O contexto deste modo está desligado nos botões acima. Ligue ele para gerar.'};
  const parts=[{context:mode,weight:6}];
  if(contextKind(mode)==='text'&&mode!=='historia'&&enabled.includes('historia'))
    parts.push({context:'historia',weight:1});
  return {kind:contextKind(mode),parts,note:''};
}
const genState={A:{running:false},B:{running:false}};
async function generate(which){
  if(!general){alert('O modelo ainda está carregando. Espera um pouquinho.');return;}
  const st=genState[which]; if(st.running) return;
  const ta=$('text'+which);
  const plan=await planGeneration(currentMode,ta.value);
  if(!plan.parts.length){ $('cand'+which).textContent=plan.note; return; }
  st.running=true; $('gen'+which).disabled=true; $('stop'+which).disabled=false;
  const perRepeat=Math.max(1,parseInt($('tokCount').value||'60',10));
  const repeats=Math.max(1,parseInt($('tokRepeat').value||'1',10));
  const total=perRepeat*repeats;
  const fixed=$('fixedChk').checked;
  const temperature=Math.max(0.05,parseInt($('temp').value,10)/100);
  const models={};
  try{
    for(const p of plan.parts) models[p.context]=await loadContextModel(p.context);
  }catch(e){ showModelError(e); st.running=false; $('gen'+which).disabled=false; $('stop'+which).disabled=true; return; }
  const tokenize=plan.kind==='code'?tokenizeCode:tokenizeText;
  const detokenize=plan.kind==='code'?detokenizeCode:detokenizeText;
  let tokens=tokenize(ta.value.trim());
  if(!tokens.length) tokens=plan.kind==='code'?['<!DOCTYPE']:['era'];
  const generated=[];
  try{
    /* 3) Texto acumulado a cada repetição: "tokens" guarda o texto inteiro
       (começo + tudo que já foi gerado) e nunca é zerado entre repetições;
       o contexto do n-grama sai dele e, no modo fixed, a penalidade de
       repetição olha o histórico completo dos tokens gerados. */
    let n=0;
    for(let rep=0;rep<repeats&&st.running;rep++){
      for(let k=0;k<perRepeat&&st.running;k++,n++){
        const parts=[];
        let maxOrder=1;
        for(const p of plan.parts){
          const c=await candidatesFor(models[p.context],tokens);
          maxOrder=Math.max(maxOrder,c.order);
          parts.push({context:p.context,weight:p.weight,list:c.list});
        }
        const merged=mergeCandidates(parts);
        const {token,probs}=pickToken(merged,temperature,generated.slice(-8),Math.random,
          {fixed,kind:plan.kind,history:generated});
        tokens.push(token); generated.push(token);
        ta.value=detokenize(tokens);
        ta.scrollTop=ta.scrollHeight;
        const top=probs.slice().sort((a,b)=>b[1]-a[1]).slice(0,4)
          .map(([t,p])=>(t==='\n'?'↵':t)+' '+(p*100).toFixed(0)+'%').join(' · ');
        $('cand'+which).textContent=(plan.note?plan.note+' ':'')+'Token '+(n+1)+' de '+total+
          (repeats>1?' (repetição '+(rep+1)+' de '+repeats+', com o texto acumulado)':'')+
          (fixed?' · fixed ligado':'')+
          ' (contexto de até '+maxOrder+' tokens). Candidatos: '+top;
        await new Promise(r=>setTimeout(r,25));
      }
    }
  }catch(e){ showModelError(e); }
  st.running=false; $('gen'+which).disabled=false; $('stop'+which).disabled=true;
}
function showModelError(e){
  const powerful=$('powerfulChk').checked;
  $('modelError').hidden=false;
  $('modelError').textContent='Deu erro ao carregar/usar o modelo: '+(e&&e.message?e.message:e)+
    (powerful?' A opção de modelo poderoso está marcada; ela pode travar aparelhos fracos.':'');
  $('backAutoBtn').hidden=!powerful;
}
async function applyTier(){
  const prefs={manual:$('tierSel').value,powerful:$('powerfulChk').checked};
  const res=resolveTier(prefs,profile());
  $('powerfulWarn').hidden=!prefs.powerful;
  $('tierSel').disabled=!prefs.powerful;
  $('modelError').hidden=true; $('backAutoBtn').hidden=true;
  try{
    if(!manifest) manifest=await (await fetch('model/manifest.json')).json();
    const info=manifest.general.tiers[res.tier];
    $('tierInfo').innerHTML='Camada escolhida: <strong>'+TIER_LABEL[res.tier]+'</strong> ('+fmtMB(info.totalBytes)+
      ' no total, em pedaços; dicionário geral de '+info.vocab.toLocaleString('pt-BR')+' tokens). Motivo: '+res.reasons.join('; ')+'.';
    await loadGeneral(res.tier);
    $('loadInfo').textContent='Modelo pronto ('+TIER_LABEL[res.tier]+'). Pedaços e contextos baixam sob demanda ao gerar e ficam no cache.';
    renderDict('');
  }catch(e){
    if(prefs.powerful){ showModelError(e); return; }
    const idx=TIERS.indexOf(res.tier);
    if(idx>0){
      $('tierInfo').textContent='A camada '+TIER_LABEL[res.tier]+' falhou; caindo para '+TIER_LABEL[TIERS[idx-1]]+' automaticamente.';
      try{ await loadGeneral(TIERS[idx-1]); renderDict(''); return; }catch(e2){ showModelError(e2); return; }
    }
    showModelError(e);
  }
}
/* ---------- rede neural do desenho ---------- */
async function loadNN(){
  if(nn) return nn;
  const buf=await fetchBuf('model/nn.bin'); const dv=new DataView(buf);
  const dims=[dv.getUint32(4,true),dv.getUint32(8,true),dv.getUint32(12,true),dv.getUint32(16,true)];
  const classes=new TextDecoder().decode(new Uint8Array(buf,20,32)).replace(/\0.*$/,'').split('');
  const scales=[dv.getFloat32(52,true),dv.getFloat32(56,true),dv.getFloat32(60,true)];
  let off=64; const W=[];
  for(let l=0;l<3;l++){const n=dims[l]*dims[l+1];
    const q=new Int8Array(buf.slice(off,off+n)); off+=n;
    const w=new Float32Array(n); for(let i=0;i<n;i++) w[i]=q[i]*scales[l]; W.push(w);}
  const b=[];
  for(let l=0;l<3;l++){b.push(new Float32Array(buf.slice(off,off+dims[l+1]*4)));off+=dims[l+1]*4;}
  nn={dims,classes,W,b,origW:W.map(w=>Float32Array.from(w)),origB:b.map(x=>Float32Array.from(x))};
  const sel=$('teachLabel'); sel.innerHTML='';
  classes.forEach(c=>{const o=document.createElement('option');o.value=c;o.textContent=c;sel.appendChild(o);});
  drawWeights(); return nn;
}
function forward(x){
  const {dims,W,b}=nn; let a=x; const acts=[x];
  for(let l=0;l<3;l++){
    const out=new Float32Array(dims[l+1]);
    for(let j=0;j<dims[l+1];j++){let s=b[l][j];
      for(let i=0;i<dims[l];i++) s+=a[i]*W[l][i*dims[l+1]+j];
      out[j]=l<2?Math.max(0,s):s;}
    acts.push(out); a=out;
  }
  const max=Math.max(...a); let sum=0;
  const p=Array.from(a,v=>{const e=Math.exp(v-max);sum+=e;return e;}).map(v=>v/sum);
  return {acts,probs:p};
}
function canvasInput(){
  const c=$('drawCanvas'),ctx=c.getContext('2d');
  const img=ctx.getImageData(0,0,c.width,c.height).data;
  let x0=1e9,x1=-1,y0=1e9,y1=-1;
  const gray=new Float32Array(c.width*c.height);
  for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++){
    const v=img[(y*c.width+x)*4+3]/255; gray[y*c.width+x]=v;
    if(v>0.25){x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);}}
  const out=new Float32Array(784);
  if(x1<0) return out;
  const w=x1-x0+1,h=y1-y0+1,scale=20/Math.max(w,h);
  const nw=Math.max(1,Math.round(w*scale)),nh=Math.max(1,Math.round(h*scale));
  const ox=Math.floor((28-nw)/2),oy=Math.floor((28-nh)/2);
  for(let y=0;y<nh;y++)for(let x=0;x<nw;x++){
    const sx=x0+Math.floor(x/scale),sy=y0+Math.floor(y/scale);
    out[(oy+y)*28+ox+x]=gray[sy*c.width+sx];
  }
  let tot=0,cx=0,cy=0;
  for(let y=0;y<28;y++)for(let x=0;x<28;x++){const v=out[y*28+x];tot+=v;cx+=v*x;cy+=v*y;}
  if(tot>0){
    const sx=Math.round(13.5-cx/tot),sy=Math.round(13.5-cy/tot);
    const shifted=new Float32Array(784);
    for(let y=0;y<28;y++)for(let x=0;x<28;x++){
      const nx=x+sx,ny=y+sy;
      if(nx>=0&&nx<28&&ny>=0&&ny<28) shifted[ny*28+nx]=out[y*28+x];}
    return shifted;
  }
  return out;
}
async function predict(){
  await loadNN();
  const {probs}=forward(canvasInput());
  const order=probs.map((p,i)=>[p,i]).sort((a,b)=>b[0]-a[0]);
  $('guessChar').textContent=nn.classes[order[0][1]];
  $('guessConf').textContent='('+(order[0][0]*100).toFixed(0)+'% de confiança)';
  $('bars').innerHTML=order.map(([p,i])=>
    '<div class="barRow"><span>'+nn.classes[i]+'</span><div class="barTrack"><div class="barFill" style="width:'+(p*100).toFixed(1)+'%"></div></div><span>'+(p*100).toFixed(1)+'%</span></div>').join('');
}
function drawWeights(){
  if(!nn) return;
  const c=$('weightsCanvas'),ctx=c.getContext('2d');
  const cols=16,rows=8,cellW=c.width/cols,cellH=c.height/rows;
  let max=0; for(let i=0;i<784*128;i++) max=Math.max(max,Math.abs(nn.W[0][i]));
  for(let n=0;n<128;n++){
    const ox=(n%cols)*cellW,oy=Math.floor(n/cols)*cellH;
    for(let y=0;y<28;y++)for(let x=0;x<28;x++){
      const v=nn.W[0][(y*28+x)*nn.dims[1]+n]/max;
      ctx.fillStyle=v>0?'rgba(124,77,255,'+Math.min(1,v)+')':'rgba(255,179,0,'+Math.min(1,-v)+')';
      ctx.fillRect(ox+x*cellW/28,oy+y*cellH/28,cellW/28+0.5,cellH/28+0.5);
    }
  }
}
function setupDraw(){
  const c=$('drawCanvas'),ctx=c.getContext('2d');
  ctx.lineWidth=18;ctx.lineCap='round';ctx.lineJoin='round';ctx.strokeStyle='#221c35';
  let drawing=false,last=null;
  const pos=e=>{const r=c.getBoundingClientRect();
    return [(e.clientX-r.left)*c.width/r.width,(e.clientY-r.top)*c.height/r.height];};
  c.addEventListener('pointerdown',e=>{drawing=true;last=pos(e);c.setPointerCapture(e.pointerId);});
  c.addEventListener('pointermove',e=>{if(!drawing)return;const p=pos(e);
    ctx.beginPath();ctx.moveTo(last[0],last[1]);ctx.lineTo(p[0],p[1]);ctx.stroke();last=p;});
  const end=()=>{if(drawing){drawing=false;predict().catch(showModelError);}};
  c.addEventListener('pointerup',end);c.addEventListener('pointercancel',end);
  $('clearDraw').onclick=()=>{ctx.clearRect(0,0,c.width,c.height);$('guessChar').textContent='?';$('bars').innerHTML='';};
  $('randomWeights').onclick=async()=>{await loadNN();
    for(let l=0;l<3;l++){const s=Math.sqrt(2/nn.dims[l]);
      for(let i=0;i<nn.W[l].length;i++) nn.W[l][i]=(Math.random()*2-1)*s;}
    drawWeights();predict().catch(showModelError);};
  $('restoreWeights').onclick=async()=>{await loadNN();
    nn.W=nn.origW.map(w=>Float32Array.from(w));nn.b=nn.origB.map(x=>Float32Array.from(x));
    drawWeights();predict().catch(showModelError);};
  $('teachBtn').onclick=async()=>{
    await loadNN();
    const label=nn.classes.indexOf($('teachLabel').value);
    const x=canvasInput(); const lr=0.05; let loss=0;
    for(let epoch=0;epoch<30;epoch++){
      const {acts,probs}=forward(x);
      loss=-Math.log(Math.max(1e-9,probs[label]));
      let delta=Float32Array.from(probs); delta[label]-=1;
      for(let l=2;l>=0;l--){
        const prev=acts[l],nextDelta=new Float32Array(nn.dims[l]);
        for(let i=0;i<nn.dims[l];i++){
          let s=0;
          for(let j=0;j<nn.dims[l+1];j++){
            const idx=i*nn.dims[l+1]+j; s+=nn.W[l][idx]*delta[j];
            nn.W[l][idx]-=lr*prev[i]*delta[j];
          }
          nextDelta[i]=l>0&&prev[i]<=0?0:s;
        }
        for(let j=0;j<nn.dims[l+1];j++) nn.b[l][j]-=lr*delta[j];
        delta=nextDelta;
      }
    }
    $('teachInfo').textContent='Treinei com seu desenho de “'+$('teachLabel').value+'”. Perda final: '+loss.toFixed(3)+'. Vale enquanto a página estiver aberta.';
    drawWeights();predict().catch(showModelError);
  };
}
/* ---------- modos, contextos, dicionário, aulas ---------- */
function renderModes(){
  $('modeChips').innerHTML=MODES.map(m=>
    '<button type="button" class="chip'+(m.id===currentMode?' active':'')+'" data-mode="'+m.id+'">'+m.label+'</button>').join('');
  document.querySelectorAll('#modeChips .chip').forEach(btn=>btn.onclick=()=>{
    currentMode=btn.dataset.mode; renderModes();
  });
  const mode=MODES.find(m=>m.id===currentMode);
  $('modeInfo').textContent=mode.info;
  const ex=EXAMPLES[currentMode]||[];
  $('examples').innerHTML='<span class="small">Exemplos:</span>'+ex.map((e,i)=>
    '<button type="button" class="chip" data-ex="'+i+'">'+e.split('\n')[0].slice(0,42)+(e.length>42?'…':'')+'</button>').join('');
  document.querySelectorAll('#examples .chip').forEach(btn=>btn.onclick=()=>{
    $('textA').value=ex[parseInt(btn.dataset.ex,10)];
    $('textA').focus();
  });
  const isCode=currentMode.startsWith('codigo');
  $('textA').classList.toggle('code',isCode);
  $('textB').classList.toggle('code',isCode);
}
function renderContexts(){
  $('contextToggles').innerHTML=CONTEXTS.map(c=>
    '<label class="ctxToggle'+(enabledContexts[c.id]?'':' off')+'"><input type="checkbox" data-ctx="'+c.id+'"'+
    (enabledContexts[c.id]?' checked':'')+'><span>'+c.label+'</span></label>').join('');
  document.querySelectorAll('#contextToggles input').forEach(chk=>chk.onchange=()=>{
    const id=chk.dataset.ctx;
    if(!chk.checked&&!canDisableContext(enabledContexts,id)){
      chk.checked=true;
      $('ctxWarn').hidden=false;
      return;
    }
    $('ctxWarn').hidden=true;
    enabledContexts[id]=chk.checked;
    renderContexts();
  });
}
function renderDict(q){
  const ul=$('dictResults'); if(!general){ul.innerHTML='<li>Carregando o modelo…</li>';return;}
  q=(q||'').toLowerCase().trim();
  const hits=[];
  for(let i=2;i<general.vocab.length&&hits.length<60;i++)
    if(!q||general.vocab[i].includes(q)) hits.push([general.vocab[i],i]);
  ul.innerHTML=hits.map(([t,i])=>'<li><strong>'+t+'</strong> <span class="small">token nº '+i+' de '+general.vocab.length.toLocaleString('pt-BR')+'</span></li>').join('')
    ||'<li>Nada encontrado nesta camada. Tente uma camada maior.</li>';
}
const LESSONS=[
 ['O que mudou na V2?','A V1 completava histórias. A V2 completa qualquer texto: cada domínio (conversa, poema, e-mail, redação, código, lista, frase) tem seu próprio modelinho, e o modo Tudo junto mistura os contextos ligados tentando perceber o que você pediu. O modelo geral também ficou maior, treinado com cerca de 71 milhões de tokens.'],
 ['O que é um token?','Token é um pedacinho de texto: uma palavra, um pedaço de código ou um sinal de pontuação. Modelos de linguagem leem e escrevem token por token. Neste site, cada palavra do dicionário é um token; no código, cada símbolo e palavra-chave também.'],
 ['Como o modelo completa qualquer texto?','Ele olha os últimos tokens, procura nos contextos ligados quais tokens costumam vir depois, mistura as probabilidades com pesos (o domínio percebido pesa mais) e sorteia um. Depois repete, pedacinho por pedacinho.'],
 ['Contextos ligados e desligados','Cada botão de contexto liga ou desliga um domínio. Desligar o poema, por exemplo, tira os versos da mistura do Tudo junto. Pelo menos um contexto precisa ficar ligado.'],
 ['O código gerado funciona?','Às vezes sim, às vezes não. O modelo aprendeu padrões de código, não lógica de verdade. Use a Prévia HTML para testar na hora, isolada do resto da página.'],
 ['O que são pesos?','Pesos são os números que a rede neural ajusta no treino. Na aba Desenhar, cada neurônio tem 784 pesos, um para cada pixel. Peso aleatório = palpite aleatório; peso treinado = padrão aprendido.'],
 ['Temperatura','Controla o sorteio do próximo token: temperatura baixa escolhe quase sempre o mais provável; alta espalha as chances e fica mais criativo e maluco.'],
 ['Local token model "fixed"','Botão de correções só no código de geração, sem reconstruir o modelo: (1) candidatos que são extensão de arquivo (jpg, png…), pontuação solta (;.) ou marcação de dicionário ((substantivo)) são bloqueados antes do sorteio; (2) penalidade de repetição: quem já apareceu nos últimos 30 tokens gerados perde probabilidade, para não entrar em loop tipo “1 xícara de arroz, 2 xícaras de farinha” (em código a penalidade é bem leve, porque tags repetem de verdade); (3) a cada repetição, o modelo lê todo o texto acumulado, não só o pedaço novo. Desmarque para comparar com o comportamento anterior. Ao reentrar no site, volta marcado.'],
 ['Limite honesto','Este modelo estatístico aprendeu padrões em textos em português. Ele não entende o mundo, não sabe fatos, pode perder o fio e gerar código que não funciona. Modelos como o Muse têm bilhões de pesos e atenção; aqui são milhões de contextos contados, rodando no seu navegador.'],
];
function renderLessons(){
  $('lessons').innerHTML=LESSONS.map(([t,b])=>'<div class="lesson"><h3>'+t+'</h3><p>'+b+'</p></div>').join('');
}
function applyFont(){
  const map={system:'system-ui,sans-serif',serif:'Georgia,"Times New Roman",serif',mono:'ui-monospace,Consolas,monospace',
    round:'"Comic Sans MS","Chalkboard SE",system-ui,sans-serif',cursive:'"Segoe Script","Bradley Hand",cursive'};
  document.documentElement.style.setProperty('--story-font',map[$('fontSel').value]||map.system);
  document.documentElement.style.setProperty('--story-size',$('fontSize').value+'px');
  store.set('pt2-font',{f:$('fontSel').value,s:$('fontSize').value});
}
function preview(which){
  const html=extractHtml($('text'+which).value);
  if(!html){alert('Não achei HTML neste texto para mostrar a prévia. Gere um código HTML primeiro.');return;}
  $('previewWrap').hidden=false;
  $('previewFrame').srcdoc=html;
  $('previewWrap').scrollIntoView({behavior:'smooth'});
}
function init(){
  $('tierSel').value='auto';
  $('powerfulChk').checked=false; // nunca persiste
  $('fixedChk').checked=true; // correção ligada por padrão; não persiste
  if(store.get('pt2-dark',false)) document.body.classList.add('dark');
  const font=store.get('pt2-font',null);
  if(font){$('fontSel').value=font.f;$('fontSize').value=font.s;}
  applyFont(); renderLessons(); renderModes(); renderContexts(); setupDraw();
  const saved=store.get('pt2-texts',null);
  if(saved){$('textA').value=saved.a;$('textB').value=saved.b;}
  document.querySelectorAll('.tab').forEach(btn=>btn.onclick=()=>{
    document.querySelectorAll('.tab').forEach(x=>x.classList.toggle('active',x===btn));
    ['complete','draw','dict','lessons'].forEach(t=>$('tab-'+t).hidden=t!==btn.dataset.tab);
    if(btn.dataset.tab==='draw') loadNN().then(drawWeights).catch(showModelError);
  });
  $('themeBtn').onclick=()=>{document.body.classList.toggle('dark');
    store.set('pt2-dark',document.body.classList.contains('dark'));};
  $('fontSel').onchange=applyFont; $('fontSize').oninput=applyFont;
  $('tierSel').onchange=applyTier;
  $('powerfulChk').onchange=applyTier;
  $('backAutoBtn').onclick=()=>{$('powerfulChk').checked=false;$('tierSel').value='auto';applyTier();};
  $('temp').oninput=()=>$('tempVal').textContent=(parseInt($('temp').value,10)/100).toFixed(2).replace('.',',');
  $('genA').onclick=()=>generate('A'); $('genB').onclick=()=>generate('B');
  $('stopA').onclick=()=>genState.A.running=false; $('stopB').onclick=()=>genState.B.running=false;
  $('copyA').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText($('textA').value);
  $('copyB').onclick=()=>navigator.clipboard&&navigator.clipboard.writeText($('textB').value);
  $('previewA').onclick=()=>preview('A'); $('previewB').onclick=()=>preview('B');
  $('closePreview').onclick=()=>{$('previewWrap').hidden=true;$('previewFrame').srcdoc='';};
  $('dictSearch').oninput=e=>renderDict(e.target.value);
  $('saveTexts').onclick=()=>{store.set('pt2-texts',{a:$('textA').value,b:$('textB').value});
    $('saveInfo').textContent='Textos salvos neste navegador.';};
  $('shareTexts').onclick=async()=>{
    const text='Texto A\n'+$('textA').value+'\n\nTexto B\n'+$('textB').value;
    if(navigator.share) await navigator.share({title:'Pesos e Tokens V2',text});
    else if(navigator.clipboard){await navigator.clipboard.writeText(text);$('saveInfo').textContent='Copiado para compartilhar.';}
  };
  $('downloadTexts').onclick=()=>{
    const blob=new Blob(['Texto A\n'+$('textA').value+'\n\nTexto B\n'+$('textB').value],{type:'text/plain'});
    const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='textos-pesos-e-tokens-v2.txt';a.click();
    URL.revokeObjectURL(a.href);
  };
  applyTier();
  loadNN().then(()=>predict()).catch(()=>{});
}
document.addEventListener('DOMContentLoaded',init);
}
