'use strict';
const all=q=>Array.from(document.querySelectorAll(q)), val=k=>$(k).value.trim();
const services=['Ménage','Vitres et vitrines','Canapé','Fauteuil','Moquette','Montage de meubles','Petit bricolage','Manutention'];
const vehicles=['Citadine','Berline / Compacte','SUV / Monospace','Utilitaire / Break 7pl.'];
const plans=['Essentiel','Premium'];
const cities={...originalCities,'Saint-Mamet':''};
const favorites=['Luchon','Moustajon','Saint-Mamet','Cierp-Gaud','Marignac'];
const groups={
 'Forfaits et véhicules (€)':{Essentiel:65,Premium:130,...Object.fromEntries(vehicles.map((v,i)=>[v,i*10]))},
 'Options (€)':{'Extérieur citadine':35,'Extérieur autres':45,'Poils':30,'Boue':30,'Par siège':15},
 'Multiservices (€/h)':Object.fromEntries(services.map(v=>[v,25])),
 'Coordonnées et préférences':{phone:'06 45 90 62 66',email:'contact.pyreneesautoclean@gmail.com',booking:'https://bartyapp.fr/profil/pyrenees-auto-clean-services',days:''},
 'Déplacement (€)':{km:1.2,...cities}
};
const defaults=Object.assign({},...Object.values(groups));
const captions={km:'Prix par km',phone:'Téléphone pro',email:'E-mail pro',booking:'Profil Barty',days:'Validité (jours)'};
const storageKey='pacs-v3-settings';
function validatePrefs(c){
 const out={};
 for(const k of Object.keys(defaults)){
  let v=c[k];
  if(k==='booking'){
   const u=new URL(v);
   if(u.protocol!=='https:'||!['bartyapp.fr','www.bartyapp.fr'].includes(u.hostname)||u.username||u.password||u.port||!u.pathname.startsWith('/profil/')||u.href.length>200)throw Error('Profil Barty invalide');
   v=u.href;
  }else if(k==='email'){
   if(typeof v!=='string'||v.length>65||!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(v))throw Error('E-mail invalide');
  }else if(k==='phone'){
   if(typeof v!=='string'||!/^\+?[\d ()-]{8,23}$/.test(v))throw Error('Téléphone invalide');
  }else if(!(v===''&&defaults[k]==='')){
   if(!Number.isFinite(v)||v<0||round(v)!==v||v>(k==='days'?365:10000)||
      ((services.includes(k)||plans.includes(k)||k==='days')&&v===0)||(k==='days'&&!Number.isInteger(v)))throw Error('Valeur incorrecte pour '+(captions[k]||k));
  }
  out[k]=v;
 }
 return out;
}
let config={...defaults};
try{
 if(localStorage.getItem(storageKey))config=validatePrefs(JSON.parse(localStorage.getItem(storageKey)));
 document.body.classList.toggle('light',localStorage.getItem('pacs-v3-light')==='1');
}catch{showToast('Réglages locaux indisponibles')}
$('theme').onclick=()=>{
 const light=document.body.classList.toggle('light');
 try{localStorage.setItem('pacs-v3-light',light?'1':'0')}catch{}
};
function el(tag,text,cls){
 const n=document.createElement(tag);if(text!=null)n.textContent=text;if(cls)n.className=cls;return n;
}
function button(parent,text,fn){
 const b=el('button',text);b.type='button';b.onclick=fn;$(parent).append(b);return b;
}
function drawSettings(c){
 $('fields').replaceChildren();
 for(const [section,obj] of Object.entries(groups)){
  const d=el('details',null,'fold');d.append(el('summary',section));
  const grid=el('div',null,'formGrid');
  for(const k of Object.keys(obj)){
   const l=el('label',captions[k]||k),i=el('input');i.dataset.key=k;
   i.type=({phone:'tel',email:'email',booking:'url'})[k]||'number';
   if(i.type==='number'){
    i.inputMode='decimal';i.min=0;i.step=k==='days'?1:0.01;i.max=k==='days'?365:10000;
   }else l.style.gridColumn='1/-1';
   i.value=c[k];i.required=defaults[k]!=='';i.placeholder='À renseigner';
   l.append(i);grid.append(l);
  }
  d.append(grid);$('fields').append(d);
 }
}
function openSettings(){
 drawSettings(config);$('feedback').textContent='';$('settings').showModal();$('settings').scrollTop=0;
}
function getSettings(){
 const obj={};
 for(const i of all('#fields input')){
  if(!i.validity.valid){i.closest('details').open=true;i.reportValidity();throw Error('Vérifie le champ indiqué.')}
  obj[i.dataset.key]=i.type==='number'&&i.value!==''?Number(i.value):i.value.trim();
 }
 return validatePrefs(obj);
}
$('preferences').noValidate=true;
$('preferences').onsubmit=e=>{
 e.preventDefault();
 try{
  const c=getSettings();
  let stored=true;
  try{localStorage.setItem(storageKey,JSON.stringify(c))}catch{stored=false}
  if(service&&num(val('multiRate'))===config[service])$('multiRate').value=c[service];
  if(val('validity')===String(config.days))$('validity').value=c.days;
  config=c;applyTariffs();$('settings').close();updateTotal();
  showToast(stored?'Réglages enregistrés':'Réglages actifs pour cette session seulement');
 }catch(err){$('feedback').textContent=err.message;$('feedback').scrollIntoView({block:'center'})}
};
$('defaultSet').onclick=()=>{drawSettings(defaults);$('feedback').textContent='Valeurs initiales chargées. Enregistre pour les appliquer.'};
$('exportSet').onclick=()=>{
 try{
  const a=el('a');a.download='PACS-reglages-v3.json';
  a.href=URL.createObjectURL(new Blob([JSON.stringify({version:3,settings:getSettings()},null,2)],{type:'application/json'}));
  document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),30000);
 }catch(e){$('feedback').textContent=e.message}
};
$('importFile').onchange=async e=>{
 const f=e.target.files[0];if(!f)return;
 try{
  if(f.size>50000)throw Error();
  const data=JSON.parse(await f.text());if(data.version!==3)throw Error();
  drawSettings(validatePrefs(data.settings));$('feedback').textContent='Réglages importés. Vérifie-les avant d’enregistrer.';
 }catch{$('feedback').textContent='Fichier de réglages V3 invalide.'}
 e.target.value='';
};
let mode='auto',plan='',vehicle=0,service='',seats=0,km=null;
let rebates={auto:['','€'],multi:['','€']};
const optionCards=all('#options .selectable');
const ext=()=>config[vehicle===0?'Extérieur citadine':'Extérieur autres'];
function applyTariffs(){
 for(const p of plans){
  $('card-'+p).querySelector('.card-price').firstChild.textContent=euro(config[p])+' ';
  $('th-'+p).lastChild.textContent=euro(config[p]);
 }
 all('.vehicle-btn').forEach((b,i)=>b.querySelector('span').textContent=config[vehicles[i]]?'+'+euro(config[vehicles[i]]):'Inclus');
 ['Poils','Boue'].forEach((k,i)=>optionCards[i+1].querySelector('.card-price').textContent='+'+euro(config[k]));
 $('kmRate').textContent=euro(config.km);
 all('a.booking').forEach(a=>a.href=config.booking);
}
function switchTab(tab){
 rebates[mode]=[val('discount'),val('unit')];mode=tab;
 [$('discount').value,$('unit').value]=rebates[mode];
 for(const id of ['Auto','Multi']){
  const active=mode===id.toLowerCase();
  $('content'+id).classList.toggle('hidden-tab',!active);
  $('tabBtn'+id).classList.toggle('active',active);
 }
 $('model').hidden=$('clientPlate').hidden=mode!=='auto';updateTotal();
}
function selectForfait(p){
 if(p==='Premium'&&seats){seats=0;showToast('Sièges inclus dans le Premium. Supplément retiré.')}
 plan=p;updateTotal();
}
function selectVehicle(b){vehicle=all('.vehicle-btn').indexOf(b);updateTotal()}
function toggleOption(b){b.classList.toggle('selected');updateTotal()}
function changeSeatsCount(delta){if(plan!=='Premium')seats=Math.min(99,Math.max(0,seats+delta));updateTotal()}
function town(){return Object.keys(cities).find(k=>norm(k)===norm(val('cityInput')))}
function travel(){return km!==null?Math.round(km*config.km):config[town()]}
function selectCity(name){km=null;$('cityInput').value=name;$('citySuggestions').classList.remove('show');updateTotal()}
function updateCityPrice(){
 km=null;
 const box=$('citySuggestions'),q=norm(val('cityInput'));
 box.replaceChildren();
 if(q&&!town())for(const k of Object.keys(cities).filter(x=>norm(x).includes(q)).slice(0,7)){
  const b=button('citySuggestions',k+' · '+(config[k]===''?'À préciser':euro(config[k])),()=>selectCity(k));b.className='city-suggestion-item';
 }
 box.classList.toggle('show',!!box.childElementCount);updateTotal();
}
document.addEventListener('click',e=>{if(!e.target.closest('.deplacement-box'))$('citySuggestions').classList.remove('show')});
function manualKmPrompt(e){
 e.preventDefault();$('manualKmInput').value=km??'';$('modalOverlay').classList.add('show');$('manualKmInput').focus()
}
function closeManualKmModal(){$('modalOverlay').classList.remove('show')}
function confirmManualKm(){
 const i=$('manualKmInput');if(!i.reportValidity())return;
 km=Number(i.value);closeManualKmModal();$('citySuggestions').classList.remove('show');updateTotal();
}
function pricing(p=plan){
 const rows=[],auto=mode==='auto',fee=travel();
 if(auto){
  if(p)rows.push(['Forfait '+p,config[p]]);
  if(p||vehicle)rows.push([vehicles[vehicle],config[vehicles[vehicle]]]);
  optionCards.forEach((card,i)=>{
   if(card.classList.contains('selected'))rows.push([card.querySelector('h3').textContent,[ext(),config.Poils,config.Boue][i]]);
  });
  if(seats&&p!=='Premium')rows.push(['Shampoing sièges × '+seats,round(seats*config['Par siège'])]);
 }else if(service){
  const h=num(val('multiHours')),rate=num(val('multiRate'));
  rows.push([service+' · '+duration(Math.round(h*60))+' à '+euro(rate)+'/h',round(h*rate)]);
 }
 const sum=round(rows.reduce((a,r)=>a+r[1],0)),percent=val('unit')==='%',rebate=num(val('discount'));
 const off=Math.min(sum,round(percent?sum*rebate/100:rebate));
 const initial=round(sum+num(fee)),total=round(initial-off);
 const lines=rows.map(([k,v])=>[k,v?euro(v):'Inclus']);
 if(off)lines.push(['Remise'+(percent?' · '+rebate+' %':''),'−'+euro(off)]);
 lines.push(['Déplacement'+(km!==null?' · '+km+' km':''),Number.isFinite(fee)?fee?euro(fee):'Offert':'À préciser']);
 return {sum,initial,total,off,rows:lines,fee};
}
function issue(p){
 if(mode==='auto'&&!plan)return ['forfaits','Choisis un forfait auto.'];
 if(mode==='multi'){
  if(!service)return ['services','Choisis une prestation.'];
  for(const k of ['multiHours','multiRate'])if(!val(k)||!$(k).validity.valid)return [k,'Vérifie la durée et le tarif horaire.'];
 }
 if(!Number.isFinite(p.fee))return ['cityInput',town()==='Saint-Mamet'?'Renseigne le tarif de Saint-Mamet dans les réglages ou saisis les kilomètres.':'Choisis une commune ou saisis les kilomètres.'];
 if(!$('discount').validity.valid||num(val('discount'))>(val('unit')==='%'?100:p.sum))return ['discount','La remise dépasse les prestations ou son format est incorrect.'];
 if(!$('validity').validity.valid)return ['validity','Indique une validité de 1 à 365 jours.'];
 return null;
}
function valid(){
 const error=issue(pricing());if(!error)return true;
 const node=$(error[0]);if(node.closest('details'))node.closest('details').open=true;
 node.scrollIntoView({block:'center'});showToast(error[1]);return false;
}
function line(parent,k,v){
 const div=el('div',null,'line');div.append(el('span',k),el('b',v));$(parent).append(div);
}
function updateTotal(){
 const p=pricing(),error=issue(p),premium=plan==='Premium';
 for(const key of plans){
  $('card-'+key).classList.toggle('selected',key===plan);
  $('th-'+key).classList.toggle('selected-col',key===plan);
  all('.cell-'+key).forEach(n=>n.classList.toggle('selected-cell',key===plan));
  const b=$('compare'+key);b.setAttribute('aria-pressed',String(key===plan));b.lastChild.textContent=euro(pricing(key).total);
 }
 $('difference').textContent='Écart de '+euro(round(pricing('Premium').total-pricing('Essentiel').total))+(Number.isFinite(p.fee)?' · déplacement compris':' · hors déplacement');
 all('.vehicle-btn').forEach((b,i)=>b.classList.toggle('selected',i===vehicle));
 $('lavage-ext-price').textContent='+'+euro(ext());
 $('lavage-ext-desc').textContent=vehicles[vehicle];
 $('seatHint').textContent=premium?'Inclus dans votre forfait Premium':euro(config['Par siège'])+' par siège';
 $('seats-count').textContent=seats;$('seats-price-display').textContent=premium?'Inclus':'+'+euro(round(seats*config['Par siège']));
 $('seat-checkbox').closest('.radio-card').classList.toggle('selected',!!seats||premium);
 all('.counter-btn').forEach((b,i)=>b.disabled=premium||(!i&&!seats)||(i===1&&seats>=99));
 all('#favorites button').forEach((b,i)=>b.setAttribute('aria-pressed',String(km===null&&favorites[i]===town())));
 $('trip').textContent=Number.isFinite(p.fee)?(km!==null?km+' km · ':'Déplacement · ')+euro(p.fee):'Déplacement à préciser';
 all('#services button').forEach((b,i)=>b.setAttribute('aria-pressed',String(services[i]===service)));
 all('#times button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.h===+val('multiHours'))));
 all('#discounts button').forEach(b=>b.setAttribute('aria-pressed',String(+b.dataset.pc===+val('discount')&&(+b.dataset.pc===0||val('unit')==='%'))));
 $('summary').replaceChildren();
 p.rows.forEach(r=>line('summary',...r));
 if(p.off&&!error){
  const d=el('div',null,'saving');d.append(el('s',euro(p.initial)),el('strong','Économie de '+euro(p.off)));$('summary').append(d);
 }
 const total=error?'À compléter':euro(p.total);
 line('summary','Total estimé',total);$('warning').textContent=error?.[1]||'';
 $('totalPrice').textContent=total;
}
function formatNames(){
 $('clientFirstName').value=val('clientFirstName').toLocaleLowerCase('fr').replace(/(^|[- ’'])\p{L}/gu,s=>s.toLocaleUpperCase('fr'));
 $('clientLastName').value=val('clientLastName').toLocaleUpperCase('fr');
}
function plate(){
 const s=val('clientPlate').toUpperCase(),flat=s.replace(/[-\s]/g,'');
 $('clientPlate').value=/^[A-Z]{2}\d{3}[A-Z]{2}$/.test(flat)?flat.slice(0,2)+'-'+flat.slice(2,5)+'-'+flat.slice(5):s;
}
const dateISO=d=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
let lastKey='',reference='';
function clientEstimate(){
 formatNames();plate();
 const now=new Date(),date=now.toLocaleDateString('fr-FR'),auto=mode==='auto',p=pricing();
 const details=[[val('clientFirstName'),val('clientLastName')].filter(Boolean).join(' '),town()||val('cityInput')];
 if(auto)details.push([val('model'),val('clientPlate')].filter(Boolean).join(' · '));
 if(val('appointment'))details.push('Intervention prévue le '+val('appointment').split('-').reverse().join('/'));
 if(val('validity')){
  const until=new Date(now);until.setDate(now.getDate()+Number(val('validity')));
  details.push('Valable jusqu’au '+until.toLocaleDateString('fr-FR'));
 }
 const included=auto?all('#detailsTable tbody tr').filter(tr=>tr.querySelector('.cell-'+plan+'.check')).map(tr=>tr.cells[0].textContent.trim()):[val('multiDescription')].filter(Boolean);
 const key=JSON.stringify([date,mode,details,p.rows,included,config.booking,config.phone,config.email]);
 if(key!==lastKey){
  reference='PACS-'+Array.from(crypto.getRandomValues(new Uint8Array(5)),n=>n.toString(16).padStart(2,'0')).join('').toUpperCase();lastKey=key;
 }
 return {...p,title:auto?'Nettoyage auto':'Multiservices',ref:reference,date,iso:dateISO(now),details:details.filter(Boolean),included,total:euro(p.total),amount:p.total};
}
function fileName(d){
 const name=(norm(val('clientLastName')||val('clientFirstName'))||'CLIENT').toUpperCase();
 return ['PACS',d.iso,name,String(d.amount).replace('.',',')+'EUR',d.ref.slice(5)].join('_')+'.png';
}
function summaryText(d){
 return ['Pyrénées Auto Clean & Services',d.ref+' · '+d.date,d.title,...d.details,'',...d.rows.map(r=>r.join(' — ')),'Total estimé · '+d.total,'',...d.included.map(x=>'• '+x),'','Estimation indicative',config.phone,config.email,config.booking].join('\n');
}
async function copyToClipboard(){
 if(!valid())return;
 const text=summaryText(clientEstimate());
 try{await navigator.clipboard.writeText(text);showToast('Estimation copiée')}
 catch{const a=el('textarea');a.value=text;document.body.append(a);a.select();const ok=document.execCommand('copy');a.remove();showToast(ok?'Estimation copiée':'Copie indisponible')}
}
function prepareMessage(d){
 $('message').value='Bonjour'+(val('clientFirstName')?' '+val('clientFirstName'):'')+',\n\nVoici mon estimation pour '+(mode==='auto'?'le nettoyage de votre véhicule':'la prestation « '+service+' »')+(val('cityInput')?' à '+(town()||val('cityInput')):'')+' ('+d.ref+').\n\n'+d.rows.map(r=>r.join(' · ')).join('\n')+'\nTotal estimé · '+d.total+'\n\n'+d.details.filter(x=>x.startsWith('Valable')||x.startsWith('Intervention')).map(x=>x+'\n').join('')+'Pour réserver ou me contacter\n'+config.booking+'\n'+config.phone+'\n\nSofiane\nPyrénées Auto Clean & Services';
 $('direct').hidden=true;
}
function openSend(){
 $('sendInfo').textContent='';$('direct').hidden=$('shareImage').hidden;$('sendDialog').showModal();
}
function contact(channel){
 const raw=val('tel').replace(/[\s.()-]/g,'').replace(/^00/,'+');
 const phone=/^0\d{9}$/.test(raw)?'+33'+raw.slice(1):raw;
 const text=encodeURIComponent(val('message'));let href='';
 if(!text){$('sendInfo').textContent='Écris un message.';return}
 if(channel==='E-mail'){
  if(!$('mail').checkValidity()){$('sendInfo').textContent='Vérifie l’adresse du client.';return}
  href='mailto:'+encodeURIComponent(val('mail')).replace('%40','@')+'?subject='+encodeURIComponent('Estimation '+reference)+'&body='+text;
 }else{
  if(phone&&!/^\+?[1-9]\d{7,14}$/.test(phone)){$('sendInfo').textContent='Vérifie le numéro du client.';return}
  href=channel==='WhatsApp'?'https://wa.me/'+phone.replace(/^\+/,'')+'?text='+text:'sms:'+phone+(/iPhone|iPad|iPod/.test(navigator.userAgent)?'&':'?')+'body='+text;
 }
 const a=el('a');a.href=href;a.rel='noopener noreferrer';if(channel==='WhatsApp')a.target='_blank';a.click();
}
function resetForm(){
 if(!confirm('Effacer la simulation en cours ?'))return;
 all('main input').forEach(i=>i.value='');
 plan=service=lastKey='';seats=vehicle=0;km=null;
 optionCards.forEach(c=>c.classList.remove('selected'));
 $('validity').value=config.days;$('multiHours').value='1';
 $('discount').value='';$('unit').value='€';rebates={auto:['','€'],multi:['','€']};
 $('citySuggestions').classList.remove('show');$('message').value='';
 switchTab('auto');window.scrollTo(0,0);
}
function init(){
 $('clientPlate').addEventListener('blur',plate);
 for(const id of ['clientFirstName','clientLastName'])$(id).addEventListener('blur',formatNames);
 for(const k of favorites)button('favorites',k,()=>selectCity(k));
 for(const k of plans){
  const b=button('compare',k,()=>selectForfait(k));b.id='compare'+k;b.append(el('b'));
 }
 const diff=el('small');diff.id='difference';$('compare').append(diff);
 for(const k of services)button('services',k,()=>{
  if(service===k)return;
  service=k;$('multiRate').value=config[k];updateTotal();
 });
 $('rateHint').textContent='Tarif de départ modifiable ici ou dans les réglages par prestation.';
 for(const h of [.5,1,1.5,2,3,4])button('times',duration(h*60),()=>{$('multiHours').value=h;updateTotal()}).dataset.h=h;
 for(const pc of [0,5,10,15,20])button('discounts',pc?pc+' %':'Aucune',()=>{
  $('discount').value=pc||'';$('unit').value=pc?'%':'€';updateTotal();
 }).dataset.pc=pc;
 for(const k of ['WhatsApp','SMS','E-mail'])button('channels',k,()=>contact(k));
 $('direct').onclick=()=>$('shareImage').click();
 $('manualKmInput').required=true;$('manualKmInput').min=0;$('manualKmInput').max=10000;$('manualKmInput').step='.01';
 $('manualKmInput').onkeydown=e=>{if(e.key==='Enter')confirmManualKm();if(e.key==='Escape')closeManualKmModal()};
 $('validity').value=config.days;
 for(const i of all('input[type=number]'))i.inputMode=i.id==='validity'?'numeric':'decimal';
 for(const input of all('input[placeholder]'))if(!input.closest('label')&&!input.hasAttribute('aria-label'))input.setAttribute('aria-label',input.placeholder);
 document.querySelector('main').addEventListener('input',e=>{if(e.target.id!=='cityInput')updateTotal()});
 window.addEventListener('scroll',()=>$('up').hidden=window.scrollY<430,{passive:true});
 applyTariffs();updateTotal();
 if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').then(()=>navigator.serviceWorker.ready).then(()=>$('offline').textContent='Calcul hors connexion disponible · Internet requis pour réserver.').catch(()=>$('offline').textContent='Mode hors connexion indisponible.');
}
init();
