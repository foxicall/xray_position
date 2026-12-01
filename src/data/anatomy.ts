export type AssetAudit = {
  source_url: string;
  author: string;
  license: string;
  license_url: string;
  modification_note: string;
  reviewed_date: string;
};

export type AnatomyAsset = {
  title: string;
  model: string;
  poster: string;
  center?: [number, number, number];
  modelAudit: AssetAudit;
  posterAudit: AssetAudit;
  illustration?: string;
  illustrationTitle?: string;
  illustrationAudit?: AssetAudit;
};

const reviewedDate = '2026-12-01';

const bodyParts3D = {
  source_url: 'https://dbarchive.biosciencedbc.jp/data/bodyparts3d/LATEST/isa_BP3D_4.0_obj_99.zip',
  author: 'BodyParts3D, © The Database Center for Life Science',
  license: 'CC BY 4.0',
  license_url: 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html',
  reviewed_date: reviewedDate,
};

type Illustration = { file: string; slug: string; title: string };

const figures = {
  skeleton: { file: 'skeleton', slug: 'skeleton-face', title: '全身骨骼前面觀' },
  knee: { file: 'knee', slug: 'knee-frontal-view', title: '膝關節前面切面' },
  skull: { file: 'skull', slug: 'head-skull', title: '顱骨前面觀' },
  spine: { file: 'spine', slug: 'vertebral-column-overview', title: '脊椎後面觀' },
  spineSide: { file: 'spine-side', slug: 'vertebral-column', title: '脊椎側面觀' },
  digestive: { file: 'digestive', slug: 'complete-digestive-apparatus', title: '消化系統總覽' },
  pelvis: { file: 'pelvis', slug: 'pelvis', title: '骨盆前面觀' },
  hip: { file: 'hip', slug: 'coxal-bone', title: '髖關節與髖骨' },
  elbow: { file: 'elbow', slug: 'joint-elbow', title: '肘關節切面' },
  arm: { file: 'arm-bones', slug: 'arm-bones', title: '前臂與手部骨骼' },
  hand: { file: 'hand', slug: 'hand', title: '手部表面解剖' },
  foot: { file: 'foot', slug: 'foot', title: '足部表面解剖' },
} satisfies Record<string, Illustration>;

function buildFamily(
  key: string,
  title: string,
  change: string,
  figure?: Illustration,
  center?: [number, number, number],
): AnatomyAsset {
  const note = `${change}。已調整原點與比例、簡化網格，以材質區分組織並匯出 GLB。`;
  const family: AnatomyAsset = {
    title,
    model: `/media/${key}-bones.glb`,
    poster: `/media/${key}-bones.webp`,
    center,
    modelAudit: { ...bodyParts3D, modification_note: note },
    posterAudit: { ...bodyParts3D, modification_note: `${note} 已從衍生模型渲染 WebP 參考圖。` },
  };
  if (figure) {
    family.illustration = `/media/servier-${figure.file}.webp`;
    family.illustrationTitle = figure.title;
    family.illustrationAudit = {
      source_url: `https://smart.servier.com/smart_image/${figure.slug}/`,
      author: 'Servier Medical Art',
      license: 'CC BY 4.0',
      license_url: 'https://creativecommons.org/licenses/by/4.0/',
      modification_note: '調整尺寸並轉為 WebP。',
      reviewed_date: reviewedDate,
    };
  }
  return family;
}

export const anatomy: Record<string, AnatomyAsset> = {
  chest: buildFamily('chest', '胸廓骨骼', '選取雙側肋骨、胸椎、鎖骨、肩胛骨與胸骨', figures.skeleton, [0, 0.143, -0.424]),
  knee: buildFamily('knee', '右膝骨骼', '選取右髕骨與膝周骨骼，裁切長骨兩端', figures.knee, [-0.069, 0.04, 0.254]),
  skull: buildFamily('skull', '顱骨與下顎', '選取顱顏骨、下顎與牙齒', figures.skull),
  'cervical-spine': buildFamily('cervical-spine', '頸椎', '選取 C1 至 C7 與 T1', figures.spineSide),
  'thoracic-spine': buildFamily('thoracic-spine', '胸椎', '選取 T1 至 T12 與上下相鄰椎骨', figures.spine),
  'lumbar-spine': buildFamily('lumbar-spine', '腰椎', '選取 L1 至 L5、T12 與薦骨', figures.spineSide),
  sacrum: buildFamily('sacrum', '薦骨與腰薦交界', '選取 L5 與薦骨', figures.pelvis),
  abdomen: buildFamily('abdomen', '腹部主要器官', '組合選定肝臟分段、胃、結腸、腎臟、膀胱與腰薦骨骼', figures.digestive),
  pelvis: buildFamily('pelvis', '骨盆與雙側髖關節', '選取左右髖骨、薦骨與裁切過的股骨近端', figures.pelvis),
  hip: buildFamily('hip', '右髖關節', '選取右髖骨與裁切過的股骨近端', figures.hip),
  shoulder: buildFamily('shoulder', '右肩帶骨骼', '選取右肩胛骨、鎖骨與裁切過的肱骨近端', figures.skeleton),
  clavicle: buildFamily('clavicle', '雙側鎖骨與肩鎖關節', '選取雙側鎖骨與裁切過的肩胛骨上部', figures.skeleton),
  humerus: buildFamily('humerus', '右肱骨', '選取右肱骨', figures.skeleton),
  elbow: buildFamily('elbow', '右肘骨骼', '選取並裁切右肱骨遠端、橈骨與尺骨近端', figures.elbow),
  forearm: buildFamily('forearm', '右前臂骨骼', '選取右橈骨、尺骨、腕骨及裁切過的肱骨遠端', figures.arm),
  wrist: buildFamily('wrist', '右腕骨骼', '選取右腕骨及裁切過的橈骨、尺骨遠端與掌骨近端', figures.arm),
  hand: buildFamily('hand', '右手骨骼', '選取右手的腕骨、掌骨與指骨', figures.hand),
  tibia: buildFamily('tibia', '右小腿骨骼', '選取右脛骨、腓骨、髕骨、距骨及裁切過的股骨遠端', figures.skeleton),
  ankle: buildFamily('ankle', '右踝骨骼', '選取右側距骨、跟骨與裁切過的脛骨、腓骨遠端', figures.foot),
  foot: buildFamily('foot', '右足骨骼', '選取右足的跗骨、蹠骨與趾骨', figures.foot),
};
