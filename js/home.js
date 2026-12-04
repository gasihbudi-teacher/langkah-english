import {getCatalog,esc,link,progress,error,quizDrafts,icon,resourceStatus} from './core.js';
import {t,initI18n,onLanguageChange,language} from './i18n.js';
import {setupBackup} from './backup.js';
import {homeThumbnails,homeThumbnailFallbacks} from './home-thumbnails.mjs';

initI18n();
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
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;

  const railLabelKeys={grammar:'navGrammar',school:'navSchool',utbk:'navUtbk',tka:'navTka',sas:'navSas','text-based':'navTextBased'};

  function renderCard(resource,path,record,drafts){
    const href=link(resource.id,resource.type);
    const thumbnail=homeThumbnails[resource.id]||homeThumbnailFallbacks[path]||'reading-strategies';
    const hasProgress=resource.type==='lesson'
      ? Boolean(record.lessons[resource.id])
      : drafts.has(resource.id) || record.attempts.some(attempt=>attempt.resourceId===resource.id);
    const accessibleDescription=[resource.title,resource.description].filter(Boolean).join('. ');
    return `<a class="home-rail-card" data-track="${esc(path)}" data-thumbnail="${esc(thumbnail)}" href="${esc(href)}" aria-label="${esc(accessibleDescription)}">
      <span class="home-card-art">
        <img src="assets/home-thumbnails/${esc(thumbnail)}.svg" alt="" aria-hidden="true" loading="lazy" decoding="async" width="640" height="360">
        <span class="home-card-shade" aria-hidden="true"></span>
        <span class="home-card-topline">
          <span class="home-card-category">${t(railLabelKeys[path]||'lesson')}</span>
          <span class="home-card-type">${t(resource.type==='quiz'?'quiz':'lesson')}</span>
        </span>
        <span class="home-card-content">
          <span class="home-card-title">${esc(resource.title)}</span>
          ${hasProgress ? `<span class="home-card-status">${resourceStatus(resource,record,drafts)}</span>` : ''}
        </span>
      </span>
    </a>`;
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
      return `<section class="home-rail" id="rail-${rail.id}" aria-labelledby="rail-${rail.id}-title">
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
        track.scrollBy({left:(event.key==='ArrowRight'?1:-1)*Math.max(220,track.clientWidth*.72),behavior:reducedMotion?'auto':'smooth'});
      });
      syncRailControls(track);
    }
  }

  railContainer.addEventListener('click',event=>{
    const button=event.target.closest('[data-rail-scroll]');
    if(!button||button.disabled)return;
    const track=document.getElementById(button.dataset.target);
    if(!track)return;
    const direction=Number(button.dataset.railScroll);
    track.scrollBy({left:direction*Math.max(220,track.clientWidth*.78),behavior:reducedMotion?'auto':'smooth'});
  });

  function renderHome(){
    const p=progress.read();
    const lessonProgress=p.lessons||{};
    const attempts=Array.isArray(p.attempts)?p.attempts:[];
    const average=attempts.length?Math.round(attempts.reduce((sum,attempt)=>sum+(attempt.result?.percentage||0),0)/attempts.length)+'%':'—';
    document.querySelector('#stats').innerHTML=[[attempts.length,'statExams'],[average,'statAverage']]
      .map(([value,key])=>`<div class="stat"><strong>${value}</strong><span>${t(key)}</span></div>`).join('');

    const drafts=[...quizDrafts()].map(([id,draft])=>({resource:resources.find(r=>r.id===id&&r.type==='quiz'),draft}))
      .filter(item=>item.resource).sort((a,b)=>b.draft.start-a.draft.start);
    const lastLesson=resources.filter(r=>r.type==='lesson'&&lessonProgress[r.id])
      .sort((a,b)=>lessonProgress[b.id]-lessonProgress[a.id])[0];
    const lastAttempt=attempts[0];
    const continueSection=document.querySelector('#continue-section');
    const continuePanel=document.querySelector('#continue');
    const hasProgress=Boolean(drafts.length||lastLesson||lastAttempt||p.activity?.length);
    continueSection.hidden=!hasProgress;
    if(hasProgress){
      let title,href,description,action;
      if(drafts.length){
        const {resource}=drafts[0];title=resource.title;href=link(resource.id,'quiz')+'#resume';description='draftIntro';action='resume';
      }else if(lastAttempt?.attemptId&&(!lastLesson||lastAttempt.at>=lessonProgress[lastLesson.id])){
        title=lastAttempt.title;href='results.html?attempt='+encodeURIComponent(lastAttempt.attemptId);description='reviewIntro';action='openReview';
      }else if(lastLesson){
        const primary=lastLesson.placements[0];
        const course=resources.filter(r=>r.type==='lesson'&&r.placements[0].pathway===primary.pathway&&r.placements[0].grade===primary.grade).sort(sorted);
        const following=course.slice(course.findIndex(r=>r.id===lastLesson.id)+1).find(r=>!lessonProgress[r.id]);
        const target=following||lastLesson;title=target.title;href=link(target.id);description=following?'lessonIntroNext':'lessonReopen';action=following?'continueAction':'reopen';
      }else{
        const item=resources.find(r=>r.id===lastAttempt?.resourceId||r.title===p.activity?.[0]?.title)||resources.find(r=>r.id==='parts-of-speech');
        title=item.title;href=link(item.id,item.type);action='continueAction';
      }
      continuePanel.innerHTML=`<a class="dashboard-action" href="${esc(href)}">
        <span class="dashboard-action-icon">${icon('history')}</span>
        <span class="dashboard-action-copy"><small>${t(action)}</small><strong>${esc(title)}</strong>${description?`<small>${t(description)}</small>`:''}</span>
        <span class="dashboard-arrow">${icon('arrow')}</span>
      </a>`;
    }else continuePanel.replaceChildren();

    const activity=document.querySelector('#activity');
    if(activity){
      const items=Array.isArray(p.activity)?p.activity:[];
      activity.innerHTML=items.length
        ?items.slice(0,6).map(item=>`<div class="activity-row"><span class="activity-marker">${item.kind?.startsWith('Lesson')?'✓':'◎'}</span><div><strong>${esc(item.title)}</strong><small>${item.kind?.startsWith('Lesson')?t('lessonCompleted'):t('examActivity')}${item.kind?.startsWith('Examination:')?' · '+esc(item.kind.slice('Examination:'.length).trim()):''} · ${new Date(item.at).toLocaleDateString(language()==='id'?'id-ID':'en-US')}</small></div></div>`).join('')
        :`<p class="muted home-no-activity">${t('noActivity')}</p>`;
    }
    renderRails({...p,lessons:lessonProgress,attempts},new Map(drafts.map(item=>[item.resource.id,item.draft])));
  }

  setupBackup(renderHome);
  renderHome();
  onLanguageChange(renderHome);
  addEventListener('pageshow',renderHome);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderHome()});
}catch(e){error(e)}
