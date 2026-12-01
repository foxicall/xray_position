export const readOnly = import.meta.env.VITE_READONLY_DEPLOY === '1';
export const contentFixture = readOnly && import.meta.env.VITE_READONLY_FIXTURE === '1';
