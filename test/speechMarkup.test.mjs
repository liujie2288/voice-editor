import assert from 'node:assert/strict';
import test from 'node:test';
import { annotateText, insertPauseToken, parseSpeechSegments, punctuationPause } from '../src/speechMarkup.js';

test('annotateText adds default and custom pinyin for CJK characters', () => {
  const result = annotateText('我行', { 行: 'háng' });
  assert.equal(result[0].pinyin, 'wǒ');
  assert.equal(result[1].pinyin, 'háng');
});

test('insertPauseToken clamps pause duration and inserts at position', () => {
  assert.equal(insertPauseToken('你好世界', 9999, 2), '你好[pause:5000]世界');
  assert.equal(insertPauseToken('你好', 50, -1), '[pause:100]你好');
});

test('parseSpeechSegments separates text and pauses', () => {
  assert.deepEqual(parseSpeechSegments('你好[pause:300]世界'), [
    { type: 'text', value: '你好' },
    { type: 'pause', value: 300 },
    { type: 'text', value: '世界' }
  ]);
});

test('punctuationPause maps Chinese punctuation to pauses', () => {
  assert.equal(punctuationPause('，'), 350);
  assert.equal(punctuationPause('。'), 700);
  assert.equal(punctuationPause('字'), 0);
});
