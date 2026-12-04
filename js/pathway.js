import {getCatalog,esc,progress,quizDrafts,byResourceTitle} from './core.js';
import {t,initI18n,onLanguageChange} from './i18n.js';
import {playlistAlbum,playlistSublist} from './playlist-ui.js';

initI18n();
const pathway=document.body.dataset.pathway;
const target=document.querySelector('#pathway-resources');

const tones={
 grammar:['blue','purple','amber'],
 school:['green','blue','purple','amber'],
 sas:['green','blue','purple','amber']
};

try{
 const c=await getCatalog(),p=progress.read();
 const resources=c.resources.filter(r=>r.placements.some(x=>x.pathway===pathway));
 const drafts=quizDrafts();
 const detailFor=r=>t('difficulty'+r.difficulty);
 const sublist=(id,title,description,items,emptyMessage=t('gradeEmpty'))=>
  playlistSublist({id,title,description,items:[...items].sort(byResourceTitle),record:p,drafts,path:pathway,detailFor,emptyMessage});

 function draw(){
  const previousOpen=new Set([...target.querySelectorAll('details[open]')].map(d=>d.id));
  document.querySelector('[data-pathway-title]').textContent=t(({grammar:'navGrammar',utbk:'pathUtbk',school:'navSchool',sas:'navSas'})[pathway]);
  document.querySelector('[data-pathway-description]').textContent=t(({grammar:'pathwayIntroGrammar',utbk:'pathwayIntroUtbk',school:'pathwayIntroSchool',sas:'sasIntro'})[pathway]);
  let html='';

  if(pathway==='grammar'){
   const levels=['Beginner','Intermediate','Advanced'];
   html=levels.map((level,index)=>{
    const id=level.toLowerCase(),label=t('level'+level);
    const here=resources.filter(r=>r.difficulty===level);
    const lessons=here.filter(r=>r.type==='lesson');
    const quizzes=here.filter(r=>r.type==='quiz');
    const body=[
     sublist(id+'-materi',t('groupLessons'),t('playlistLessonsDescription'),lessons),
     sublist(id+'-latihan',t('groupPractice'),t('playlistPracticeDescription'),quizzes)
    ].join('');
    return playlistAlbum({
     id,title:label,description:t(({Beginner:'playlistLevelBeginnerDescription',Intermediate:'playlistLevelIntermediateDescription',Advanced:'playlistLevelAdvancedDescription'})[level]),
     count:here.length,tone:tones.grammar[index],body
    });
   }).join('');
  }else if(pathway==='school'){
   html=[9,10,11,12].map((grade,index)=>{
    const here=resources.filter(r=>r.placements.some(x=>x.pathway==='school'&&x.grade===grade));
    const lessons=here.filter(r=>r.type==='lesson');
    const quizzes=here.filter(r=>r.type==='quiz');
    const id='grade-'+grade;
    const body=[
     sublist(id+'-materi',t('groupLessons'),t('playlistLessonsDescription'),lessons),
     sublist(id+'-latihan',t('groupPractice'),t('playlistPracticeDescription'),quizzes)
    ].join('');
    return playlistAlbum({
     id,title:t('grade')+' '+grade,
     description:t('playlistGradeDescription',{grade}),
     count:here.length,tone:tones.school[index],body
    });
   }).join('');
  }else if(pathway==='sas'){
   html=[9,10,11,12].map((grade,index)=>{
    const id='grade-'+grade;
    const here=resources.filter(r=>r.placements.some(x=>x.pathway==='sas'&&x.grade===grade));
    const body=[1,2].map(semester=>{
     const items=here.filter(r=>r.type==='quiz'&&r.placements.some(x=>x.pathway==='sas'&&x.grade===grade&&x.semester===semester));
     return sublist(
      `${id}-semester-${semester}`,
      t('semesterLabel',{n:semester}),
      t('playlistSemesterDescription',{n:semester}),
      items,
      t('sasEmpty')
     );
    }).join('');
    return playlistAlbum({
     id,title:t('grade')+' '+grade,
     description:t('playlistGradeDescription',{grade}),
     count:here.length,tone:tones.sas[index],body
    });
   }).join('');
  }else{
   const lessons=resources.filter(r=>r.type==='lesson');
   const quizzes=resources.filter(r=>r.type==='quiz');
   const practice=quizzes.filter(r=>r.examFormat!=='full');
   const mocks=quizzes.filter(r=>r.examFormat==='full');
   const body=[
    sublist('utbk-lessons',t('groupLessons'),t('playlistLessonsDescription'),lessons),
    sublist('utbk-practice',t('groupPractice'),t('playlistPracticeDescription'),practice),
    sublist('utbk-mocks',t('groupMocks'),t('playlistSimulationDescription'),mocks)
   ].join('');
   html=playlistAlbum({
    id:'utbk',title:t('navUtbk'),description:t('playlistUtbkDescription'),
    count:resources.length,tone:'rose',body
   });
  }

  target.innerHTML=html;
  for(const id of previousOpen){
   const section=document.getElementById(id);
   if(section?.tagName==='DETAILS')section.open=true;
  }

  if(pathway!=='sas'){
   const relevant=resources.filter(r=>r.type==='lesson');
   const completed=relevant.filter(r=>p.lessons?.[r.id]).length;
   const hero=document.querySelector('.pathway-hero');
   let summary=hero.querySelector('.pathway-progress-summary');
   if(!summary){summary=document.createElement('div');summary.className='pathway-progress-summary';hero.append(summary);}
   summary.innerHTML=`<span>${t('pathwayProgress',{done:completed,total:relevant.length})}</span><span class="pathway-progress-track" aria-hidden="true"><span style="width:${relevant.length?Math.round(100*completed/relevant.length):0}%"></span></span>`;
  }
 }

 // The old <details class="topic-fold"> / .simple-resources renderer is replaced
 // by nested playlist albums and independent Materi/Latihan sublists.
 function openForHash(){
  let id;
  try { id=decodeURIComponent(location.hash.slice(1)); } catch { return; }
  if(!id)return;
  const node=document.getElementById(id);
  if(node && node.tagName!=='DETAILS'){
   const first=document.getElementById(id+'-materi');
   if(first){
    for(let ancestor=first;ancestor&&ancestor!==target.parentElement;ancestor=ancestor.parentElement){
     if(ancestor.tagName==='DETAILS')ancestor.open=true;
    }
    requestAnimationFrame(()=>first.scrollIntoView({block:'start'}));
   }
   return;
  }
  if(!node)return;
  for(let ancestor=node;ancestor&&ancestor!==target.parentElement;ancestor=ancestor.parentElement){
   if(ancestor.tagName==='DETAILS')ancestor.open=true;
  }
  requestAnimationFrame(()=>node.scrollIntoView({block:'start'}));
 }

 draw();
 onLanguageChange(draw);
 document.querySelector('.pathway-hero-links')?.addEventListener('click',event=>{
  const anchor=event.target.closest('a');
  if(anchor?.hash===location.hash)openForHash();
 });
 requestAnimationFrame(openForHash);
 addEventListener('hashchange',openForHash);

 // Preserve older URL parameters and #grade-X / #beginner anchors.
 const legacy=new URLSearchParams(location.search);
 if(!location.hash){
  const section=pathway==='school'&&/^(9|10|11|12)$/.test(legacy.get('grade')||'')
   ?'grade-'+legacy.get('grade')
   :pathway==='grammar'&&['beginner','intermediate','advanced'].includes((legacy.get('difficulty')||'').toLowerCase())
    ?legacy.get('difficulty').toLowerCase():null;
  if(section)location.replace(location.pathname+'#'+section);
 }
}catch(e){
 target.innerHTML=`<div class="error" role="alert"><h2>${t('errorTitle')}</h2><p>${esc(e.message)}</p></div>`;
}
