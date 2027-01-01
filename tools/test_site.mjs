// Testes locais da V2: node tools/test_site.mjs
import fs from 'fs';
import path from 'path';
import {createRequire} from 'module';
const require = createRequire(import.meta.url);
const app = require('../app.js');
const ROOT = path.join(path.dirname(new URL(import.meta.url).pathname), '..');
let passed = 0, failed = 0;
function ok(cond, name, extra='') {
  if (cond) { passed++; console.log('ok -', name, extra); }
  else { failed++; console.log('FALHOU -', name, extra); }
}
function rng(seed) { let s = seed; return () => { s = (s * 1103515245 + 12345) % 2147483648; return s / 2147483648; }; }

ok(app.chooseTier({mobile:true,memoryGB:1,cores:4,effectiveType:'3g',saveData:false,screenW:360}).tier==='leve','celular fraco -> Leve');
ok(app.chooseTier({mobile:true,memoryGB:4,cores:8,effectiveType:'4g',saveData:false,screenW:400}).tier==='grande','celular medio -> Grande');
ok(app.chooseTier({mobile:false,memoryGB:8,cores:8,effectiveType:'4g',saveData:false,screenW:1920}).tier==='maxima','PC forte -> Maxima');
ok(app.chooseTier({mobile:false,memoryGB:8,cores:8,effectiveType:'4g',saveData:true,screenW:1920}).tier!=='maxima','economia de dados rebaixa');
const prof = {mobile:true,memoryGB:1,cores:4,effectiveType:'3g',saveData:false,screenW:360};
ok(app.resolveTier({manual:'maxima',powerful:false},prof).tier==='leve','desmarcado ignora manual');
const r2 = app.resolveTier({manual:'maxima',powerful:true},prof);
ok(r2.tier==='maxima'&&r2.forced===false&&r2.manualUnlocked===true,'marcado libera manual sem forcar');
ok(app.detectIntent('AQUI ESTÁ UM CÓDIGO HTML DE UM RELÓGIO QUE REALMENTE FUNCIONA NO ANDROID:').mode==='codigo-html','intencao relogio HTML');
ok(app.detectIntent('ESCREVA UM POEMA SOBRE A LUA:').mode==='poema','intencao poema');
ok(app.detectIntent('Assunto: Reunião\n\nPrezada equipe,').mode==='email','intencao email');
ok(app.detectIntent('def somar(a, b):').mode==='codigo-python','intencao python');
ok(app.detectIntent('RECEITA DE BOLO DE CHOCOLATE:').mode==='lista','intencao receita');
ok(app.canDisableContext({a:true,b:true},'a')===true,'pode desligar com outro ligado');
ok(app.canDisableContext({a:true,b:false},'a')===false,'nao pode desligar o ultimo');
ok(app.extractHtml('texto\n<!DOCTYPE html><html></html>').startsWith('<!DOCTYPE'),'extrai HTML p/ previa');
ok(app.extractHtml('sem html aqui')===null,'sem HTML -> null');

const manifest = JSON.parse(fs.readFileSync(path.join(ROOT,'model/manifest.json'),'utf8'));
const shardCache = new Map();
function loadModel(base, info, kind) {
  const vocab = JSON.parse(fs.readFileSync(path.join(ROOT,base,'vocab.json'),'utf8'));
  const uni = fs.readFileSync(path.join(ROOT,base,'unigram.bin'));
  const idmap = new Map(); vocab.forEach((t,i)=>idmap.set(t,i));
  return {base,vocab,idmap,uni,info,kind};
}
function shard(model, order, sh) {
  const key = model.base+'/'+order+'/'+sh;
  if (!shardCache.has(key)) {
    const b = fs.readFileSync(path.join(ROOT,model.base,`o${order}-${sh}.bin`));
    shardCache.set(key, app.parseShardBuf(b.buffer.slice(b.byteOffset, b.byteOffset+b.byteLength)));
  }
  return shardCache.get(key);
}
function candidates(model, tokenStrings) {
  const ids = tokenStrings.map(t=>{
    const k = model.kind==='code'?t:t.toLowerCase();
    return model.idmap.has(k)?model.idmap.get(k):1;
  });
  const orders = model.info.orders;
  for (const order of Object.keys(orders).map(Number).sort((a,b)=>b-a)) {
    if (ids.length<order-1) continue;
    const ctx = ids.slice(-(order-1));
    const sh = shard(model, order, ctx[0]%orders[String(order)].shards);
    const found = app.lookupShard(sh, ctx);
    if (found&&found.length)
      return {order, list:found.map(([id,w])=>[model.vocab[id],w]).filter(([t])=>t!=='<unk>'&&t!=='<s>')};
  }
  const list=[];
  for (let i=2;i<model.vocab.length;i++) if (model.uni[i]>0) list.push([model.vocab[i],Math.pow(2,model.uni[i]/12)]);
  list.sort((a,b)=>b[1]-a[1]);
  return {order:1,list:list.slice(0,120)};
}
const general = loadModel('model/maxima', manifest.general.tiers.maxima, 'text');
function modeModel(id, variant='grande') {
  return loadModel(`model/modes/${id}/${variant}`, manifest.modes[id].variants[variant], manifest.modes[id].kind);
}
function generate(parts, prompt, kind, total, seed=42, temp=0.7, fixed=false, repeats=1) {
  const tokenize = kind==='code'?app.tokenizeCode:app.tokenizeText;
  const detokenize = kind==='code'?app.detokenizeCode:app.detokenizeText;
  let tokens = tokenize(prompt.trim());
  const generated=[]; const usedContexts=new Set();
  const perRepeat = Math.floor(total/repeats);
  let n=0;
  for (let rep=0;rep<repeats;rep++) {
    for (let k=0;k<perRepeat;k++,n++) {
      // texto acumulado: tokens nunca zera entre repetições
      const merged = app.mergeCandidates(parts.map(p=>{
        const c = candidates(p.model, tokens);
        return {context:p.context, weight:p.weight, list:c.list};
      }));
      const {token, probs} = app.pickToken(merged, temp, generated.slice(-8), rng(seed+n),
        {fixed, kind, history:generated});
      const chosen = probs.find(([t])=>t===token);
      if (chosen) chosen[2].forEach(c=>usedContexts.add(c));
      tokens.push(token); generated.push(token);
    }
  }
  return {text:detokenize(tokens), tokens, generated, usedContexts};
}

for (const [mode,prompt] of [['poema','ESCREVA UM POEMA SOBRE A LUA:'],
                             ['email','Assunto: Reunião de amanhã\n\nPrezada equipe,'],
                             ['codigo-python','def somar(a, b):'],
                             ['lista','Receita de bolo de chocolate\n\nIngredientes:']]) {
  const kind = manifest.modes[mode].kind;
  const parts=[{context:mode,weight:6,model:modeModel(mode)}];
  if (kind==='text') parts.push({context:'historia',weight:1,model:general});
  const before = (kind==='code'?app.tokenizeCode:app.tokenizeText)(prompt).length;
  const out = generate(parts, prompt, kind, 90, 7);
  ok(out.tokens.length===before+90, `contagem exata ${mode} (30x3=90)`, `-> ${out.tokens.length-before} tokens`);
  console.log('  exemplo', mode+':', JSON.stringify(out.text.slice(0,180)));
}
{
  const prompt='Era uma vez um menino que morava numa casa';
  const out=generate([{context:'historia',weight:6,model:general}],prompt,'text',30,3);
  ok(out.tokens.length===app.tokenizeText(prompt).length+30,'contagem exata historia');
  console.log('  exemplo historia:', JSON.stringify(out.text.slice(0,200)));
}
{
  const prompt='AQUI ESTÁ UM CÓDIGO HTML DE UM RELÓGIO QUE REALMENTE FUNCIONA NO ANDROID:';
  const out=generate([{context:'codigo-html',weight:6,model:modeModel('codigo-html')}],prompt,'code',220,11,0.35);
  console.log('--- exemplo relogio HTML (220 tokens) ---\n'+out.text+'\n--- fim ---');
  ok(out.text.includes('<!DOCTYPE')||out.text.includes('<html'),'relogio gera HTML');
  ok(app.extractHtml(out.text)!==null,'relogio tem HTML p/ previa');
}
{
  const prompt='ESCREVA UM POEMA SOBRE A LUA:';
  const parts=[{context:'historia',weight:2,model:general},
               {context:'conversa',weight:1,model:modeModel('conversa')}];
  const out=generate(parts,prompt,'text',60,5);
  ok(!out.usedContexts.has('poema'),'contexto poema desligado nao participa', [...out.usedContexts].join(','));
}
{
  const a=generate([{context:'poema',weight:6,model:modeModel('poema')}],'No silêncio da noite eu vejo','text',40,21);
  const b=generate([{context:'codigo-js',weight:6,model:modeModel('codigo-js')}],'function somar(a, b) {','code',40,22);
  ok(a.text!==b.text&&b.text.includes('function'),'duas completacoes independentes');
}
/* ----- Local token model "fixed" ----- */
ok(app.isDirtyToken('jpg',null,'text')===true,'fixed bloqueia extensao jpg');
ok(app.isDirtyToken('png','foto','text')===true,'fixed bloqueia png');
ok(app.isDirtyToken('html','pagina','text')===false,'html como assunto nao bloqueia');
ok(app.isDirtyToken('html','.','text')===true,'nome.html bloqueia');
ok(app.isDirtyToken('substantivo','(','text')===true,'fixed bloqueia (substantivo)');
ok(app.isDirtyToken(';.','palavra','text')===true,'fixed bloqueia pontuacao solta ;.');
ok(app.isDirtyToken('...','palavra','text')===false,'reticencias legitimas ficam');
ok(app.isDirtyToken('jpg','.','code')===false,'em codigo .jpg e legitimo');
ok(app.isDirtyToken('coração',null,'text')===false,'palavra normal passa');
{
  const merged=[['jpg',10,['historia']],['coração',1,['historia']],['substantivo',5,['historia']]];
  const kept=app.filterDirtyCandidates(merged,['foto'],'text').map(([t])=>t);
  ok(kept.length===1&&kept[0]==='coração','filtro remove sujos dos candidatos',kept.join(','));
  const allDirty=app.filterDirtyCandidates([['jpg',1,[]]],[],'text');
  ok(allDirty.length===1,'se todos sujos, nao trava a geracao');
}
ok(app.repetitionPenalty('xícara',[],'text')===0,'sem historico, sem penalidade');
ok(app.repetitionPenalty('xícara',['xícara'],'text')>1.5,'repetiu agorinha: penalidade forte');
ok(app.repetitionPenalty('xícara',['xícara','de','arroz','xícara'],'text')>
   app.repetitionPenalty('xícara',['xícara','de','arroz'],'text'),'repetir mais penaliza mais');
ok(app.repetitionPenalty('de',['de'],'text')<app.repetitionPenalty('xícara',['xícara'],'text'),
   'palavra de ligacao penaliza pouco');
ok(app.repetitionPenalty('div',['div'],'code')<0.5,'em codigo penalidade bem leve');
ok(app.repetitionPenalty('xícara',Array(31).fill('outra').concat(['xícara']),'text')>0,
   'janela olha os ultimos 30 gerados');
{
  // contagem exata com fixed ligado e desligado, com repeticoes acumuladas
  const prompt='Receita de bolo de chocolate\n\nIngredientes:';
  const parts=[{context:'lista',weight:6,model:modeModel('lista')},
               {context:'historia',weight:1,model:general}];
  const before=app.tokenizeText(prompt).length;
  const off=generate(parts,prompt,'text',90,7,0.7,false,3);
  const on=generate(parts,prompt,'text',90,7,0.7,true,3);
  ok(off.tokens.length===before+90,'contagem exata fixed desligado (30x3=90)');
  ok(on.tokens.length===before+90,'contagem exata fixed ligado (30x3=90)');
  console.log('--- receita fixed DESLIGADO ---\n'+off.text+'\n--- receita fixed LIGADO ---\n'+on.text+'\n--- fim ---');
  const countRep=(arr)=>{const c={};let m=0,mt='';for(const t of arr){
    if(!/^[a-zà-öø-ÿ]{3,}$/.test(t)) continue;
    c[t]=(c[t]||0)+1;if(c[t]>m){m=c[t];mt=t;}}return mt+' x'+m;};
  console.log('palavra de conteudo mais repetida: desligado',countRep(off.generated),'| ligado',countRep(on.generated));
  const dirtyOn=on.generated.filter((t,i)=>app.isDirtyToken(t,i?on.generated[i-1]:null,'text'));
  ok(dirtyOn.length===0,'fixed ligado nao gera token sujo',dirtyOn.join(','));
}
{
  // loop forcado: candidato repetido perde para o novo com fixed ligado
  const merged=[['xícara',100,['lista']],['manteiga',10,['lista']]];
  const hist=['1','xícara','de','arroz','2','xícara','de','farinha','3','xícara'];
  let picksOff=0,picksOn=0;
  for(let s=0;s<200;s++){
    if(app.pickToken(merged,0.7,hist.slice(-8),rng(1000+s),{fixed:false,kind:'text',history:hist}).token==='xícara') picksOff++;
    if(app.pickToken(merged,0.7,hist.slice(-8),rng(1000+s),{fixed:true,kind:'text',history:hist}).token==='xícara') picksOn++;
  }
  console.log('loop xicara: escolhida',picksOff,'/200 desligado,',picksOn,'/200 ligado');
  ok(picksOn<picksOff,'penalidade quebra o loop de repeticao');
}
let totalBytes=0, fileCount=0, largest=0, largestName='';
(function walk(dir){
  for (const e of fs.readdirSync(dir,{withFileTypes:true})) {
    if (e.name==='.scratch'||e.name==='.git') continue;
    const p=path.join(dir,e.name);
    if (e.isDirectory()) walk(p);
    else { const s=fs.statSync(p).size; totalBytes+=s; fileCount++;
      if (s>largest){largest=s;largestName=path.relative(ROOT,p);} }
  }
})(ROOT);
console.log(`site: ${(totalBytes/1048576).toFixed(1)} MB, ${fileCount} arquivos, maior ${(largest/1048576).toFixed(2)} MB (${largestName})`);
ok(largest<25*1048576,'nenhum arquivo acima de 25 MiB');
ok(fileCount<20000,'menos de 20.000 arquivos');
for (const [tier,info] of Object.entries(manifest.general.tiers))
  console.log(`camada ${tier}: vocab ${info.vocab}, ${(info.totalBytes/1048576).toFixed(1)} MB, contextos `+
    Object.entries(info.orders).map(([o,v])=>`o${o}:${v.contexts}`).join(' '));
console.log(`\n${passed} passaram, ${failed} falharam`);
process.exit(failed?1:0);
