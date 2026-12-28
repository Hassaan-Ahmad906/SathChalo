import raw from './universitySearchIndex.json';
const index: Record<string, string> = raw;
/** Public aliases/cities improve discovery only; the exact active provider ID is selected. */
export const universitySearchTerms = (name: string) => index[name] ?? '';
