import emojiLists from './emojiList';

function escapeRegExp(value) {
  return String(value).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const RULES = emojiLists
  .filter((group) => group && group.path && group.placeholder)
  .map((group) => {
    const parts = group.placeholder.split('{alias}');
    const prefix = escapeRegExp(parts[0] || '');
    const suffix = escapeRegExp(parts.slice(1).join('{alias}') || '');
    const mapped = group.emoji && typeof group.emoji === 'object';
    if (mapped) {
      const keys = Object.keys(group.emoji).sort((a, b) => b.length - a.length);
      if (!keys.length) {
        return null;
      }
      return {
        group,
        mapped,
        regex: new RegExp(`${prefix}(${keys.map(escapeRegExp).join('|')})${suffix}`, 'g'),
      };
    }
    return {
      group,
      mapped,
      regex: new RegExp(`${prefix}(\\d+)${suffix}`, 'g'),
    };
  })
  .filter(Boolean);

export function renderEmojiHtml(html) {
  let result = html || '';
  RULES.forEach(({ group, mapped, regex }) => {
    result = result.replace(regex, (match, alias) => {
      let filename = alias;
      if (mapped) {
        filename = group.emoji[alias];
        if (!filename) {
          return match;
        }
      } else {
        const number = Number(alias);
        const excluded = Array.isArray(group.excludeNums) ? group.excludeNums.includes(number) : false;
        if (!Number.isInteger(number) || number < 1 || (group.maxNum && number > group.maxNum) || excluded) {
          return match;
        }
      }
      const file = group.file || '.jpg';
      const src = `/emoji/${group.path}${encodeURIComponent(filename)}${file}`;
      const title = escapeHtml(alias);
      return `<img class="wp-smiley" src="${src}" alt="${title}" title="${title}" />`;
    });
  });
  return result;
}
