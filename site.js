// Mapa facial, pré-avaliação e comparador de resultados
const esc=s=>s.replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
/* ---------- mapa facial + pré-avaliação ---------- */
const areas=new Set();
const legend=document.getElementById('legend');
const pbody=document.getElementById('pbody');
const prog=document.querySelectorAll('.prog i');
const lead={nome:'',tel:''};
const resp={exp:'',periodo:''};
const faceSvg=document.getElementById('faceSvg');
let stage=0;

function toggleZone(name){
  if(areas.has(name)){areas.delete(name)}else{areas.add(name)}
  document.querySelectorAll('.hot').forEach(h=>h.classList.toggle('on',areas.has(h.dataset.area)));
  
  legend.innerHTML=areas.size?`<b>${areas.size}</b> ${areas.size===1?'procedimento selecionado':'procedimentos selecionados'}: ${[...areas].join(', ')}`:'Toque nos pontos para selecionar.';
  if(stage===0)renderStage();
}

document.querySelectorAll('.hot').forEach(h=>{
  const fire=()=>toggleZone(h.dataset.area);
  h.addEventListener('click',fire);
  h.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();fire()}});
});

const perguntas=[
  {key:'exp',t:'Você já fez algum tratamento estético facial?',s:'Isso ajuda a Jéssica a calibrar o protocolo.',opts:['Nunca fiz, seria a primeira vez','Já fiz há algum tempo','Faço com frequência']},
  {key:'periodo',t:'Qual o melhor período para o seu atendimento?',s:'Assim já reservamos um horário que caiba na sua rotina.',opts:['Manhã','Tarde','Fim do dia','Tenho flexibilidade']}
];

function setProg(n){prog.forEach((p,i)=>p.classList.toggle('on',i<=n))}

function renderStage(){
  setProg(stage);
  if(stage===0){
    const n=areas.size;
    pbody.innerHTML=`<h3>Selecione as áreas no mapa</h3>
      <p class="sub">Você pode marcar quantas quiser: não existe resposta certa, só o que te incomoda hoje.</p>
      <div class="recap">${n?[...areas].map(a=>`<i>✓</i>${a}`).join('<br>'):'<span style="opacity:.55">Nenhuma área marcada ainda.</span>'}</div>
      <button class="btn ${n?'cheio':'linha'}" id="go" ${n?'':'disabled style="opacity:.45;cursor:not-allowed"'}>Continuar</button>`;
    if(n)document.getElementById('go').addEventListener('click',()=>{stage=1;renderStage()});
    return;
  }
  if(stage<=2){
    const q=perguntas[stage-1];
    pbody.innerHTML=`<h3>${q.t}</h3><p class="sub">${q.s}</p>
      <div class="opts">${q.opts.map((o,i)=>`<button class="opt" data-i="${i}">${o}</button>`).join('')}</div>
      <button class="back" id="back">Voltar</button>`;
    pbody.querySelectorAll('.opt').forEach(b=>b.addEventListener('click',()=>{
      resp[q.key]=q.opts[b.dataset.i];b.classList.add('sel');
      setTimeout(()=>{stage++;renderStage()},260);
    }));
    document.getElementById('back').addEventListener('click',()=>{stage--;renderStage()});
    return;
  }
  if(stage===3)return renderLead();
  renderFinal();
}

function maskPhone(v){
  const d=v.replace(/\D/g,'').slice(0,11);
  if(d.length<=2)return d.replace(/^(\d{0,2})/,'($1');
  if(d.length<=6)return d.replace(/^(\d{2})(\d{0,4})/,'($1) $2');
  if(d.length<=10)return d.replace(/^(\d{2})(\d{4})(\d{0,4})/,'($1) $2-$3');
  return d.replace(/^(\d{2})(\d{5})(\d{0,4})/,'($1) $2-$3');
}

function renderLead(){
  setProg(3);
  pbody.innerHTML=`<h3>Quase lá, deixe seu contato</h3>
    <p class="sub">Com nome e telefone a Jéssica consegue retornar mesmo se a conversa no WhatsApp se perder.</p>
    <div class="field"><label for="n">Nome completo</label><input id="n" type="text" autocomplete="name" placeholder="Nome e sobrenome" value="${esc(lead.nome)}"></div>
    <div class="field"><label for="t">Telefone / WhatsApp com DDD</label><input id="t" type="tel" inputmode="numeric" autocomplete="tel" placeholder="(11) 90000-0000" value="${lead.tel}"></div>
    <label class="consent"><input type="checkbox" id="ok"><span>Autorizo a Essence Clinic a entrar em contato comigo pelo WhatsApp sobre a minha avaliação.</span></label>
    <p class="err-msg" id="err"></p>
    <button class="btn cheio" id="go">Revisar e enviar para a Jéssica</button>
    <button class="back" id="back">Voltar</button>`;
  const n=document.getElementById('n'),t=document.getElementById('t'),ok=document.getElementById('ok'),err=document.getElementById('err');
  t.addEventListener('input',()=>{t.value=maskPhone(t.value)});
  [n,t].forEach(f=>f.addEventListener('input',()=>{f.classList.remove('err');err.textContent=''}));
  document.getElementById('go').addEventListener('click',()=>{
    const d=t.value.replace(/\D/g,'');
    const nomeOk=n.value.trim().replace(/\s+/g,' ').split(' ').filter(w=>w.length>1).length>=2;
    if(!nomeOk){n.classList.add('err');err.textContent='Informe seu nome completo (nome e sobrenome).';n.focus();return}
    if(d.length<10){t.classList.add('err');err.textContent='Informe um WhatsApp válido com DDD.';t.focus();return}
    if(!ok.checked){err.textContent='Marque a autorização de contato para continuar.';return}
    lead.nome=n.value.trim().replace(/\s+/g,' ');lead.tel=t.value;stage=4;renderStage();
  });
  document.getElementById('back').addEventListener('click',()=>{stage=2;renderStage()});
}

function renderFinal(){
  setProg(3);
  const primeiro=lead.nome.split(' ')[0];
  const msg=`Olá, Jéssica! Fiz o mapa facial no site da Essence Clinic.\n\n• Nome: ${lead.nome}\n• WhatsApp: ${lead.tel}\n• Áreas marcadas: ${[...areas].join(', ')}\n• Experiência: ${resp.exp}\n• Melhor período: ${resp.periodo}\n\nGostaria de agendar minha avaliação personalizada. 😊`;
  const url='https://wa.me/5511956069704?text='+encodeURIComponent(msg);
  pbody.innerHTML=`<h3>Tudo pronto, ${esc(primeiro)}</h3>
    <p class="sub">Envie pelo WhatsApp: a Jéssica já recebe o mapa completo para preparar o seu atendimento.</p>
    <div class="recap">
      <i>✓</i>${esc(lead.nome)}, ${lead.tel}<br>
      <i>✓</i>${[...areas].join(', ')}<br>
      <i>✓</i>${resp.exp}<br>
      <i>✓</i>Preferência: ${resp.periodo}
    </div>
    <a class="btn wa" href="${url}" target="_blank" rel="noopener">Enviar pelo WhatsApp</a>
    <button class="back" id="reset">Refazer o mapa</button>`;
  document.getElementById('reset').addEventListener('click',()=>{
    areas.clear();document.querySelectorAll('.hot.on').forEach(h=>h.classList.remove('on'));
    legend.textContent='Toque nos pontos para selecionar as áreas.';
    lead.nome='';lead.tel='';resp.exp='';resp.periodo='';stage=0;renderStage();
  });
}
renderStage();

/* ---------- antes e depois ---------- */
const comp=document.getElementById('comp'),corte=document.getElementById('corte'),[dep,ant]=comp.querySelectorAll('img');
corte.addEventListener('input',()=>comp.style.setProperty('--pos',corte.value+'%'));
document.querySelectorAll('.casos button').forEach(b=>b.addEventListener('click',()=>{
  document.querySelectorAll('.casos button').forEach(o=>o.setAttribute('aria-pressed',o===b));
  dep.src=`img/caso${b.dataset.c}-depois.jpg`;ant.src=`img/caso${b.dataset.c}-antes.jpg`;
  dep.alt='Depois: '+b.textContent;ant.alt='Antes: '+b.textContent;
  corte.value=50;comp.style.setProperty('--pos','50%');
}));
