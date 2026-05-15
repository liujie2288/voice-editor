export const PINYIN_MAP = {
  我: 'wǒ', 想: 'xiǎng', 创: 'chuàng', 建: 'jiàn', 一: 'yī', 个: 'gè', 编: 'biān', 辑: 'jí', 器: 'qì',
  可: 'kě', 以: 'yǐ', 显: 'xiǎn', 示: 'shì', 文: 'wén', 本: 'běn', 的: 'de', 注: 'zhù', 音: 'yīn',
  将: 'jiāng', 大: 'dà', 段: 'duàn', 章: 'zhāng', 转: 'zhuǎn', 换: 'huàn', 成: 'chéng', 声: 'shēng',
  添: 'tiān', 加: 'jiā', 停: 'tíng', 顿: 'dùn', 等: 'děng', 今: 'jīn', 天: 'tiān', 学: 'xué', 习: 'xí',
  中: 'zhōng', 国: 'guó', 话: 'huà', 语: 'yǔ', 很: 'hěn', 好: 'hǎo', 读: 'dú', 听: 'tīng', 故: 'gù', 事: 'shì'
};

export const DEFAULT_TEXT = '我想创建一个编辑器，可以显示文本的注音，可以将一大段文章转换成声音，可以添加注音，停顿等。';

export function isCjk(char) {
  return /[\u3400-\u9fff]/u.test(char);
}

export function annotateText(text, custom = {}) {
  const map = { ...PINYIN_MAP, ...custom };
  return Array.from(text).map((char, index) => ({
    id: `${char}-${index}`,
    char,
    pinyin: isCjk(char) ? (map[char] || '') : '',
    pause: punctuationPause(char)
  }));
}

export function punctuationPause(char) {
  if ('。！？!?'.includes(char)) return 700;
  if ('，、；;：:'.includes(char)) return 350;
  return 0;
}

export function insertPauseToken(text, milliseconds = 500, position = text.length) {
  const safePause = Math.max(100, Math.min(5000, Number(milliseconds) || 500));
  const safePosition = Math.max(0, Math.min(text.length, Number(position) || 0));
  return `${text.slice(0, safePosition)}[pause:${safePause}]${text.slice(safePosition)}`;
}

export function parseSpeechSegments(text) {
  const segments = [];
  const tokenRegex = /\[pause:(\d{2,5})\]/g;
  let cursor = 0;
  let match;

  while ((match = tokenRegex.exec(text)) !== null) {
    if (match.index > cursor) {
      segments.push({ type: 'text', value: text.slice(cursor, match.index) });
    }
    segments.push({ type: 'pause', value: Number(match[1]) });
    cursor = match.index + match[0].length;
  }

  if (cursor < text.length) {
    segments.push({ type: 'text', value: text.slice(cursor) });
  }

  return segments.filter(segment => segment.type === 'pause' || segment.value.trim().length > 0);
}

export function annotationMapFromRows(rows) {
  return rows.reduce((acc, row) => {
    if (row.char && row.pinyin) acc[row.char] = row.pinyin;
    return acc;
  }, {});
}
