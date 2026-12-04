const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

const ARABIC_MONTHS = [
  'كانون الثاني',
  'شباط',
  'آذار',
  'نيسان',
  'أيّار',
  'حزيران',
  'تمّوز',
  'آب',
  'أيلول',
  'تشرين الأول',
  'تشرين الثاني',
  'كانون الأول',
];

export function toArabicDigits(value) {
  return String(value ?? '').replace(/\d/g, (d) => ARABIC_DIGITS[Number(d)]);
}

export function formatArabicNumber(n) {
  const num = Number(n) || 0;
  return toArabicDigits(num.toLocaleString('en-US'));
}

export function formatArabicDate(dateStr) {
  if (!dateStr) return '';
  const match = String(dateStr).match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return toArabicDigits(dateStr);
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const monthName = ARABIC_MONTHS[month - 1] || '';
  return `${toArabicDigits(day)} ${monthName} ${toArabicDigits(year)}`;
}

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function stripHtml(html) {
  return String(html ?? '')
    .replace(/\[(?:youtube|audio|wpvideo|contact-form|contact-field)[^\]]*\]/gi, ' ')
    .replace(/\[\/?(?:quote|caption)[^\]]*\]/gi, ' ')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/\s+/g, ' ')
    .trim();
}

export function makeExcerpt(html, maxChars = 190) {
  const plain = stripHtml(html).replace(/\s*\*\s?\*\s?\*\s*/g, ' / ');
  if (plain.length <= maxChars) return plain;
  const cut = plain.slice(0, maxChars);
  const lastSpace = cut.lastIndexOf(' ');
  return `${(lastSpace > 80 ? cut.slice(0, lastSpace) : cut).trim()}…`;
}

export function normalizeArabicSearch(str) {
  return String(str ?? '')
    .replace(/[\u064B-\u065F\u0670\u0640]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .toLowerCase()
    .trim();
}

export const TATWEEL = 'ـ';

// Letters that join on both sides, so a tatweel may follow them.
const DUAL_JOINING = new Set('بتثجحخسشصضطظعغفقكلمنهيىئ');
const ARABIC_LETTER = /[\u0621-\u064A]/;
const ARABIC_MARK = /[\u064B-\u065F\u0670]/;

// Where a calligrapher would stretch: in the last word that allows it, past its definite
// article, never between lam and alef (they form one ligature).
export function kashidaSplit(text) {
  const chars = [...String(text ?? '')];
  const words = [];
  let start = null;
  chars.forEach((ch, i) => {
    if (/\s/.test(ch)) {
      if (start !== null) words.push([start, i]);
      start = null;
    } else if (start === null) start = i;
  });
  if (start !== null) words.push([start, chars.length]);

  for (let w = words.length - 1; w >= 0; w--) {
    const [from, to] = words[w];
    let i = from;
    if (chars[i] === 'ا' && chars[i + 1] === 'ل' && to - from > 3) i += 2;
    for (; i < to - 1; i++) {
      if (!DUAL_JOINING.has(chars[i])) continue;
      let j = i + 1;
      while (j < to && ARABIC_MARK.test(chars[j])) j++;
      if (j >= to || !ARABIC_LETTER.test(chars[j])) continue;
      if (chars[i] === 'ل' && 'اأإآ'.includes(chars[j])) continue;
      return {
        head: chars.slice(0, j).join('') + TATWEEL,
        tail: TATWEEL + chars.slice(j).join(''),
      };
    }
  }
  return null;
}

export const HIJAI_LETTERS = [...'ابتثجحخدذرزسشصضطظعغفقكلمنهوي'];

export const LETTER_NAMES = {
  ا: 'الألف', ب: 'الباء', ت: 'التاء', ث: 'الثاء', ج: 'الجيم', ح: 'الحاء', خ: 'الخاء',
  د: 'الدال', ذ: 'الذال', ر: 'الراء', ز: 'الزاي', س: 'السين', ش: 'الشين', ص: 'الصاد',
  ض: 'الضاد', ط: 'الطاء', ظ: 'الظاء', ع: 'العين', غ: 'الغين', ف: 'الفاء', ق: 'القاف',
  ك: 'الكاف', ل: 'اللام', م: 'الميم', ن: 'النون', ه: 'الهاء', و: 'الواو', ي: 'الياء',
};

export function firstLetter(title) {
  const m = String(title ?? '').normalize('NFKC').match(ARABIC_LETTER);
  if (!m) return null;
  const ch = m[0];
  if ('أإآءؤ'.includes(ch)) return ch === 'ؤ' ? 'و' : 'ا';
  if (ch === 'ى' || ch === 'ئ') return 'ي';
  if (ch === 'ة') return 'ه';
  return ch;
}

export function displayTitle(title) {
  return String(title ?? '')
    .replace(/\s*\/\/.*$/, '')
    .replace(/\s*\|\|.*$/, '')
    .trim();
}

// The opening line of a text: its first real line, kept whole when it is a line of verse.
export function openingLine(html, maxChars = 120) {
  const text = String(html ?? '')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<br\s*\/?>/gi, '\n')
    .replace(/<\/(?:p|div|h\d|li|blockquote)>/gi, '\n')
    .replace(/<[^>]+>/g, '')
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#8230;/g, '…');
  const lines = text
    .split('\n')
    .map((l) => l.replace(/\s+/g, ' ').trim())
    .filter((l) => (l.match(/[\u0621-\u064A]/g) || []).length >= 10);
  if (!lines.length) return null;
  let line = lines[0];
  const verse = line.match(/^(.*?)\s*\*{2,3}\s*(.*)$/);
  if (verse) return { verse: [verse[1].trim(), verse[2].trim()] };
  if (line.length < 40 && lines[1] && !/\*{2,3}/.test(lines[1])) line = `${line} ${lines[1]}`;
  if (line.length > maxChars) {
    const cut = line.slice(0, maxChars);
    const sp = cut.lastIndexOf(' ');
    line = `${(sp > 40 ? cut.slice(0, sp) : cut).replace(/[،,.\s]+$/, '')}…`;
  }
  return { text: line };
}

// Classical verse: hemistichs joined by *** become a pair laid out side by side.
function layoutVerse(html) {
  return html.replace(/([^<>\n]*?[^<>\s])\s*\*\s?\*\s?\*\s*([^<>\n]*[^<>\s])/g, (_, sadr, ajuz) =>
    `<span class="bayt"><span class="shatr">${sadr.trim()}</span><span class="shatr">${ajuz.trim()}</span></span>`,
  );
}

export function cleanPostHtml(rawContent, options = {}) {
  const { isPoetry = false, imageMap = new Map(), basePath = '' } = options;
  let html = String(rawContent ?? '').trim();
  if (!html) return '';

  // Normalize line endings, drop block-editor comments and per-paragraph styling
  html = html
    .replace(/\r\n?/g, '\n')
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/\sstyle="[^"]*"/gi, '')
    .replace(/\sclass="has-[^"]*"/gi, '')
    .replace(/<strong>\s*<\/strong>/gi, '')
    .replace(/(<p[^>]*>)\s*<br\s*\/?>/gi, '$1');

  // Rewrite internal WordPress URLs to relative paths
  html = html
    .replace(/https?:\/\/(?:www\.)?resheh\.com(?=\/)/gi, basePath)
    .replace(/https?:\/\/(?:www\.)?resheh\.com(?=["'\s<]|$)/gi, `${basePath}/`)
    .replace(/http:\/\/3\.64\.34\.146(?=\/)/gi, basePath)
    .replace(/http:\/\/3\.64\.34\.146(?=["'\s<]|$)/gi, `${basePath}/`);

  // Handle shortcodes
  html = html.replace(
    /\[youtube(?:\s+|=)(https?:\/\/[^\s\]]+|[^\s\]]+)\]/gi,
    (_, target) => {
      const url = target.startsWith('http') ? target : `https://www.youtube.com/watch?v=${target}`;
      return `\n<p class="archival-note"><a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">مشاهدة المقطع المرئي على يوتيوب</a></p>\n`;
    },
  );
  html = html.replace(/\[quote[^\]]*\]([\s\S]*?)\[\/quote\]/gi, '\n<blockquote>$1</blockquote>\n');
  html = html.replace(
    /\[audio[^\]]*\]/gi,
    '\n<p class="archival-note">تسجيل صوتي مرفق في النسخة الأصلية من الأرشيف.</p>\n',
  );
  html = html.replace(/\[wpvideo[^\]]*\]/gi, '\n<p class="archival-note">مقطع مرئي مرفق في النسخة الأصلية من الأرشيف.</p>\n');
  html = html.replace(/\[contact-form[^\]]*\][\s\S]*?\[\/contact-form\]/gi, '');
  html = html.replace(/\[contact-field[^\]]*\/?\]/gi, '');

  // Resolve inline wp-content/uploads images
  html = html.replace(/<a\b[^>]*href="[^"]*wp-content\/uploads\/([^"]+)"[^>]*>\s*(<img\b[^>]*>)\s*<\/a>/gi, '$2');
  html = html.replace(/<img\b([^>]*)>/gi, (full, attrs) => {
    const srcMatch = attrs.match(/src=["']([^"']+)["']/i);
    if (!srcMatch) return '';
    const src = srcMatch[1];
    const upMatch = src.match(/wp-content\/uploads\/([^"'\s?#]+)/i);
    if (upMatch) {
      let rel = upMatch[1];
      try {
        rel = decodeURIComponent(rel);
      } catch {
        // keep as is
      }
      const mapped = imageMap.get(rel) || imageMap.get(rel.replace(/-\d+x\d+(\.[^.]+)$/, '$1'));
      if (!mapped) {
        return '';
      }
      const altMatch = attrs.match(/alt=["']([^"']*)["']/i);
      const alt = altMatch ? altMatch[1] : '';
      return `<figure class="article-figure"><img src="${mapped.url}" width="${mapped.width}" height="${mapped.height}" alt="${escapeHtml(alt)}" loading="lazy" decoding="async"></figure>`;
    }
    if (src.startsWith('http://') || src.startsWith('https://')) {
      // Drop dead external facebook/wp hotlinks or keep clean alt note
      if (/fbcdn|akamaihd|gravatar\.com/i.test(src)) return '';
    }
    return full;
  });

  // Strip Facebook copy-paste markup and noisy inline styles
  html = html
    .replace(/\sdata-reactid="[^"]*"/gi, '')
    .replace(/\sclass="(?:_[a-z0-9_-]+(?:\s+_[a-z0-9_-]+)*)"/gi, '')
    .replace(/\sstyle="[^"]*(?:color\s*:\s*#000000|color\s*:\s*#0000ff|color\s*:\s*#ffffff|color\s*:\s*gray|line-height\s*:\s*1\.5em)[^"]*"/gi, '')
    .replace(/<span\b[^>]*>\s*&nbsp;\s*<\/span>/gi, ' ')
    .replace(/<span>([\s\S]*?)<\/span>/gi, '$1');

  // Remove empty paragraphs / divs
  html = html
    .replace(/<(?:p|div)[^>]*>\s*(?:&nbsp;|\s)*<\/(?:p|div)>/gi, '')
    .replace(/^&nbsp;\s*$/gm, '');

  // If the text lacks block-level HTML paragraphs, apply WordPress-style paragraphization
  const hasBlockTags = /<(?:p|div|ul|ol|blockquote|h[1-6]|table|figure)\b/i.test(html);
  if (!hasBlockTags) {
    const blocks = html
      .split(/\n{2,}/)
      .map((b) => b.trim())
      .filter(Boolean);

    html = blocks
      .map((block) => {
        if (/^<(?:blockquote|hr|figure)/i.test(block)) return block;
        const lines = block.split('\n').map((l) => l.trim()).filter(Boolean);
        if (isPoetry || lines.length > 1) {
          const cls = isPoetry ? ' class="verse-stanza"' : '';
          return `<p${cls}>${lines.join('<br>\n')}</p>`;
        }
        return `<p>${lines[0] || ''}</p>`;
      })
      .join('\n');
  } else {
    // Loose text between block elements (common in older posts) gets the same paragraphs
    const BLOCK = /(<(p|div|ul|ol|blockquote|h[1-6]|table|figure)\b[\s\S]*?<\/\2>|<hr\s*\/?>)/gi;
    html = html
      .split(BLOCK)
      .map((part, i) => {
        if (i % 3 === 1) return part;
        if (i % 3 === 2) return '';
        return part
          .split(/\n{2,}/)
          .map((b) => b.trim())
          .filter(Boolean)
          .map((b) => `<p>${b.split('\n').map((l) => l.trim()).filter(Boolean).join('<br>\n')}</p>`)
          .join('\n');
      })
      .join('\n');
    if (isPoetry) {
      html = html.replace(/<p>([\s\S]*?)<\/p>/gi, (_, inner) => {
        const cleanInner = inner.trim().replace(/\n/g, '<br>\n');
        return `<p class="verse-stanza">${cleanInner}</p>`;
      });
    }
  }

  return layoutVerse(html).trim();
}
