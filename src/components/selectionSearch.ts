export type SearchOption = { id: string; label: string; searchTerms?: string };
const normalize = (value: string) => value.normalize('NFKD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9\u0600-\u06ff]+/g, ' ').trim();
export function matchesSelection(option: SearchOption, query: string) {
  const haystack = normalize(option.label + ' ' + (option.searchTerms ?? ''));
  return normalize(query).split(/\s+/).filter(Boolean).every(token => haystack.includes(token));
}
