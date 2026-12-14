import {getCatalog,link,esc} from './core.js';
import {language,onLanguageChange,t} from './i18n.js';
const stage=document.querySelector('.portal');
const definitions=JSON.parse(document.querySelector('#portal-definitions').textContent);
const choices=[...stage.querySelectorAll('[data-select]')];
const panel=stage.querySelector('.portal-selection');
let selected=definitions[0].id;let resources=[];
function local(a,b){return language()==='en'?b:a;}
function refresh(){
 const d=definitions.find(x=>x.id===selected); if(!d)return;
 stage.dataset.selected=selected;stage.style.setProperty('--selected',`var(--p-${selected})`);
 for(const b of choices){b.setAttribute('aria-pressed',String(b.dataset.select===selected));const e=definitions.find(x=>x.id===b.dataset.select);b.querySelector('.portal-route-name').textContent=local(e.idLabel,e.enLabel);const detail=b.querySelector('.portal-route-desc');if(detail)detail.textContent=local(e.idDesc,e.enDesc);}
 for(const el of stage.querySelectorAll('[data-portal-id]'))el.textContent=local(el.dataset.portalId,el.dataset.portalEn);
 panel.querySelector('.selection-number').textContent=String(definitions.indexOf(d)+1).padStart(2,'0');
 panel.querySelector('.selection-symbol').textContent=d.symbol;const dial=stage.querySelector('#dial-center-mark');if(dial)dial.textContent=d.symbol;
 panel.querySelector('.selection-title').textContent=local(d.idLabel,d.enLabel);
 panel.querySelector('.selection-desc').textContent=local(d.idDesc,d.enDesc);
 panel.querySelector('.selection-open').href=d.id+'.html';
 panel.querySelector('.selection-open span').textContent=local('Buka jalur','Open pathway');
 const items=resources.filter(r=>r.placements.some(p=>p.pathway===selected)).sort((a,b)=>(a.order??1000)-(b.order??1000)||a.title.localeCompare(b.title));
 panel.querySelector('.selection-count').textContent=resources.length?`${items.length} ${local('sumber belajar','resources')}`:'';
 panel.querySelector('.selection-list').innerHTML=items.slice(0,3).map(r=>`<li><a href="${esc(link(r.id,r.type))}"><span class="selection-kind">${esc(t(r.type==='lesson'?'homePreviewLesson':'homePreviewQuiz'))}</span><span>${esc(r.title)}</span><span aria-hidden="true">↗</span></a></li>`).join('');
 for(const a of stage.querySelectorAll('[data-direct]')){const e=definitions.find(x=>x.id===a.dataset.direct);a.textContent=local(e.idLabel,e.enLabel)}
}
for(const b of choices){b.addEventListener('click',()=>{selected=b.dataset.select;refresh();if(matchMedia('(max-width: 760px)').matches){panel.scrollIntoView({block:'nearest',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});}});}
onLanguageChange(refresh);refresh();
try{resources=(await getCatalog()).resources;refresh()}catch{panel.querySelector('.selection-count').textContent=local('Katalog tidak tersedia. Buka jalur untuk melanjutkan.','Catalogue unavailable. Open the pathway to continue.');}
