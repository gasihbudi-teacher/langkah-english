import {esc,link,resourceStatus} from './core.js';
import {t} from './i18n.js';

const allowedTones = new Set(['blue','purple','amber','green','rose','teal','slate']);

export function playlistCount(count) {
  return t('playlistCount', {n: count});
}

export function playlistCover(tone='blue') {
  const safeTone = allowedTones.has(tone) ? tone : 'blue';
  return `<span class="playlist-cover tone-${safeTone}" aria-hidden="true"></span>`;
}

export function playlistTrack(resource, record, drafts, path, detail='') {
  const type = resource.type === 'lesson'
    ? t('studyMaterials')
    : resource.kind === 'test' ? t('topicTests') : t('practiceExercises');
  const meta = [detail, type].filter(Boolean).join(' · ');
  const action = resource.type === 'lesson' ? t('tkaOpenLesson') : t('tkaOpenQuiz');
  return `<li class="playlist-track-item" data-track="${esc(path)}">
    <a class="playlist-track" href="${link(resource.id, resource.type)}" aria-label="${esc(`${action}: ${resource.title}`)}">
      <span class="playlist-play" aria-hidden="true"><svg viewBox="0 0 24 24" focusable="false"><path d="M8 5.7c0-.8.9-1.3 1.6-.9l9.1 6.2a1.2 1.2 0 0 1 0 2L9.6 19.2c-.7.5-1.6 0-1.6-.9V5.7Z"/></svg></span>
      <span class="playlist-track-copy">
        <span class="playlist-track-title">${esc(resource.title)}</span>
        <span class="playlist-track-description">${esc(resource.description)}</span>
        <span class="playlist-track-meta">${meta ? `<span>${esc(meta)}</span>` : ''}${resourceStatus(resource, record, drafts)}</span>
      </span>
      <span class="playlist-track-arrow" aria-hidden="true">›</span>
    </a>
  </li>`;
}

export function playlistTrackList(items, record, drafts, path, detailFor=resource => '') {
  return items.length
    ? `<ul class="playlist-tracklist">${items.map(resource => playlistTrack(resource, record, drafts, path, detailFor(resource))).join('')}</ul>`
    : '';
}

export function playlistSublist({id,title,description='',items=[],record,drafts,path,detailFor=resource => '',emptyMessage=''}) {
  return `<details class="playlist-sublist" id="${esc(id)}">
    <summary>
      <span class="playlist-sublist-icon" aria-hidden="true"><span></span><span></span><span></span></span>
      <span class="playlist-sublist-copy">
        <span class="playlist-sublist-title">${esc(title)}</span>
        ${description ? `<span class="playlist-sublist-description">${esc(description)}</span>` : ''}
      </span>
      <span class="playlist-count">${esc(playlistCount(items.length))}</span>
      <span class="playlist-chevron" aria-hidden="true"></span>
    </summary>
    <div class="playlist-sublist-body">
      ${playlistTrackList(items, record, drafts, path, detailFor)}
      ${items.length ? '' : `<p class="playlist-empty">${esc(emptyMessage)}</p>`}
    </div>
  </details>`;
}

export function playlistAlbum({id,title,description='',count=0,tone='blue',body='',className=''}) {
  return `<details class="playlist-album ${esc(className)}" id="${esc(id)}">
    <summary>
      ${playlistCover(tone)}
      <span class="playlist-album-copy">
        <span class="playlist-album-title">${esc(title)}</span>
        ${description ? `<span class="playlist-album-description">${esc(description)}</span>` : ''}
      </span>
      <span class="playlist-count">${esc(playlistCount(count))}</span>
      <span class="playlist-chevron" aria-hidden="true"></span>
    </summary>
    <div class="playlist-album-body">${body}</div>
  </details>`;
}
