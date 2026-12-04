import {getCatalog,esc,progress,quizDrafts,byResourceTitle,compareTitles} from './core.js';
import {t,initI18n,onLanguageChange} from './i18n.js';
import {playlistAlbum,playlistSublist,playlistTrackList} from './playlist-ui.js';
initI18n();
// Planned sequence from the 2026-10-26 blueprint. V13-C5 publishes all ten modules; V13-D adds three full practice simulations.
export const tkaModules=[
 ['TKA-01','Jembatan TKA: Dari Kalimat ke Bacaan',12,'tkaFoundations'],
 ['TKA-02','Menemukan Informasi Tersurat dan Parafrasa',9,'tkaTextual'],
 ['TKA-03','Mengelompokkan, Membuat Kerangka, Meringkas, dan Mensintesis',11,'tkaTextual'],
 ['TKA-04','Kosakata, Kata Rujukan, dan Penghubung dalam Konteks',10,'tkaTextual'],
 ['TKA-05','Menyimpulkan Ide Utama Tersirat, Tujuan, Pembaca, dan Pesan',11,'tkaInferential'],
 ['TKA-06','Inferensi Hubungan, Sebab–Akibat, Karakter, dan Prediksi',14,'tkaInferential'],
 ['TKA-07','Mengevaluasi Fakta, Opini, dan Kecukupan Bukti',12,'tkaEvaluation'],
 ['TKA-08','Mengapresiasi Tokoh, Makna, dan Pilihan Bahasa',10,'tkaEvaluation'],
 ['TKA-09','Membaca Lima Jenis Teks TKA',14,'tkaTransfer'],
 ['TKA-10','Memahami Bentuk Soal dan Berlatih Mandiri',9,'tkaTransfer'],
];
const supportIds=['sentence-structure','reading-bridge','reading-strategies','grade12-critical-reading','grade11-exposition-evidence','grade12-compare-arguments','grade10-descriptive','grade9-narrative'];
const modules=document.querySelector('#tka-module-list');
const target=document.querySelector('#tka-support-list');
const newQuizzes=document.querySelector('#tka-new-quizzes');
const newMocks=document.querySelector('#tka-mock-list');
const mockIds=['tka-mock-a','tka-mock-b','tka-mock-c'];
const groupTones=['blue','purple','amber','green','rose'];
let tkaMocks=[];
const published={
 'TKA-01':['tka-reading-foundations','tka-reading-foundations-practice'],
 'TKA-02':['tka-explicit-information','tka-explicit-information-practice'],
 'TKA-03':['tka-classify-outline-summarize-synthesize','tka-classify-outline-summarize-synthesize-practice'],
 'TKA-04':['tka-context-vocabulary-reference-connectors','tka-context-vocabulary-reference-connectors-practice'],
 'TKA-05':['tka-implied-ideas-audience-purpose-message','tka-implied-ideas-audience-purpose-message-practice'],
 'TKA-06':['tka-inference-cause-character-prediction','tka-inference-cause-character-prediction-practice'],
 'TKA-07':['tka-evaluating-facts-opinions-evidence','tka-evaluating-facts-opinions-evidence-practice'],
 'TKA-08':['tka-narrative-appreciation','tka-narrative-appreciation-practice'],
 'TKA-09':['tka-five-text-genres','tka-five-text-genres-practice'],
 'TKA-10':['tka-question-formats-independent-practice','tka-question-formats-independent-practice-practice'],
};
let items=[],tkaLessons=[],tkaQuizzes=[];

function withoutModuleCode(resource){
 return {...resource,title:resource.title.replace(/^(?:Latihan )?TKA-\d+ · /,'')};
}

function renderModuleGroup(key,index,record,drafts){
 const groupModules=tkaModules
  .filter(module=>module[3]===key)
  .sort((a,b)=>compareTitles(a[1],b[1]));
 const lessons=[],quizzes=[];
 for(const [moduleId] of groupModules){
  const paths=published[moduleId];
  if(!paths)continue;
  const lesson=tkaLessons.find(item=>item.id===paths[0]);
  const quiz=tkaQuizzes.find(item=>item.id===paths[1]);
  if(lesson)lessons.push(lesson);
  if(quiz)quizzes.push(quiz);
 }
 const detailFor=r=>t('difficulty'+r.difficulty);
 const body=[
  playlistSublist({
   id:`${key}-materi`,title:t('groupLessons'),description:t('playlistLessonsDescription'),
   items:lessons.sort(byResourceTitle).map(withoutModuleCode),record,drafts,path:'tka',detailFor,
   emptyMessage:t('gradeEmpty')
  }),
  playlistSublist({
   id:`${key}-latihan`,title:t('groupPractice'),description:t('playlistPracticeDescription'),
   items:quizzes.sort(byResourceTitle).map(withoutModuleCode),record,drafts,path:'tka',detailFor,
   emptyMessage:t('gradeEmpty')
  })
 ].join('');
 return playlistAlbum({
  id:`tka-${key}`,title:t(key),
  count:lessons.length+quizzes.length,tone:groupTones[index],body,
  className:'playlist-module-group'
 });
}

function draw(){
 const record=progress.read(),drafts=quizDrafts();
 const openGroups=new Set([...modules.querySelectorAll('details[open]')].map(panel=>panel.id));
 const groups=[...new Set(tkaModules.map(module=>module[3]))].sort((a,b)=>compareTitles(t(a),t(b)));
 modules.innerHTML=groups.map((key,index)=>renderModuleGroup(key,index,record,drafts)).join('');
 for(const id of openGroups){
  const node=document.getElementById(id);
  if(node?.tagName==='DETAILS')node.open=true;
 }
 document.querySelector('#tka-support-progress').textContent=t('tkaSupportCount',{done:items.filter(resource=>record.lessons?.[resource.id]).length,total:items.length});
 target.innerHTML=items.length
  ? playlistTrackList(items,record,drafts,'tka',resource=>t('difficulty'+resource.difficulty))
  : `<p class="notice" role="alert">${esc(t('tkaEmpty'))}</p>`;
 newQuizzes.innerHTML=playlistTrackList(
  tkaQuizzes.map(withoutModuleCode),
  record,drafts,'tka',resource=>t('difficulty'+resource.difficulty)
 );
 newMocks.innerHTML=tkaMocks.length
  ? playlistTrackList(tkaMocks,record,drafts,'tka',resource=>t('difficulty'+resource.difficulty))
  : `<p class="notice">${esc(t('tkaMockEmpty'))}</p>`;
}
try{
 const catalog=await getCatalog();
 if(!catalog.pathways.some(path=>path.id==='tka'))throw Error('TKA pathway is not registered');
 items=supportIds.map(id=>catalog.resources.find(resource=>resource.id===id&&resource.type==='lesson'&&resource.placements.some(placement=>placement.pathway==='tka'))).filter(Boolean).sort(byResourceTitle);
 tkaLessons=Object.values(published).map(([id])=>catalog.resources.find(resource=>resource.id===id&&resource.type==='lesson'&&resource.placements.some(placement=>placement.pathway==='tka'))).filter(Boolean).sort(byResourceTitle);
 tkaQuizzes=Object.values(published).map(([,id])=>catalog.resources.find(resource=>resource.id===id&&resource.type==='quiz'&&resource.placements.some(placement=>placement.pathway==='tka'))).filter(Boolean).sort(byResourceTitle);
 tkaMocks=mockIds.map(id=>catalog.resources.find(resource=>resource.id===id&&resource.type==='quiz'&&resource.placements.some(placement=>placement.pathway==='tka'))).filter(Boolean).sort(byResourceTitle);
 draw();onLanguageChange(draw);
 function revealNode(group){
  if(!group)return;
  for(let ancestor=group;ancestor&&ancestor!==document.body;ancestor=ancestor.parentElement){
   if(ancestor.tagName==='DETAILS')ancestor.open=true;
  }
  requestAnimationFrame(()=>group.scrollIntoView({block:'start'}));
 }
 function revealGroup(){
  const id=location.hash.slice(1);
  revealNode(document.getElementById(id==='tka-new'?'tka-modules':id));
 }
 revealGroup();
 addEventListener('hashchange',revealGroup);
 document.querySelector('.pathway-hero-links')?.addEventListener('click',event=>{
  const anchor=event.target.closest('a');
  if(anchor)revealNode(document.getElementById(anchor.hash.slice(1)));
 });
}catch(error){
 target.innerHTML=`<p class="error" role="alert">${esc(error.message)}</p>`;
 modules.innerHTML=`<p class="error" role="alert">${esc(error.message)}</p>`;
 newQuizzes.innerHTML='';
 newMocks.innerHTML='';
}
