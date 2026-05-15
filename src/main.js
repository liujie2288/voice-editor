import { DEFAULT_TEXT, annotateText, annotationMapFromRows, insertPauseToken, parseSpeechSegments } from './speechMarkup.js';

const state = {
  text: DEFAULT_TEXT,
  rows: [
    { char: '器', pinyin: 'qì' },
    { char: '顿', pinyin: 'dùn' }
  ],
  speaking: false,
  cancelled: false
};

const els = {
  textarea: document.querySelector('#article-text'),
  preview: document.querySelector('#ruby-preview'),
  summary: document.querySelector('#segment-summary'),
  annotationList: document.querySelector('#annotation-list'),
  pauseMs: document.querySelector('#pause-ms'),
  speak: document.querySelector('#speak-text'),
  stop: document.querySelector('#stop-speaking'),
  insertPause: document.querySelector('#insert-pause'),
  addAnnotation: document.querySelector('#add-annotation'),
  rate: document.querySelector('#voice-rate'),
  pitch: document.querySelector('#voice-pitch'),
  rateValue: document.querySelector('#rate-value'),
  pitchValue: document.querySelector('#pitch-value'),
  speechState: document.querySelector('#speech-state'),
  activeSegment: document.querySelector('#active-segment')
};

function escapeHtml(value) {
  return value.replace(/[&<>'"]/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char]));
}

function wait(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function renderPreview() {
  const customMap = annotationMapFromRows(state.rows);
  const annotated = annotateText(state.text, customMap);
  const segments = parseSpeechSegments(state.text);

  els.preview.innerHTML = annotated.map(item => {
    if (item.pinyin) return `<ruby>${escapeHtml(item.char)}<rt>${escapeHtml(item.pinyin)}</rt></ruby>`;
    const className = item.pause ? ' class="pause-mark"' : '';
    return `<span${className}>${escapeHtml(item.char)}</span>`;
  }).join('');
  els.summary.textContent = `已识别 ${segments.length} 个朗读片段（文字和停顿）。`;
}

function renderAnnotations() {
  els.annotationList.innerHTML = '';
  state.rows.forEach((row, index) => {
    const wrapper = document.createElement('div');
    wrapper.className = 'annotation-row';
    wrapper.innerHTML = `
      <input aria-label="汉字" placeholder="字" maxlength="1" value="${escapeHtml(row.char)}" />
      <input aria-label="注音" placeholder="pinyin / zhùyīn" maxlength="24" value="${escapeHtml(row.pinyin)}" />
      <button class="ghost" type="button">删除</button>
    `;
    const [charInput, pinyinInput, removeButton] = wrapper.children;
    charInput.addEventListener('input', event => {
      state.rows[index].char = event.target.value.slice(0, 1);
      renderPreview();
    });
    pinyinInput.addEventListener('input', event => {
      state.rows[index].pinyin = event.target.value.slice(0, 24);
      renderPreview();
    });
    removeButton.addEventListener('click', () => {
      state.rows.splice(index, 1);
      renderAnnotations();
      renderPreview();
    });
    els.annotationList.append(wrapper);
  });
}

function setSpeechStatus(speaking, message) {
  state.speaking = speaking;
  els.speechState.textContent = speaking ? '正在朗读' : '待机';
  els.activeSegment.textContent = message;
  els.speak.disabled = speaking;
  els.stop.disabled = !speaking;
}

async function speakArticle() {
  if (!('speechSynthesis' in window)) {
    setSpeechStatus(false, '当前浏览器不支持语音合成，请使用 Chrome、Edge 或 Safari。');
    return;
  }

  window.speechSynthesis.cancel();
  state.cancelled = false;
  setSpeechStatus(true, '开始生成声音…');

  for (const segment of parseSpeechSegments(state.text)) {
    if (state.cancelled) break;
    if (segment.type === 'pause') {
      els.activeSegment.textContent = `停顿 ${segment.value} 毫秒`;
      await wait(segment.value);
      continue;
    }

    els.activeSegment.textContent = segment.value;
    await new Promise(resolve => {
      const utterance = new SpeechSynthesisUtterance(segment.value);
      utterance.lang = 'zh-CN';
      utterance.rate = Number(els.rate.value);
      utterance.pitch = Number(els.pitch.value);
      utterance.onend = resolve;
      utterance.onerror = resolve;
      window.speechSynthesis.speak(utterance);
    });
  }

  setSpeechStatus(false, state.cancelled ? '已停止朗读' : '朗读完成');
}

function stopSpeaking() {
  state.cancelled = true;
  window.speechSynthesis?.cancel();
  setSpeechStatus(false, '已停止朗读');
}

els.textarea.value = state.text;
els.textarea.addEventListener('input', event => {
  state.text = event.target.value;
  renderPreview();
});
els.insertPause.addEventListener('click', () => {
  const position = els.textarea.selectionStart ?? state.text.length;
  state.text = insertPauseToken(state.text, els.pauseMs.value, position);
  els.textarea.value = state.text;
  els.textarea.focus();
  renderPreview();
});
els.addAnnotation.addEventListener('click', () => {
  state.rows.push({ char: '', pinyin: '' });
  renderAnnotations();
});
els.rate.addEventListener('input', event => { els.rateValue.textContent = event.target.value; });
els.pitch.addEventListener('input', event => { els.pitchValue.textContent = event.target.value; });
els.speak.addEventListener('click', speakArticle);
els.stop.addEventListener('click', stopSpeaking);

renderAnnotations();
renderPreview();
