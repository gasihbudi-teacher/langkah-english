import {resource,params,esc,blocks,formatIdText,link,progress,error,icon,pathIllustration,byResourceTitle} from './core.js';
import {t,initI18n,onLanguageChange,language} from './i18n.js';
import {translationDetails} from './translations.js';
initI18n();
try{
  const {meta:m,data:d,catalog:c}=await resource(params.get('id'),'lesson');
  document.title=m.title+' · Langkah English';
  const practiceAnswers=new Map();
  const guidedAnswers=new Map();
  const sort=(a,b)=>(a.order??1000)-(b.order??1000)||a.title.localeCompare(b.title);
  const primary=m.placements[0];
  const pathLabels={grammar:'navGrammar',school:'navSchool',utbk:'navUtbk',tka:'navTka'};
  const pathUrl=Object.hasOwn(pathLabels,primary.pathway) ? primary.pathway+'.html' : 'index.html';
  const backUrl=pathUrl+(primary.pathway==='school' && primary.grade ? '#grade-'+encodeURIComponent(primary.grade) : '');
  const same=c.resources.filter(r=>r.type==='lesson'&&r.placements.some(x=>x.pathway===primary.pathway&&(primary.pathway!=='school'||x.grade===primary.grade))).sort(sort);
  const here=same.findIndex(x=>x.id===m.id);
  const previous=here>0?same[here-1]:null;
  const following=here>=0&&here<same.length-1?same[here+1]:null;
const assessmentIds=new Set(d.assessments||[]);
  // Some lessons predate their quizzes. Use the catalog's reverse links for those lessons.
  const assessments=c.resources.filter(r=>r.type==='quiz' && (
    assessmentIds.size ? assessmentIds.has(r.id) : r.relatedLessons?.includes(m.id)
  )).sort(byResourceTitle);
  const related=(m.relatedLessons||[]).map(id=>c.resources.find(r=>r.id===id)).filter(Boolean).sort(byResourceTitle);
  const prerequisite=(m.prerequisites||[]).map(id=>c.resources.find(r=>r.id===id&&r.type==='lesson')).filter(Boolean);
  const summary=d.rangkuman;
  let activeView=null;
  let pendingAnchor=location.hash;

  function selectView(view) {
    activeView=view;
    if(view!=='full')document.body.classList.remove('focus-reading');
    document.querySelector('#content .reading').classList.toggle('compact-lesson-intro',view!=='full');
    document.querySelector('#lesson-view-cue').hidden=view!==null;
    document.querySelectorAll('[data-lesson-view-panel]').forEach(panel=>{
      panel.hidden=panel.dataset.lessonViewPanel!==view;
    });
    document.querySelector('#lesson-shared-content').hidden=view===null;
    document.querySelectorAll('[data-lesson-view]').forEach(button=>{
      button.setAttribute('aria-pressed',String(button.dataset.lessonView===view));
    });
  }

  function renderSummarySections(items) {
    const sections=[];
    let section={body:[]};
    for(const item of items){
      if(item.type==='heading'){
        if(section.title || section.body.length)sections.push(section);
        section={title:item.text,body:[]};
      }else if(item.type!=='text' || item.text.trim()!=='---' || item.idText){
        section.body.push(item);
      }
    }
    sections.push(section);

    return sections.map(({title,body})=>{
      const marker=title?.match(/^\s*(?:([0-9]+)[.)]|\(([0-9]+)\))\s+(?=\S)/);
      const heading=title ? `<h2 class="summary-section-title" lang="id">${marker
        ? `<span class="summary-section-number">${esc(marker[1] ?? marker[2])}</span><span>${formatIdText(title.slice(marker[0].length))}</span>`
        : formatIdText(title)}</h2>` : '';
      return `<section class="summary-section article-body">${heading}${blocks(body)}</section>`;
    }).join('');
  }

  function renderSummary() {
    const [meaning, ...points] = (summary.exampleExplanation || '').split('\n');
    const content=summary.blocks ? `<div class="summary-sections">${renderSummarySections(summary.blocks)}</div>` : `
      <h2>${t('summaryIdea')}</h2>
      <p lang="id">${formatIdText(summary.idea)}</p>
      <h2>${t('summaryExample')}</h2>
      <p lang="en" class="summary-example">${esc(summary.example)}</p>
      <p lang="id">${formatIdText(meaning)}</p>
      ${points.length ? `<ul lang="id">${points.map(point => `<li>${formatIdText(point)}</li>`).join('')}</ul>` : ''}
      ${summary.extra?`<details class="summary-disclosure"><summary lang="id">${esc(summary.extra.label)}</summary><p lang="id">${formatIdText(summary.extra.text)}</p></details>`:''}
    `;
    const grades = summary.gradeExamples ? `<section class="summary-grades" aria-labelledby="grade-examples-title">
      <h2 id="grade-examples-title">${t('gradeExamples')}</h2>
      ${Object.entries(summary.gradeExamples).map(([grade, item]) => `
        <details class="summary-disclosure">
          <summary>${t('gradeExampleLabel', {grade, phase: grade === '10' ? 'E' : 'F'})}</summary>
          <p lang="en" class="grade-example">${esc(item.example)}</p>
          <p lang="id">${formatIdText(item.explanation)}</p>
        </details>`).join('')}
    </section>` : '';
    const faq=summary.faq?.length ? `<section class="summary-faq" lang="id" aria-labelledby="summary-faq-title">
      <h2 id="summary-faq-title" lang="${language()}">${t('summaryFaq')}</h2>
      ${summary.faq.map(({question,answer})=>`<details class="summary-disclosure">
        <summary>${formatIdText(question)}</summary><p>${formatIdText(answer)}</p>
      </details>`).join('')}
    </section>` : '';
    return `<section id="lesson-summary-view" class="lesson-summary-view${summary.blocks ? ' lesson-summary-sectioned' : ''}" data-lesson-view-panel="summary" aria-label="${t('lessonSummaryView')}" hidden>${content}${grades}${faq}</section>`;
  }

  function render(){
    const practiceSection=`<section id="lesson-practice-view" class="lesson-practice-view" data-lesson-view-panel="practice" aria-label="${t('readPractice')}" hidden><div id="lesson-practice"><h2>${t('tryIt')}</h2><p class="lesson-practice-instruction" lang="id">${t('lessonPracticeInstruction')}</p><div id="practice"></div></div></section>`;
    document.querySelector('#content').innerHTML=`<article class="reading" data-track="${esc(primary.pathway)}">
    <a href="${esc(backUrl)}" class="page-back">← ${t('backPath')}</a>
    <div class="reading-intro">
      <div class="reading-path">${pathIllustration(primary.pathway)}<span>${t(pathLabels[primary.pathway])}${primary.grade ? ' · '+t('grade')+' '+esc(primary.grade) : ''}</span></div>
      <h1>${esc(m.title)}</h1><p>${esc(m.description)}</p>
      <div class="learning-meta"><span>${esc(t('difficulty'+m.difficulty))}</span>${m.estimatedMinutes?`<span>${icon('clock')} ${esc(m.estimatedMinutes)} ${t('minute')}</span>`:''}<span>${t('unofficial')}</span></div>
    </div>
    <div class="lesson-view-controls">
      <div class="lesson-view-buttons" role="group" aria-label="${t('lessonViews')}">
        <button type="button" data-lesson-view="summary" aria-controls="lesson-summary-view">${t('lessonSummaryView')}</button>
        <button type="button" data-lesson-view="full" aria-controls="lesson-full-view">${t('lessonFullView')}</button>
        <button type="button" data-lesson-view="practice" aria-controls="lesson-practice-view">${t('readPractice')}</button>
      </div>
    </div><p id="lesson-view-cue">${t('lessonViewCue')}</p>${renderSummary()}<div id="lesson-full-view" data-lesson-view-panel="full" hidden>
    ${d.blocks.some(b=>b.type==='vocabulary'&&b.position==='opening')?`<div class="article-body lesson-opening lesson-glossary">${blocks(d.blocks.filter(b=>b.type==='vocabulary'&&b.position==='opening'))}</div>`:''}
    <div class="article-body lesson-opening">${blocks(d.blocks.filter(b=>b.type==='definition'))}</div>
    <details class="panel objectives-panel"><summary>${t('objectives')}</summary><ul>${d.objectives.map(o=>`<li lang="id">${formatIdText(o)}</li>`).join('')}</ul></details>
    ${prerequisite.length?`<div class="notice">${t('prerequisite')}: ${prerequisite.map(r=>`<a href="${link(r.id,r.type)}">${esc(r.title)}</a>`).join(', ')}</div>`:''}
    <div class="article-body">${blocks(d.blocks.filter(b=>b.type!=='definition'&&b.type!=='vocabulary'))}</div>

    ${d.blocks.some(b=>b.type==='vocabulary'&&b.position!=='opening')?`<div class="article-body lesson-vocabulary">${blocks(d.blocks.filter(b=>b.type==='vocabulary'&&b.position!=='opening'))}</div>`:''}
    </div>${practiceSection}<div id="lesson-shared-content" hidden>
    <section class="panel complete-box"><h2>${t('nextStep')}</h2>${assessments.map(r=>`<p><a class="button button-outline" href="${link(r.id,'quiz')}">${esc(r.title)} ${icon('arrow')}</a></p>`).join('')}
    <div class="toolbar"><button type="button" id="complete">${icon('check')} ${t('completeLesson')}</button></div><p id="completion" role="status" class="muted"></p></section>
    <nav class="lesson-links" aria-label="${t('related')}">${previous?`<a href="${link(previous.id)}" class="button button-outline">← ${t('previousLesson')}</a>`:'<span></span>'}${following?`<a href="${link(following.id)}" class="button button-outline">${t('nextLesson')} →</a>`:''}</nav>
    ${related.length?`<section class="panel"><h2>${t('related')}</h2>${related.map(r=>`<p><a href="${link(r.id,r.type)}">${esc(r.title)} ${icon('arrow')}</a></p>`).join('')}</section>`:''}</div></article>`;


    // V10 reader tools operate on the rendered V9 blocks without changing lesson content.
    const reading=document.querySelector('#content .reading');
    const targets=[
      ['readOverview',reading.querySelector('.concept-definition')],
      ['readGuide',reading.querySelector('.scaffold-guide')],
      ['readExamples',reading.querySelector('.example-section')],
      ['readPractice',reading.querySelector('#practice')],
      ['readVocabulary',reading.querySelector('.lesson-vocabulary')],
      ['readNext',reading.querySelector('.complete-box')]
    ].filter(([,element])=>element);
    for(const [key,element] of targets)if(!element.id)element.id='read-'+key;
    const tools=document.createElement('nav');tools.className='lesson-tools';
    tools.setAttribute('aria-label',t('readingContents'));
    tools.innerHTML=`<details class="reader-index"><summary><span class="lesson-tools-text">${t('readingContents')}</span></summary><div class="lesson-toc">${targets.map(([key,element])=>`<a href="#${element.id}">${t(key)}</a>`).join('')}</div></details><button class="focus-button" type="button" aria-pressed="false"></button>`;
    reading.querySelector('#lesson-full-view').prepend(tools);
    reading.querySelectorAll('[data-lesson-view]').forEach(button=>{
      button.addEventListener('click',()=>{
        selectView(activeView===button.dataset.lessonView ? null : button.dataset.lessonView);
        activeFocus();
        if(activeView && pendingAnchor){
          const target=openLinkedDetails(pendingAnchor);
          if(target){
            pendingAnchor='';
            target.scrollIntoView();
          }
        }
        updateReadingProgress();
      });
    });
    selectView(activeView);
    const focusButton=tools.querySelector('.focus-button');
    const activeFocus=()=>{
      focusButton.textContent=document.body.classList.contains('focus-reading')?t('exitFocus'):t('focusMode');
      focusButton.setAttribute('aria-pressed',String(document.body.classList.contains('focus-reading')));
    };
    activeFocus();focusButton.addEventListener('click',()=>{document.body.classList.toggle('focus-reading');activeFocus();});
    if(!document.querySelector('#reading-progress')){
      const bar=document.createElement('div');bar.id='reading-progress';bar.setAttribute('aria-hidden','true');bar.innerHTML='<span></span>';document.body.append(bar);
    }
    const updateReadingProgress=()=>{
      const rect=reading.getBoundingClientRect();
      const total=Math.max(1,reading.offsetHeight-innerHeight*.55);
      const passed=Math.min(total,Math.max(0,-rect.top+innerHeight*.28));
      const bar=document.querySelector('#reading-progress span');if(bar)bar.style.width=Math.round(passed/total*100)+'%';
    };
    if(window.__langkahReadingScrollHandler){removeEventListener('scroll',window.__langkahReadingScrollHandler);removeEventListener('resize',window.__langkahReadingScrollHandler);}
    window.__langkahReadingScrollHandler=()=>requestAnimationFrame(updateReadingProgress);
    addEventListener('scroll',window.__langkahReadingScrollHandler,{passive:true});addEventListener('resize',window.__langkahReadingScrollHandler);
    updateReadingProgress();

    // Guided checks are formative only: no exam score, no persistence, no time pressure.
    document.querySelectorAll('[data-guided-check]').forEach(box=>{
      const output=box.querySelector('.checkpoint-result');const correct=Number(box.querySelector('[data-check-answer]').dataset.checkAnswer);
      const id=box.dataset.guidedCheck;
      const showAnswer=(choice)=>{
        box.querySelectorAll('[data-check-choice]').forEach(other=>other.setAttribute('aria-pressed',String(Number(other.dataset.checkChoice)===choice)));
        output.hidden=false;output.dataset.correct=String(choice===correct);
        output.innerHTML=`<strong>${t(choice===correct?'guidedRight':'guidedRetry')}</strong> ${box.querySelector('.checkpoint-solution').innerHTML}`;
      };
      box.querySelectorAll('[data-check-choice]').forEach(button=>button.addEventListener('click',()=>{
        const choice=Number(button.dataset.checkChoice);
        guidedAnswers.set(id,choice);showAnswer(choice);
      }));
      if(guidedAnswers.has(id))showAnswer(guidedAnswers.get(id));
      const hint=box.querySelector('[data-check-hint]'),tip=box.querySelector('.checkpoint-hint-text');
      hint.addEventListener('click',()=>{tip.hidden=!tip.hidden;hint.setAttribute('aria-expanded',String(!tip.hidden))});
    });
    const target=document.querySelector('#practice');
    if(!(d.practice||[]).length)target.innerHTML=`<p class="muted">${t('noPractice')}</p>`;
    (d.practice||[]).forEach((q,i)=>{const section=document.createElement('div');section.className='panel';section.innerHTML=`<h3>${i+1}. ${esc(q.prompt)}</h3>${translationDetails(q)}<div class="choices" role="group" aria-label="${t('question')} ${i+1}">${q.choices.map((v,n)=>`<button type="button" class="choice" data-answer="${n}" aria-pressed="${practiceAnswers.get(q.id)===n}">${esc(v)}</button>`).join('')}</div><p class="inline-feedback" role="status" hidden></p>`;
      const feedback=section.querySelector('[role="status"]');const showFeedback=()=>{const value=practiceAnswers.get(q.id);feedback.hidden=!Number.isInteger(value);feedback.dataset.correct=String(value===q.answer);if(!feedback.hidden)feedback.innerHTML='<strong>'+esc(value===q.answer?t('correct'):t('notQuite'))+'</strong> '+formatIdText(q.explanation)};section.querySelectorAll('[data-answer]').forEach(btn=>btn.onclick=()=>{practiceAnswers.set(q.id,Number(btn.dataset.answer));section.querySelectorAll('[data-answer]').forEach(x=>x.setAttribute('aria-pressed',String(x===btn)));showFeedback()});showFeedback();target.append(section)});
    const completion=document.querySelector('#completion');function status(){if(progress.read().lessons?.[m.id])completion.textContent=t('alreadyComplete');else completion.textContent=''}status();document.querySelector('#complete').onclick=()=>{if(!progress.read().lessons?.[m.id])progress.complete(m.id,m.title);completion.textContent=t('justComplete')};
  }
  function openLinkedDetails(hash, revealPanel=false) {
    if (!hash) return;
    let id;
    try { id = decodeURIComponent(hash.slice(1)); } catch { return; }
    const target = document.getElementById(id);
    if(!target)return;
    const panel=target.closest('[data-lesson-view-panel]');
    if(revealPanel && panel?.hidden)selectView(panel.dataset.lessonViewPanel);
    if(target.closest('[hidden]'))return;
    for (let current=target; current; current=current.parentElement) {
      if (current instanceof HTMLDetailsElement) current.open=true;
    }
    return target;
  }
  render();
  onLanguageChange(()=>{
    // A language switch rebuilds the same lesson in the same authored order.
    // Keep transient work here only. A fresh visit must start with closed panels.
    const reading = document.querySelector('#content');
    const open = [...reading.querySelectorAll('details')].map(item=>item.open);
    const writing = [...reading.querySelectorAll('.writing-self-check textarea')].map(field=>field.value);
    const hints = [...reading.querySelectorAll('[data-check-hint]')].map(button=>button.getAttribute('aria-expanded')==='true');
    render();
    reading.querySelectorAll('details').forEach((item,i)=>{item.open = open[i] ?? false});
    reading.querySelectorAll('.writing-self-check textarea').forEach((field,i)=>{field.value = writing[i] ?? ''});
    reading.querySelectorAll('[data-check-hint]').forEach((button,i)=>{
      if(hints[i])button.click();
    });
    window.__langkahReadingScrollHandler();
  });
  addEventListener('hashchange',()=>{
    const target=openLinkedDetails(location.hash,true);
    pendingAnchor=target ? '' : location.hash;
  });
  document.querySelector('#content').addEventListener('click',event=>{
    const link=event.target.closest('a[href^="#"]');
    if(link)openLinkedDetails(link.hash,true);
  });
}catch(e){error(e)}
