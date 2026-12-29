/* O'zbek kirill matnini lotinga o'giradi. */
window.lotin = (() => {
  const M = { а: 'a', б: 'b', в: 'v', г: 'g', д: 'd', ё: 'yo', ж: 'j', з: 'z', и: 'i', й: 'y', к: 'k', л: 'l', м: 'm', н: 'n', о: 'o', п: 'p', р: 'r', с: 's', т: 't', у: 'u', ф: 'f', х: 'x', ц: 's', ч: 'ch', ш: 'sh', щ: 'sh', ъ: '’', ы: 'i', ь: '', э: 'e', ю: 'yu', я: 'ya', ў: 'o‘', ғ: 'g‘', қ: 'q', ҳ: 'h' };
  const up = c => c && c !== c.toLowerCase();
  return s => {
    let o = '';
    for (let i = 0; i < s.length; i++) {
      const c = s[i], l = c.toLowerCase(), p = (s[i - 1] || ' ').toLowerCase();
      let r = l === 'е' ? (/[а-яёўғқҳ]/.test(p) && !/[аеёиоуэюяўъь]/.test(p) ? 'e' : 'ye') : l === 'с' && s[i + 1]?.toLowerCase() === 'ҳ' ? 's’' : M[l];
      if (r === undefined) { o += c; continue; }
      if (up(c)) r = up(s[i + 1]) ? r.toUpperCase() : r[0].toUpperCase() + r.slice(1);
      o += r;
    }
    return o;
  };
})();
