import {getCatalog,esc,link,progress,error,quizDrafts,icon,resourceStatus,load} from './core.js';
import {t,initI18n,onLanguageChange,language} from './i18n.js';
import {homeThumbnails,homeThumbnailFallbacks} from './home-thumbnails.mjs';

initI18n();
// Atmosphere is a visual preference only; direct pathway links still navigate.
const scene=document.querySelector('.home-scene');
const atmosphereButtons=[...document.querySelectorAll('button[data-atmosphere]')];
const motifs={grammar:['Aa','?'],school:['Ab','✦'],utbk:['↗','∑'],tka:['?','≡'],sas:['✓','✦'],'text-based':['¶','“']};
let activeAtmosphere='grammar';
function setAtmosphere(path){
  if(!Object.hasOwn(motifs,path))return;
  activeAtmosphere=path;
  scene.dataset.atmosphere=path;
  const selected=atmosphereButtons.find(button=>button.dataset.atmosphere===path);
  for(const button of atmosphereButtons){
    button.setAttribute('aria-pressed',String(button===selected));
    button.title=t(button.dataset.i18nAria);
  }
  document.querySelector('.home-art-symbol').textContent=motifs[path][0];
  document.querySelector('.home-art-detail').textContent=motifs[path][1];
  document.querySelector('#home-atmosphere-name').textContent=t(selected.dataset.i18nAria);
}
for(const button of atmosphereButtons)button.addEventListener('click',()=>setAtmosphere(button.dataset.atmosphere));
setAtmosphere(activeAtmosphere);
onLanguageChange(()=>setAtmosphere(activeAtmosphere));
try{
  const catalog=await getCatalog();
  const resources=catalog.resources;
  const priority=r=>Number.isInteger(r.order)?r.order:1000;
  const sorted=(a,b)=>priority(a)-priority(b)||a.title.localeCompare(b.title,language(),{numeric:true,sensitivity:'base'});
  const rails=[
    {id:'grammar',path:'grammar',title:'homeRailGrammarTitle',description:'homeRailGrammarDesc',href:'grammar.html',filter:r=>r.type==='lesson'&&r.placements.some(p=>p.pathway==='grammar')},
    {id:'school',path:'school',title:'homeRailSchoolTitle',description:'homeRailSchoolDesc',href:'school.html',filter:r=>r.placements.some(p=>p.pathway==='school')},
    {id:'utbk',path:'utbk',title:'homeRailUtbkTitle',description:'homeRailUtbkDesc',href:'utbk.html',filter:r=>r.placements.some(p=>p.pathway==='utbk')},
    {id:'tka',path:'tka',title:'homeRailTkaTitle',description:'homeRailTkaDesc',href:'tka.html',filter:r=>r.placements.some(p=>p.pathway==='tka')},
    {id:'sas',path:'sas',title:'homeRailSasTitle',description:'homeRailSasDesc',href:'sas.html',filter:r=>r.placements.some(p=>p.pathway==='sas')},
    {id:'reading',path:'text-based',title:'homeRailReadingTitle',description:'homeRailReadingDesc',href:'text-based.html',filter:r=>r.placements.some(p=>p.pathway==='text-based')}
  ];
  const railContainer=document.querySelector('#home-rails');
  const reducedMotion=()=>matchMedia('(prefers-reduced-motion: reduce)').matches;
  const preview=document.querySelector('#home-preview');
  const previewContent=document.querySelector('#home-preview-content');
  let previewState=null;
  let previewVersion=0;
  const lessonExamples=new Map();
  const byId=new Map(resources.map(resource=>[resource.id,resource]));
  const typeLabel=resource=>t(resource.type==='lesson'?'homePreviewLesson':'homePreviewQuiz');
  function previewMarkup(resource,path,example=''){
    const thumbnail=homeThumbnails[resource.id]||homeThumbnailFallbacks[path]||'reading-strategies';
    const topics=[...new Set([...(resource.grammarTopics||[]),...(resource.readingSkills||[])])].slice(0,6);
    return `<img class="home-preview-art" src="assets/home-thumbnails/${esc(thumbnail)}.svg" alt="" width="640" height="360">
      <div class="home-preview-body"><span class="home-card-kind">${esc(typeLabel(resource))}</span>
      <h2 id="home-preview-title">${esc(resource.title)}</h2><p>${esc(resource.description)}</p>
      ${example?`<div class="home-preview-example"><strong>${esc(t('homePreviewExample'))}</strong><p lang="en">${esc(example)}</p></div>`:''}
      ${topics.length?`<div class="home-preview-topics"><strong>${esc(t('homePreviewTopics'))}</strong><ul>${topics.map(topic=>`<li>${esc(topic)}</li>`).join('')}</ul></div>`:''}
      <a class="home-preview-open" href="${esc(link(resource.id,resource.type))}">${esc(t(resource.type==='lesson'?'tkaOpenLesson':'tkaOpenQuiz'))} ${icon('arrow')}</a></div>`;
  }
  function renderPreview(){
    if(!previewState)return;
    const {resource,path}=previewState;
    preview.dataset.track=path;
    previewContent.innerHTML=previewMarkup(resource,path,lessonExamples.get(resource.id));
  }
  async function openPreview(button){
    const resource=byId.get(button.dataset.previewId);
    if(!resource)return;
    const version=++previewVersion;
    previewState={resource,path:button.dataset.track,button};
    renderPreview();
    preview.showModal();
    // Fetch only the selected lesson, never assessment answers. A missing example leaves a useful catalogue preview.
    if(resource.type==='lesson'&&!lessonExamples.has(resource.id)){
      try{
        const data=await load(resource.file);
        const example=data.id===resource.id&&typeof data.rangkuman?.example==='string'?data.rangkuman.example:'';
        lessonExamples.set(resource.id,example);
        if(preview.open&&version===previewVersion&&example){
          // Insert only the new example, preserving any focused link in the modal.
          const body=previewContent.querySelector('.home-preview-body');
          const box=document.createElement('div');box.className='home-preview-example';
          box.innerHTML=`<strong>${esc(t('homePreviewExample'))}</strong><p lang="en">${esc(example)}</p>`;
          body.insertBefore(box,body.querySelector('.home-preview-topics, .home-preview-open'));
        }
      }catch{/* Catalogue description remains available. */}
    }
  }
  preview.addEventListener('close',()=>{
    const previous=previewState;previewState=null;previewVersion++;
    if(previous){
      const button=previous.button.isConnected?previous.button:[...railContainer.querySelectorAll('[data-preview-id]')].find(b=>b.dataset.previewId===previous.resource.id&&b.dataset.track===previous.path);
      button?.focus({preventScroll:true});
    }
  });

  function renderCard(resource,path,record,drafts){
    const href=link(resource.id,resource.type);
    const thumbnail=homeThumbnails[resource.id]||homeThumbnailFallbacks[path]||'reading-strategies';
    const hasProgress=resource.type==='lesson'
      ? Boolean(record.lessons[resource.id])
      : drafts.has(resource.id) || record.attempts.some(attempt=>attempt.resourceId===resource.id);
    const accessibleDescription=[resource.title,resource.description].filter(Boolean).join('. ');
    return `<div class="home-card-shell" data-track="${esc(path)}"><a class="home-rail-card" data-track="${esc(path)}" data-thumbnail="${esc(thumbnail)}" href="${esc(href)}" aria-label="${esc(accessibleDescription)}">
      <span class="home-card-art">
        <img src="assets/home-thumbnails/${esc(thumbnail)}.svg" alt="" aria-hidden="true" loading="lazy" decoding="async" width="640" height="360">
      </span>
      <span class="home-card-content">
        <span class="home-card-kind">${esc(typeLabel(resource))}</span>
        <span class="home-card-title">${esc(resource.title)}</span>
        ${hasProgress ? `<span class="home-card-status">${resourceStatus(resource,record,drafts)}</span>` : ''}
      </span>
    </a><button type="button" class="home-card-preview" data-preview-id="${esc(resource.id)}" data-track="${esc(path)}" aria-haspopup="dialog" aria-label="${esc(t('homePreviewLabel',{title:resource.title}))}">${esc(t('homePreview'))} <span aria-hidden="true">↗</span></button></div>`;
  }

  function syncRailControls(track){
    const max=Math.max(0,track.scrollWidth-track.clientWidth);
    const previous=railContainer.querySelector(`[data-target="${track.id}"][data-rail-scroll="-1"]`);
    const next=railContainer.querySelector(`[data-target="${track.id}"][data-rail-scroll="1"]`);
    if(previous)previous.disabled=track.scrollLeft<=3;
    if(next)next.disabled=track.scrollLeft>=max-3;
  }

  function renderRails(record,drafts){
    const positions=new Map([...railContainer.querySelectorAll('.home-rail-track')].map(track=>[track.id,track.scrollLeft]));
    railContainer.innerHTML=rails.map(rail=>{
      const items=resources.filter(rail.filter).sort(sorted).slice(0,10);
      if(!items.length)return '';
      const title=t(rail.title);
      return `<section class="home-rail" data-track="${rail.path}" id="rail-${rail.id}" aria-labelledby="rail-${rail.id}-title">
        <header class="home-rail-heading">
          <div><h2 id="rail-${rail.id}-title">${title}</h2><p>${t(rail.description)}</p></div>
          <div class="home-rail-controls">
            <a class="home-rail-all" href="${rail.href}"><span>${t('homeRailAll')}</span>${icon('arrow')}</a>
            <button type="button" class="home-rail-control" data-rail-scroll="-1" data-target="track-${rail.id}" aria-label="${esc(t('homeCarouselPrevious'))}" disabled>${icon('chevron')}</button>
            <button type="button" class="home-rail-control is-next" data-rail-scroll="1" data-target="track-${rail.id}" aria-label="${esc(t('homeCarouselNext'))}">${icon('chevron')}</button>
          </div>
        </header>
        <div class="home-rail-track" id="track-${rail.id}" tabindex="0" aria-label="${esc(title)}">
          ${items.map(resource=>renderCard(resource,rail.path,record,drafts)).join('')}
        </div>
      </section>`;
    }).join('');

    for(const track of railContainer.querySelectorAll('.home-rail-track')){
      track.scrollLeft=positions.get(track.id)||0;
      track.addEventListener('scroll',()=>syncRailControls(track),{passive:true});
      track.addEventListener('keydown',event=>{
        if(event.target!==track||!['ArrowLeft','ArrowRight'].includes(event.key))return;
        event.preventDefault();
        track.scrollBy({left:(event.key==='ArrowRight'?1:-1)*Math.max(220,track.clientWidth*.72),behavior:reducedMotion()?'auto':'smooth'});
      });
      syncRailControls(track);
    }
  }

  railContainer.addEventListener('click',event=>{
    const previewButton=event.target.closest('[data-preview-id]');
    if(previewButton){openPreview(previewButton);return;}
    const button=event.target.closest('[data-rail-scroll]');
    if(!button||button.disabled)return;
    const track=document.getElementById(button.dataset.target);
    if(!track)return;
    const direction=Number(button.dataset.railScroll);
    track.scrollBy({left:direction*Math.max(220,track.clientWidth*.78),behavior:reducedMotion()?'auto':'smooth'});
  });

  function renderHome(){
    const p=progress.read();
    const lessonProgress=p.lessons||{};
    const attempts=Array.isArray(p.attempts)?p.attempts:[];
    const drafts=quizDrafts();
    renderRails({...p,lessons:lessonProgress,attempts},drafts);
  }

  renderHome();
  onLanguageChange(()=>{renderHome();if(preview.open)renderPreview()});
  addEventListener('pageshow',renderHome);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderHome()});
}catch(e){error(e)}
