/* Simulacros con el formato del cuestionario oficial del Cuerpo Administrativo de la Seguridad Social:
   primera parte de 70 preguntas y segunda de 15 sobre supuestos, 120 minutos, cuatro opciones, las preguntas
   en blanco no restan, cada fallo resta un cuarto de acierto y nada se corrige hasta entregar.
   Solo define funciones: las llaman startLevel() y home(), en index.html. */
const SIM_K='carrera-simulacro',SIM_U='carrera-simulacro-ultimo',SIM_PP=5;
const SIMS={
 exam_all:{id:'exam_all',type:'sim',exam:1,n1:70,n2:15,min:120,name:'Examen completo'},
 exam_half:{id:'exam_half',type:'sim',exam:1,n1:35,n2:0,min:50,name:'Medio examen'},
 exam_sup:{id:'exam_sup',type:'sim',exam:1,n1:0,n2:15,min:20,name:'Supuesto práctico'}};
/* Reparto aproximado de 35 preguntas entre los temas dados (para 70 se dobla) */
const SIM_W={g0:2,g1:2,g2:3,g3:2,g4:2,g5:3,g6:3,e1:2,e2:5,e3:3,e4:4,e5:4};
let SIM=null,SIM_T=0;
const simRead=k=>{try{return JSON.parse(localStorage.getItem(k)||'null')}catch(e){return null}};
const simSave=()=>{if(SIM)try{localStorage.setItem(SIM_K,JSON.stringify(SIM))}catch(e){}};
const simDrop=()=>{SIM=null;clearInterval(SIM_T);try{localStorage.removeItem(SIM_K)}catch(e){}};
const simDone=g=>g.ans.filter(v=>v!=null).length;
const simCaso=k=>CASES[k].replace(/^CASO \d+ · (.*?\.)/,'<b>$1</b>');
const simNum=v=>v.toFixed(2).replace('.',',');
const simClock=s=>{const h=Math.floor(s/3600),m=Math.floor(s/60)%60;return (h?h+':'+String(m).padStart(2,'0'):m)+':'+String(s%60).padStart(2,'0')};

/* ---- Elegir las preguntas ---- */
/* Antes las que menos han salido en simulacros anteriores; a igualdad, al azar */
function simLeast(a){const n=S.simN||{};return shuffle(a.slice()).sort((x,y)=>(n[x.id]||0)-(n[y.id]||0))}
/* De un tema: un tercio de examen real, un tercio enrevesadas y el resto del temario, casi todas como «señale la respuesta (in)correcta» */
function simTema(k,n){const all=QQ.filter(x=>temaOf(x).k===k&&x.o.length===4),ofi=simLeast(all.filter(x=>x.pg==='ofi')),enr=simLeast(all.filter(x=>x.pg==='enr')),own=simLeast(all.filter(x=>!isOE(x)));
 const nE=Math.min(enr.length,Math.round(n/3)),nO=Math.min(ofi.length,Math.round((n-nE)/2)),out=[...enr.slice(0,nE),...ofi.slice(0,nO)];
 for(const x of own){if(out.length>=n)break;out.push(!CASES[x.m]&&Math.random()<.65&&examQ(x,QQ,Math.random()<.6?'inc':'cor')||x)}
 return k[0]==='s'?out.sort((x,y)=>all.findIndex(z=>z.id===x.id)-all.findIndex(z=>z.id===y.id)):shuffle(out).slice(0,n)}
/* Un caso completo de 15 preguntas (s7 a s9, el menos visto) y, una de cada cuatro veces, la mezcla de los casos cortos de clase */
function simSupuesto(n){const N=S.simN||{},de=k=>QQ.filter(x=>x.m===k&&x.o.length===4),uso=q=>q.reduce((s,x)=>s+(N[x.id]||0),0)/q.length;
 if(Math.random()<.75)return shuffle(['s7','s8','s9'].map(de)).sort((x,y)=>uso(x)-uso(y))[0].slice(0,n);
 const a=de(shuffle(['s1','s2','s3'])[0]).slice(0,Math.max(8,n-7)),b=simLeast([...de('s5'),...de('s6')]).slice(0,n-a.length);
 return [...a,...b.sort((x,y)=>x.m<y.m?-1:x.m>y.m?1:0)]}
/* Se guarda el texto tal como se ve, con las opciones ya barajadas: así un examen a medias se puede seguir otro día */
function simItem(x,p){let ord=[0,1,2,3];if(!x.fix)ord=shuffle(ord);
 return {id:x.id,p,g:x.trap?1:0,q:qTx(x),o:ord.map(i=>optT(x,i)),a:ord.indexOf(x.a),e:expTx(x,ord),c:CASES[x.m]?x.m:'',s:secOf(x)||'',t:temaOf(x).lab,f:simSrc(x)}}
function simSrc(x){return (x.pg==='ofi'?'🏛️ '+ofiSrc(x):x.pg==='enr'?'🧩 Pregunta enrevesada, al estilo del examen':x.pg==='test'?'⚠️ Pregunta trampa, como las del test del campus':x.pg==='clase'?'🎓 Dato de clase':x.pg?'📖 Libro, pág. '+x.pg:'')}
function simNew(l){let q=[];
 if(l.tk)q=simTema(l.tk,l.n).map(x=>simItem(x,1));
 else{const f=l.n1/35;Object.keys(SIM_W).forEach(k=>{q.push(...simTema(k,Math.round(SIM_W[k]*f)).map(x=>simItem(x,1)))});q.push(...(l.n2?simSupuesto(l.n2):[]).map(x=>simItem(x,2)))}
 S.simN=S.simN||{};q.forEach(z=>{S.simN[z.id]=(S.simN[z.id]||0)+1});save();
 return {v:1,l:{...l,levels:undefined},q,ans:q.map(()=>null),pg:0,left:l.min*60,t:0,rv:window.RV||'path'}}

/* ---- Portada e instrucciones ---- */
function startSim(l){const g=simRead(SIM_K);
 if(g&&g.v===1&&simDone(g)){const same=g.l.id===l.id;
  return simAsk(same?'Tienes este examen a medias':'Tienes otro examen a medias',`«${g.l.name}»: ${simDone(g)} de ${g.q.length} contestadas y te quedan ${simClock(g.left)}.`,[['▶ Seguir por donde ibas','green',()=>simResume(g)],[same?'Empezar uno nuevo':'Dejarlo y empezar este','ghost',()=>{simDrop();simCover(l)}]])}
 simCover(l)}
function simResume(g){SIM=g;window.RV=g.rv||'home';simPage()}
function simCover(l){const n=l.tk?l.n:l.n1+l.n2,two=!l.tk&&l.n1&&l.n2;
 app.innerHTML=`<div class="sim"><div class="smh"><button class="lx" onclick="simBye()" aria-label="Salir">✕</button><b class="smn">Simulacro</b><span></span></div>
 <div class="smp smc"><div class="smk">CUESTIONARIO</div><h1>${l.name}</h1><p class="smr1">${l.tk?TT[l.tk][0]+(l.tk[0]==='g'?' GENERAL':l.tk[0]==='e'?' ESPECÍFICO':'')+' · '+TT[l.tk][1]:'Todos los temas que ya has dado'}</p>
 <ol class="smi"><li>${two?`Consta de <b>${n} preguntas</b>: ${l.n1} en la primera parte y ${l.n2} sobre supuestos prácticos en la segunda.`:`Consta de <b>${n} preguntas</b>.`}</li><li>Tienes <b>${l.min} minutos</b>.${l.min>=120?' Si sales, el reloj se para y puedes seguir otro día.':' Si sales, el reloj se para.'}</li><li>Solo hay <b>una respuesta correcta</b>. Tócala otra vez si quieres dejarla en blanco.</li><li>Cada fallo resta <b>un cuarto</b> de acierto. Las preguntas en blanco no restan.</li><li>No se corrige nada hasta que lo entregues.</li></ol>
 <button class="b3 green" id="smgo">Empezar</button></div></div>`;
 window.scrollTo(0,0);document.getElementById('smgo').onclick=()=>{SFX.tap();SIM=simNew(l);simSave();simPage()}}
function simBye(){const rv=SIM?SIM.rv:window.RV;clearInterval(SIM_T);SIM=null;go(rv||'path')}

/* ---- El cuadernillo ---- */
/* Hojas de 5 preguntas; la segunda parte empieza en hoja nueva */
function simPages(g){const P=[];[1,2].forEach(p=>{const ix=g.q.map((z,i)=>i).filter(i=>g.q[i].p===p);for(let i=0;i<ix.length;i+=SIM_PP)P.push(ix.slice(i,i+SIM_PP))});return P}
const simLab=(g,i)=>g.q[i].p===2?i+1-g.q.filter(z=>z.p===1).length:i+1;
function simPage(){const g=SIM,P=simPages(g),pg=P[g.pg],p2=g.q[pg[0]].p===2,two=g.q.some(z=>z.p===1)&&g.q.some(z=>z.p===2),last=g.pg===P.length-1,cs=pg.map(i=>g.q[i].c).find(Boolean);
 document.body.dataset.bg='';
 app.innerHTML=`<div class="sim"><div class="smh"><button class="lx" onclick="simQuit()" aria-label="Salir">✕</button><b class="smt" id="smt">${simClock(g.left)}</b><button class="smb" onclick="simSheet()">Hoja <b id="smd">${simDone(g)}/${g.q.length}</b></button></div>
 <div class="smp"><div class="smk"><span>${p2?'SEGUNDA PARTE':two?'PRIMERA PARTE':g.l.tk?TT[g.l.tk][0]:'CUESTIONARIO'}</span><span>Página ${g.pg+1} de ${P.length}</span></div>
 ${cs?`<div class="smcs">${simCaso(cs)}</div>`:''}
 ${pg.map(i=>{const z=g.q[i];return `${cs&&!z.c&&pg[pg.indexOf(i)-1]!==undefined&&g.q[i-1].c?'<div class="smsep">Las siguientes no se refieren al supuesto anterior</div>':''}<div class="smq" id="smq${i}"><p><b>${simLab(g,i)}.</b> ${z.q}</p>${z.o.map((o,k)=>`<button class="smo ${g.ans[i]===k?'on':''}" data-i="${i}" data-k="${k}" aria-pressed="${g.ans[i]===k}"><i>${'abcd'[k]}</i><span>${o}</span></button>`).join('')}</div>`}).join('')}
 </div><div class="smf"><button class="b3 ghost" id="smprev" ${g.pg?'':'disabled'}>‹ Anterior</button><button class="b3 ${last?'green':'blue'}" id="smnext">${last?'Entregar':'Siguiente ›'}</button></div></div>`;
 window.scrollTo(0,0);
 app.querySelectorAll('.smo').forEach(b=>b.onclick=()=>{const i=+b.dataset.i,k=+b.dataset.k;g.ans[i]=g.ans[i]===k?null:k;SFX.tap();b.parentNode.querySelectorAll('.smo').forEach(o=>{const on=+o.dataset.k===g.ans[i];o.classList.toggle('on',on);o.setAttribute('aria-pressed',on)});document.getElementById('smd').textContent=simDone(g)+'/'+g.q.length;simSave()});
 document.getElementById('smprev').onclick=()=>simTurn(g.pg-1);
 document.getElementById('smnext').onclick=()=>last?simAskEnd():simTurn(g.pg+1);
 simTick()}
function simTurn(p){SIM.pg=p;SFX.tap();simSave();simPage()}
/* El reloj solo corre con el cuadernillo a la vista */
function simTick(){clearInterval(SIM_T);const me=SIM,col=()=>{const e=document.getElementById('smt');if(e){e.textContent=simClock(me.left);e.classList.toggle('low',me.left<=300)}};col();
 SIM_T=setInterval(()=>{if(SIM!==me||!document.querySelector('.sim')){clearInterval(SIM_T);return}if(document.hidden)return;me.left--;me.t++;col();if(me.left%10===0)simSave();
  if(me.left===600)toastLater('⏳ Quedan 10 minutos');if(me.left<=0){me.left=0;document.querySelectorAll('.modal.sma').forEach(m=>m.remove());simEnd(true)}},1000)}
function simAsk(t,p,bs){const m=document.createElement('div');m.className='modal sma';m.innerHTML=`<div class="mbox"><h3>${t}</h3><p>${p}</p>${bs.map((b,i)=>`<button class="b3 ${b[1]}" data-i="${i}">${b[0]}</button>`).join('')}</div>`;document.body.appendChild(m);
 m.querySelectorAll('button').forEach(b=>b.onclick=()=>{SFX.tap();m.remove();const f=bs[+b.dataset.i][2];if(f)f()});m.addEventListener('click',e=>{if(e.target===m)m.remove()});return m}
function simQuit(){if(!simDone(SIM)){simDrop();return go(window.RV||'path')}
 simAsk('¿Lo dejas para luego?',`Se guardan tus ${simDone(SIM)} respuestas y el reloj se para en ${simClock(SIM.left)}.`,[['Seguir con el examen','blue'],['Guardar y salir','ghost',()=>{simSave();simBye()}]])}
/* Hoja de respuestas: de un vistazo, lo contestado y lo que queda en blanco. Tocar un número lleva a su página */
function simSheet(){const g=SIM,P=simPages(g),grid=p=>`<div class="smg">${g.q.map((z,i)=>z.p===p?`<button data-i="${i}" class="${g.ans[i]!=null?'on':''}"><small>${simLab(g,i)}</small><b>${g.ans[i]!=null?'abcd'[g.ans[i]]:'–'}</b></button>`:'').join('')}</div>`,two=g.q.some(z=>z.p===1)&&g.q.some(z=>z.p===2),bl=g.q.length-simDone(g);
 const m=document.createElement('div');m.className='modal sma';m.innerHTML=`<div class="mbox wide smsh"><h3>Hoja de respuestas</h3><p>${bl?bl+' en blanco':'Todas contestadas'} · quedan ${simClock(g.left)}</p><div class="smgw">${two?'<div class="smgt">Primera parte</div>'+grid(1)+'<div class="smgt">Segunda parte</div>'+grid(2):grid(g.q[0].p)}</div><div class="smf2"><button class="b3 ghost" id="smcl">Volver</button><button class="b3 green" id="smen">Entregar</button></div></div>`;
 document.body.appendChild(m);SFX.tap();const x=()=>m.remove();m.addEventListener('click',e=>{if(e.target===m)x()});m.querySelector('#smcl').onclick=x;m.querySelector('#smen').onclick=()=>{x();simAskEnd()};
 m.querySelectorAll('.smg button').forEach(b=>b.onclick=()=>{const i=+b.dataset.i;x();SIM.pg=P.findIndex(a=>a.includes(i));simSave();simPage();const q=document.getElementById('smq'+i);if(q)window.scrollTo(0,q.getBoundingClientRect().top+scrollY-document.querySelector('.smh').offsetHeight-12)})}
function simAskEnd(){const bl=SIM.q.length-simDone(SIM);simAsk('¿Entregas el examen?',bl?`Dejas ${bl===1?'1 pregunta':bl+' preguntas'} en blanco. No restan, pero tampoco suman.`:'Has contestado todas las preguntas.',[['Seguir repasando','ghost'],['Entregar y corregir','green',()=>simEnd()]])}

/* ---- Corrección ---- */
function simGrade(g,p){const ix=g.q.map((z,i)=>i).filter(i=>!p||g.q[i].p===p),ok=ix.filter(i=>g.ans[i]===g.q[i].a).length,bl=ix.filter(i=>g.ans[i]==null).length,ko=ix.length-ok-bl;return {n:ix.length,ok,bl,ko,r:ix.length?Math.max(0,(ok-ko/4)/ix.length):0}}
function simEnd(time){const g=SIM,l=g.l,G=simGrade(g),G1=simGrade(g,1),G2=simGrade(g,2);clearInterval(SIM_T);
 const news=[];g.q.forEach((z,i)=>{const x=QQ.find(y=>y.id===z.id);if(!x)return;const ok=g.ans[i]===z.a;
  if(ok){const had=S.cards[z.id]||0;S.cards[z.id]=had+1;if(had<2)news.push(x);if(S.wrong[z.id])S.wrong[z.id]--}else S.wrong[z.id]=(S.wrong[z.id]||0)+1;
  if(g.ans[i]!=null&&!z.g)srsUpd(x,ok)});
 let pass,st,extra;
 if(l.tk){const n=G.r*10;st=n>=9?3:n>=8?2:n>=7?1:0;pass=st>0;extra=`<b class="smnt">${simNum(n)} / 10</b>${pass?'':n>=5?'Pasas el 5 del examen oficial, pero aquí el listón está en el 7.':'Para aprobar el simulacro del tema necesitas un 7.'}`}
 else{const a=G1.r*50,b=G2.r*50,both=G1.n&&G2.n;pass=(!G1.n||a>=25)&&(!G2.n||b>=25);const n=both?a+b:(G1.n?a:b)*2;st=!pass?0:n>=80?3:n>=65?2:1;
  extra=`<b class="smnt">${both?simNum(n)+' / 100':simNum(n/2)+' / 50'}</b>${both?`Primera parte: ${simNum(a)} de 50. Segunda parte: ${simNum(b)} de 50. `:''}El mínimo es 25 de 50${both?' en cada parte':''}.`;if(l.id==='exam_all')S.bestExam=Math.max(S.bestExam||0,+(n/10).toFixed(2))}
 S.stars[l.id]=Math.max(S.stars[l.id]||0,st);if(G.ok)mis('ok',G.ok);if(pass)mis('exam');
 extra+=`<br>${G.ok} aciertos, ${G.ko} fallos y ${G.bl} en blanco.${time?' Se acabó el tiempo.':''}`;
 try{localStorage.setItem(SIM_U,JSON.stringify({l:g.l,q:g.q,ans:g.ans,f:Date.now()}))}catch(e){}
 const secs=g.t,rv=g.rv;simDrop();window.RV=rv;L={l:l.tk?findLevel(l.id)||l:l,list:[],log:[]};
 result(pass?'Simulacro aprobado':'Simulacro suspendido',G.ok*(pass?20:3),G.n-G.bl?Math.round(G.ok/(G.n-G.bl)*100)+'%':'0%',simClock(secs),extra,news);
 const nt=[...app.querySelectorAll('.res .note')].pop();if(nt){nt.classList.add('smres');nt.insertAdjacentHTML('afterend',`<button class="b3 white smvc" onclick="simReview()">📄 Nota por ${l.tk?'apartados':'temas'} y corrección</button>`)}}
/* Nota por temas (o por apartados, si el simulacro es de un solo tema), de lo más flojo a lo mejor, con lo que hay que repasar */
function simTemas(g){const G={};g.q.forEach((z,i)=>{const s=z.s?secById(z.s):null,k=g.l.tk?z.s||'':(z.s||z.id).slice(0,2),b=G[k]||(G[k]={n:0,ok:0,bl:0,k,t:g.l.tk?(s?s.s.t:'Otras preguntas'):TT[k][0].replace('TEMA','Tema')+(k[0]==='g'?' general':k[0]==='e'?' específico':''),d:g.l.tk?'':TT[k][1],f:{}});
  b.n++;if(g.ans[i]===z.a)b.ok++;else{if(g.ans[i]==null)b.bl++;if(s)(b.f[z.s]=b.f[z.s]||{t:s.s.t,n:0}).n++}});
 return Object.values(G).sort((a,b)=>a.ok/a.n-b.ok/b.n||b.n-a.n)}
function simTabla(g){return `<p class="snth">${g.l.tk?'Tus aciertos en cada apartado':'Tus aciertos en cada tema'}, de lo más flojo a lo mejor. Toca un apartado para leer sus apuntes.</p>${simTemas(g).map(b=>{const p=Math.round(b.ok/b.n*100),f=Object.entries(b.f).sort((x,y)=>y[1].n-x[1].n);
  return `<div class="snt ${p<50?'ko':p<75?'me':'ok'}"><div class="snt1"><b>${b.t}</b><span>${b.ok} de ${b.n}</span></div>${b.d?`<div class="snt2">${b.d}</div>`:''}<div class="sntb"><i style="width:${p}%"></i></div>${f.length?`<div class="sntf">${f.map(([k,v])=>`<button onclick="apSec('${k}')">📖 ${b.d?v.t:'Repasar'}${v.n>1?` · ${v.n} fallos`:''}</button>`).join('')}</div>`:''}</div>`}).join('')}`}
/* El último examen corregido, pregunta a pregunta, con la explicación */
function simReview(f){const g=simRead(SIM_U);if(!g)return;const st=i=>g.ans[i]==null?'bl':g.ans[i]===g.q[i].a?'ok':'ko',c={ko:0,bl:0,ok:0};g.q.forEach((z,i)=>c[st(i)]++);f=f||'te';
 let m=document.querySelector('.simc');if(!m){m=document.createElement('div');m.className='simc sim';document.body.appendChild(m);document.body.style.overflow='hidden'}
 const ix=g.q.map((z,i)=>i).filter(i=>st(i)===f);let cs='';
 m.innerHTML=`<div class="smh"><button class="lx" id="smx" aria-label="Cerrar">✕</button><b class="smn">Examen corregido</b><span></span></div><div class="smfl">${[['te',g.l.tk?'Por apartados':'Por temas'],['ko','Fallos'],['bl','En blanco'],['ok','Aciertos']].map(([k,t])=>`<button class="${k===f?'on':''}" data-f="${k}">${t}${k==='te'?'':` <b>${c[k]}</b>`}</button>`).join('')}</div>
 <div class="smp"><div class="smk"><span>${g.l.tk?TT[g.l.tk][0]:g.l.name.toUpperCase()}</span><span>${new Date(g.f).toLocaleDateString('es-ES',{day:'numeric',month:'long'})}</span></div>${f==='te'?simTabla(g):ix.map(i=>{const z=g.q[i];let h='';if(z.c&&z.c!==cs)h=`<div class="smcs">${simCaso(z.c)}</div>`;cs=z.c;
  return `${h}<div class="smq cor"><p><b>${simLab(g,i)}.</b> ${z.q}</p>${z.o.map((o,k)=>`<div class="smo ${k===z.a?'good':k===g.ans[i]?'bad':''}"><i>${k===z.a?'✔':k===g.ans[i]?'✕':'abcd'[k]}</i><span>${o}</span></div>`).join('')}<div class="sme">${z.e}${z.f?`<div class="smsr">${z.f}</div>`:''}${z.s?`<button class="apbtn" onclick="apSec('${z.s}')">📖 Repasar este apartado</button>`:''}</div></div>`}).join('')||`<p class="smno">${f==='ko'?'Ningún fallo. ¡Enhorabuena!':f==='bl'?'No dejaste ninguna en blanco.':'Ningún acierto esta vez.'}</p>`}</div>`;
 m.scrollTop=0;m.querySelector('#smx').onclick=()=>{m.remove();document.body.style.overflow=''};m.querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{SFX.tap();simReview(b.dataset.f)})}

/* ---- Tarjeta de la portada ---- */
function simCard(){const g=simRead(SIM_K),me=g&&g.v===1&&simDone(g)?g:null;
 return `<div class="stage bcard simk"><div class="bctx"><h2>Simulacro</h2><div class="sub simsub">Como el cuadernillo del examen: no se corrige hasta que lo entregas</div><div class="sub simsub">Mejor nota: ${S.bestExam!=null?String(S.bestExam).replace('.',','):'—'}</div></div><div class="bcart"><img src="assets/card_sim.png" alt=""></div>
 <div class="simbt">${me?`<button class="b3 white" onclick="window.RV='home';simResume(simRead(SIM_K))">▶ Seguir: ${simDone(me)} de ${me.q.length} hechas</button>`:''}<button class="b3 ${me?'simo':'white'}" onclick="startLevel(SIMS.exam_all)">${me?'':'▶ '}Examen completo<small>70 + 15 preguntas, 120 minutos</small></button><div class="simb2"><button class="b3 simo" onclick="startLevel(SIMS.exam_half)">Medio examen<small>35 preguntas,<br>50 minutos</small></button><button class="b3 simo" onclick="startLevel(SIMS.exam_sup)">Solo supuesto<small>15 preguntas,<br>20 minutos</small></button></div>${simRead(SIM_U)?'<button class="siml" onclick="simReview()">Ver el último corregido</button>':''}</div></div>`}
