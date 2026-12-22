// PC preview holds preferences in memory, just like its authentication session.
const choices = new Map<string, string>();
export const campusChoiceStore = {
  get: async (key: string) => choices.get(key) ?? null,
  set: async (key: string, value: string) => { choices.set(key, value); },
};
