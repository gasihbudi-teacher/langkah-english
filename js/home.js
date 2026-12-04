import {getCatalog,esc,link,progress,error,quizDrafts,icon,pathIllustration,resourceStatus} from './core.js';
import {t,initI18n,onLanguageChange,language} from './i18n.js';
import {setupBackup} from './backup.js';

initI18n();
try{
  const catalog=await getCatalog();
  const resources=catalog.resources;
  const priority=r=>Number.isInteger(r.order)?r.order:1000;
  const sorted=(a,b)=>priority(a)-priority(b)||a.title.localeCompare(b.title,language(),{numeric:true,sensitivity:'base'});
  const rails=[
    {id:'start',path:'grammar',title:'homeRailStartTitle',description:'homeRailStartDesc',href:'grammar.html',filter:r=>r.type==='lesson'&&r.difficulty==='Beginner'},
    {id:'grammar',path:'grammar',title:'homeRailGrammarTitle',description:'homeRailGrammarDesc',href:'grammar.html',filter:r=>r.type==='lesson'&&r.placements.some(p=>p.pathway==='grammar')},
    {id:'school',path:'school',title:'homeRailSchoolTitle',description:'homeRailSchoolDesc',href:'school.html',filter:r=>r.placements.some(p=>p.pathway==='school')},
    {id:'utbk',path:'utbk',title:'homeRailUtbkTitle',description:'homeRailUtbkDesc',href:'utbk.html',filter:r=>r.placements.some(p=>p.pathway==='utbk')},
    {id:'tka',path:'tka',title:'homeRailTkaTitle',description:'homeRailTkaDesc',href:'tka.html',filter:r=>r.placements.some(p=>p.pathway==='tka')},
    {id:'sas',path:'sas',title:'homeRailSasTitle',description:'homeRailSasDesc',href:'sas.html',filter:r=>r.placements.some(p=>p.pathway==='sas')},
    {id:'reading',path:'text-based',title:'homeRailReadingTitle',description:'homeRailReadingDesc',href:'text-based.html',filter:r=>r.placements.some(p=>p.pathway==='text-based')}
  ];
  const railContainer=document.querySelector('#home-rails');
  const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)').matches;

  function renderFeatured(){
    const featured=resources.find(r=>r.id==='parts-of-speech'&&r.type==='lesson')
      ||resources.filter(r=>r.type==='lesson'&&r.difficulty==='Beginner').sort(sorted)[0]
      ||resources.find(r=>r.type==='lesson');
    if(!featured)return;
    const href=link(featured.id,featured.type);
    document.querySelector('#home-primary-link').href=href;
    document.querySelector('#home-featured-link').href=href;
    document.querySelector('#home-featured-title').textContent=featured.title;
    document.querySelector('#home-featured-description').textContent=featured.description;
    document.querySelector('.home-featured-art').dataset.track=featured.placements.find(p=>p.pathway==='grammar')?.pathway||featured.placements[0]?.pathway||'grammar';
  }

  function renderCard(resource,path,index,record,drafts){
    const kind=resource.type==='lesson'?'homeCardLesson':resource.kind==='test'?'homeCardTest':'homeCardPractice';
    const difficulty=t('difficulty'+resource.difficulty)||resource.difficulty;
    const href=link(resource.id,resource.type);
    return `<a class="home-rail-card" data-track="${esc(path)}" href="${esc(href)}">
      <div class="home-card-cover" aria-hidden="true">
        <span class="home-card-index">${String(index+1).padStart(2,'0')}</span>
        ${pathIllustration(path)}
        <span class="home-card-type">${t(kind)}</span>
      </div>
      <div class="home-card-copy">
        <div class="home-card-meta"><span>${esc(difficulty)}</span><span aria-hidden="true">·</span><span>${t(kind)}</span></div>
        <h3>${esc(resource.title)}</h3>
        <p>${esc(resource.description)}</p>
        <div class="home-card-footer">${resourceStatus(resource,record,drafts)}<span class="home-card-open" aria-hidden="true">${icon('arrow')}</span></div>
      </div>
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
          ${items.map((resource,index)=>renderCard(resource,rail.path,index,record,drafts)).join('')}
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
    renderFeatured();
    renderRails({...p,lessons:lessonProgress,attempts},new Map(drafts.map(item=>[item.resource.id,item.draft])));
  }

  setupBackup(renderHome);
  renderHome();
  onLanguageChange(renderHome);
  addEventListener('pageshow',renderHome);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)renderHome()});
}catch(e){error(e)}
