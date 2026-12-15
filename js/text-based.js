import {error,esc,getCatalog,progress,quizDrafts,byResourceTitle,compareTitles} from './core.js';
import {initI18n,onLanguageChange,t} from './i18n.js';
import {playlistAlbum,playlistTrackList} from './playlist-ui.js';

const pathway='text-based';
const groups=[
 ['central-meaning','textCentralMeaning'],
 ['writer-purpose','textWriterPurpose'],
 ['information','textInformation'],
 ['inference','textInference'],
 ['words-references','textWordsReferences'],
 ['organization','textOrganization'],
];
const bands=['Pre-A1','A1','A2','B1','B1–B2','B2'];
const container=document.querySelector('#resources');
const tones=['blue','purple','amber','green','rose','teal'];

initI18n();

try{
 const catalog=await getCatalog();
 const quizzesBySkill=new Map(groups.map(([code])=>[code,[]]));
 for(const quiz of catalog.resources){
  for(const placement of quiz.placements){
   if(placement.pathway===pathway)quizzesBySkill.get(placement.skillGroup)?.push({quiz,level:placement.level});
  }
 }
 const hasUpcomingLevels=[...quizzesBySkill.values()].some(quizzes=>quizzes.length<bands.length);

 function render(){
  const openGroups=new Set([...container.querySelectorAll('details[open]')].map(panel=>panel.id));
  const record=progress.read(),drafts=quizDrafts();
  const sortedGroups=[...groups].sort((a,b)=>compareTitles(t(a[1]),t(b[1])));
  container.innerHTML=sortedGroups.map(([code,label],index)=>{
   const quizzes=[...quizzesBySkill.get(code)].sort((a,b)=>byResourceTitle(a.quiz,b.quiz));
   const items=quizzes.map(({quiz})=>quiz);
   const rows=playlistTrackList(items,record,drafts,pathway,quiz=>{
    const entry=quizzes.find(item=>item.quiz.id===quiz.id);
    return t('textLevel',{level:entry.level,band:bands[entry.level-1]});
   });
   return playlistAlbum({
    id:code,title:t(label),description:t(label+'Desc'),
    count:items.length,tone:tones[index],
    body:rows||`<p class="playlist-empty">${esc(t('textUpcoming'))}</p>`
   });
  }).join('')+(hasUpcomingLevels?`<p>${t('textUpcoming')}</p>`:'');
  for(const id of openGroups){
   const panel=document.getElementById(id);
   if(panel?.tagName==='DETAILS')panel.open=true;
  }
 }

 render();
 onLanguageChange(render);
 addEventListener('pageshow',event=>{if(event.persisted)render()});
}catch(e){
 error(e);
}
