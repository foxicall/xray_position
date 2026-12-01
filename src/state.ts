import { z } from 'zod';

const key = 'xray-position/study-v2';
const schema = z.object({
  favorites: z.array(z.string()),
  recent: z.array(z.string()).max(12),
  quizzes: z.record(z.string(), z.object({
    answer: z.number().int().nonnegative(),
    correct: z.boolean(),
    submittedAt: z.number().int().nonnegative(),
  })),
  labels: z.boolean(),
});
type StudyState = z.infer<typeof schema>;

function initialState(): StudyState {
  const fallback: StudyState = { favorites: [], recent: [], quizzes: {}, labels: true };
  try {
    const saved = schema.safeParse(JSON.parse(localStorage.getItem(key) ?? 'null'));
    if (saved.success) return saved.data;
    const legacy = z.array(z.string()).safeParse(JSON.parse(localStorage.getItem('xray-position/bookmarks') ?? '[]'));
    if (legacy.success) fallback.favorites = [...new Set(legacy.data)];
  } catch {
    // Browsers can block local storage access.
  }
  return fallback;
}

const state = initialState();

function save() {
  try {
    localStorage.setItem(key, JSON.stringify(state));
    return true;
  } catch {
    return false;
  }
}

export const study = {
  get labels() { return state.labels; },
  get recent() { return state.recent; },
  favorite(id: string) { return state.favorites.includes(id); },
  toggleFavorite(id: string) {
    const wasSaved = this.favorite(id);
    state.favorites = wasSaved ? state.favorites.filter((item) => item !== id) : [...state.favorites, id];
    return { active: !wasSaved, persisted: save() };
  },
  visit(id: string) {
    state.recent = [id, ...state.recent.filter((item) => item !== id)].slice(0, 12);
    save();
  },
  toggleLabels() {
    state.labels = !state.labels;
    save();
    return state.labels;
  },
  answer(id: string) { return state.quizzes[id]; },
  submit(id: string, answer: number, correct: boolean) {
    state.quizzes[id] = { answer, correct, submittedAt: Date.now() };
    save();
  },
};
