import { z } from 'zod';

export const regions = {
  head: '頭顱與頸椎',
  thorax: '胸廓與胸椎',
  trunk: '腹部、骨盆與腰薦椎',
  upper: '上肢與肩帶',
  lower: '下肢與髖關節',
} as const;

export const regionSchema = z.enum(['head', 'thorax', 'trunk', 'upper', 'lower']);
export type Region = z.infer<typeof regionSchema>;
const text = z.string().trim().min(1);
const date = z.iso.date();
const webURL = z.url({ protocol: /^https$/ });
const id = z.string().regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
export const stepTitles = ['怎麼擺', '照哪裡', '涵蓋哪裡', '怎樣算合格', '常見錯誤'] as const;

export const auditSchema = z.object({
  source_url: webURL,
  author: text,
  license: z.enum(['CC0 1.0', 'CC BY 4.0', 'CC BY 3.0', 'CC BY 2.0', 'CC BY-SA 4.0', 'CC BY-SA 3.0', 'CC BY-SA 2.5', 'CC BY-SA 2.0', 'Public domain', 'SIL OFL 1.1']),
  license_url: webURL.optional(),
  modification_note: text,
  reviewed_date: date,
});
export type AssetAudit = z.infer<typeof auditSchema>;

export const lessonSchema = z.object({
  id,
  region: regionSchema,
  name: text,
  code: text,
  projection: text,
  english: text,
  description: text,
  clinicalValue: text.optional(),
  direction: text,
  center: text,
  sid: text.optional(),
  angle: text.optional(),
  reviewStatus: z.enum(['needs-review', 'reviewed']).default('needs-review'),
  steps: z.array(z.object({ title: z.enum(stepTitles), text })).length(5)
    .refine((steps) => steps.every((step, index) => step.title === stepTitles[index]), '五項投照重點順序有誤'),
  quiz: z.object({
    prompt: text,
    options: z.array(text).min(2).max(5).refine((options) => new Set(options).size === options.length),
    correct: z.number().int().nonnegative(),
    explanation: text,
  }).refine(({ options, correct }) => correct < options.length, '正確選項超出題目範圍'),
  sources: z.array(z.object({ name: text, url: webURL, note: text, reviewed_date: date.optional() })).min(1),
});
export type Lesson = z.infer<typeof lessonSchema>;

export const lessonsSchema = z.array(lessonSchema).refine(
  (lessons) => new Set(lessons.map((lesson) => lesson.id)).size === lessons.length,
  '教材 ID 重複',
);
export const catalogEntrySchema = lessonSchema.pick({
  id: true, region: true, name: true, code: true, projection: true, english: true, reviewStatus: true,
}).extend({ pro: z.boolean(), keywords: z.array(text) });
export const catalogSchema = z.array(catalogEntrySchema).min(2);
export type CatalogEntry = z.infer<typeof catalogEntrySchema>;

export const landmarkSchema = z.object({
  label: text, x: z.number().min(0).max(100), y: z.number().min(0).max(100), side: z.enum(['left', 'right']),
});
const verifiedImageLicenses = new Set(['CC0 1.0', 'CC BY 4.0', 'CC BY-SA 4.0', 'Public domain']);
export const radiographSchema = auditSchema.extend({
  file: text, width: z.number().int().positive(), height: z.number().int().positive(),
  license_url: webURL.optional(), quality_note: text.optional(), landmarks: z.array(landmarkSchema).optional(),
  projection_verification: text.optional(),
  subject_type: z.enum(['patient', 'phantom']).optional(),
  label_review_status: z.enum(['pending', 'reviewed']).optional(),
}).refine((record) => !record.projection_verification || (
  verifiedImageLicenses.has(record.license) && Boolean(record.license_url && record.label_review_status && record.landmarks?.length)
), '已核對投照方式的實片須符合指定商用授權，並附授權連結、解剖標示及覆核狀態');
export type RadiographRecord = z.infer<typeof radiographSchema>;

export const anatomySchema = z.object({
  model: text,
  poster: text.optional(),
  illustration: text.optional(),
  illustrationTitle: text.optional(),
  title: text,
  center: z.tuple([z.number(), z.number(), z.number()]).optional(),
  modelAudit: auditSchema,
  posterAudit: auditSchema.optional(),
  illustrationAudit: auditSchema.optional(),
}).refine((asset) => Boolean(asset.illustration) === Boolean(asset.illustrationAudit), '解剖圖缺少對應授權資料');
export type AnatomyRecord = z.infer<typeof anatomySchema>;
