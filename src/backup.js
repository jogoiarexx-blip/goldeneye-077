// Só dados de campanha. Nenhuma configuração do aparelho ou de outros jogos.
(()=>{
  'use strict';
  const el=name=>document.getElementById('backup-'+name);
  const limit=8*1024*1024, game='goldeneye-077', version=1;
  const rules=new Map(), ids=Object.keys(MISSIONS_DATA);
  const object=x=>x!==null&&typeof x==='object'&&!Array.isArray(x);
  const check=x=>{if(!x)throw Error('Arquivo incompatível ou danificado.')};
  const decode=s=>JSON.parse(s,(key,v)=>{
    check(!['__proto__','constructor','prototype'].includes(key));
    check(typeof v!=='string'||!/[<>]/.test(v));
    return v;
  });
  for(const id of ids){
    rules.set('ge007_'+id+'_unlocked',v=>v==='1');
    rules.set('ge077_relay_'+id,v=>v==='1');
    for(const difficulty of Object.keys(MISSIONS_DATA[id].difficulties)){
      const g={currentMissionId:id,difficulty};
      rules.set('ge007_'+id+'_best_'+difficulty,v=>CampaignProgress.seconds(v)!==null);
      for(const k of CheckpointFiles.list(g))rules.set(k,v=>object(decode(v))&&CheckpointFiles.valid(g,v));
    }
  }
  rules.set('ge077_awards',v=>{
    const x=decode(v);
    return object(x)&&Object.entries(x).every(([id,m])=>ids.includes(id)&&Number.isInteger(m)&&m>=0&&m<=7);
  });
  rules.set('ge007_resume',v=>{
    const x=decode(v);
    return ids.includes(x.id)&&Object.keys(MISSIONS_DATA[x.id].difficulties).includes(x.difficulty);
  });
  function valid(k,v){
    try{return typeof v==='string'&&rules.has(k)&&rules.get(k)(v)}catch{return false}
  }
  function snapshot(){
    const entries={};
    let skipped=0;
    for(const k of rules.keys()){
      const v=CheckpointFiles.get(k);
      if(valid(k,v))entries[k]=v;
      else if(v!==null)skipped++;
    }
    return {entries,skipped};
  }
  function summary(entries){
    const keys=Object.keys(entries);
    const medals=Object.values(JSON.parse(entries.ge077_awards||'{}')).reduce((n,v)=>n+[1,2,4].filter(b=>b&v).length,0);
    return [keys.filter(k=>k.startsWith('ge077_cp3_')).length+' pontos de retorno',
      keys.filter(k=>k.includes('_best_')).length+' recordes',medals+' medalhas',
      keys.filter(k=>k.startsWith('ge077_relay_')).length+' sinais'].join(' · ');
  }
  function combine(entries){
    if(CheckpointFiles.temporary())throw Error('Há dados temporários. Baixe uma cópia antes de recarregar e importar.');
    const changes=[];
    for(const [k,v] of Object.entries(entries)){
      const old=localStorage.getItem(k);
      let next=v;
      if(valid(k,old)){
        if(k==='ge077_awards'){
          const awards=JSON.parse(old);
          for(const [id,m] of Object.entries(JSON.parse(v)))awards[id]=(awards[id]||0)|m;
          next=JSON.stringify(awards);
        }else if(!k.includes('_best_')||CampaignProgress.seconds(old)<=CampaignProgress.seconds(v))continue;
      }
      if(old!==next)changes.push([k,old,next]);
    }
    let i=0;
    try{
      for(const [k,,next] of changes){localStorage.setItem(k,next);i++}
    }catch{
      while(i){
        const [k,old]=changes[--i];
        if(old===null)localStorage.removeItem(k);
        else localStorage.setItem(k,old);
      }
      throw Error('Não foi possível salvar. Verifique o espaço livre.');
    }
    return changes.length;
  }
  let pending=null,ticket=0;
  function reset(msg=''){
    ticket++;pending=null;el('confirm').hidden=true;el('info').textContent=msg;
    el('file').value='';
  }
  document.querySelectorAll('.dossier-tab').forEach(btn=>btn.addEventListener('click',()=>{
    reset();
    if(btn.dataset.tab==='backup')el('count').textContent=summary(snapshot().entries);
  }));
  el('save').onclick=()=>{
    reset();
    const {entries,skipped}=snapshot();
    if(!Object.keys(entries).length)return reset('Nenhum progresso válido para baixar.');
    const blob=new Blob([JSON.stringify({game,version,createdAt:Date.now(),entries})],{type:'application/json'});
    if(blob.size>limit)return reset('O backup excede 8 MB.');
    const link=document.createElement('a');
    link.href=URL.createObjectURL(blob);link.download='goldeneye-077-'+Date.now()+'.json';
    link.click();setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    reset(skipped?'Dados inválidos ignorados: '+skipped:'Backup preparado. Guarde o arquivo JSON.');
  };
  el('open').onclick=()=>{reset();el('file').click()};
  el('cancel').onclick=()=>reset('Importação cancelada.');
  el('file').onchange=async()=>{
    const file=el('file').files[0];
    reset();
    if(!file)return;
    const request=ticket;
    try{
      check(file.size<=limit);
      const raw=await file.text();
      if(ticket!==request)return;
      const data=decode(raw);
      check(data.game===game&&data.version===version&&object(data.entries));
      const list=Object.entries(data.entries);
      check(list.length&&list.every(([k,v])=>valid(k,v)));
      pending=data.entries;
      el('info').textContent='Arquivo • '+summary(pending);
      el('confirm').hidden=false;
    }catch{reset('Arquivo inválido. Use um backup JSON do jogo de até 8 MB.')}
  };
  el('apply').onclick=()=>{
    if(!pending)return;
    try{
      if(combine(pending))location.reload();
      else reset('O progresso local já inclui estes dados ou possui pontos no mesmo espaço.');
    }catch(e){reset(e.message)}
  };
})();
