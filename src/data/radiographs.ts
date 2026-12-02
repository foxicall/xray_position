import type { RadiographRecord } from './schema';

export const radiographs: Record<string, RadiographRecord | undefined> = {
  'abdomen-ap-supine': {
    file: '/media/abdomen-ap-supine.webp',
    width: 750,
    height: 1019,
    source_url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10725660/#FIG7',
    author: 'Victoria Vazquez, Nikki Jones, Caren Ishikawa, Pankaj Watal, Syed Ali',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '將來源圖 7 轉為 WebP。保留原圖照野。',
    reviewed_date: '2026-12-01',
    quality_note: '此圖為有 Chilaiditi 徵象的兒童仰臥腹片。恥骨聯合未完整收入影像。',
    landmarks: [
      { label: '腰椎', x: 51, y: 54, side: 'right' },
      { label: '右髂嵴', x: 26, y: 70, side: 'left' },
    ],
  },
  'ac-bilateral-ap': {
    file: '/media/ac-bilateral-ap.webp',
    width: 1400,
    height: 427,
    source_url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13607780/#jcm-15-07116-f002',
    author: 'Hakan Batuhan Kaya, Mehmet Talha Aydın, Murat Birinci, Alper Dünki, Savaş Çamur, Mahmut Enes Kayaalp, Serdar Kamil Çepni',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '將原圖等比縮小為 WebP，保留量測標記。',
    reviewed_date: '2026-12-01',
    quality_note: '原作者以雙側 Zanca 投照比較兩側肩鎖關節。紅色線段為原作者的量測標記。',
    landmarks: [
      { label: '右肩鎖關節', x: 13, y: 43, side: 'right' },
      { label: '左肩鎖關節', x: 92, y: 55, side: 'left' },
      { label: '右鎖骨', x: 27, y: 47, side: 'right' },
    ],
  },
  'calcaneus-axial': {
    file: '/media/calcaneus-axial.webp',
    width: 217,
    height: 235,
    source_url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9270132/#fig2',
    author: 'Jie Xiao, Zengfeng Xin, Xiaojun Fu, Jiaqi Huang, Bi Zhang, Haiping Yu',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '從原文圖 2a 擷取術前投照單張並無損轉為 WebP，保留原始像素尺度及方向。',
    reviewed_date: '2026-12-02',
    projection_verification: '圖 2a 標示左跟骨術前軸位 X 光。研究方法為伸腿、足跟靠偵測器，以布帶使踝背屈並採向頭側 35–45° 的軸向技術，符合蹠背方向。原文未公布個別圖的精確角度。',
    quality_note: '此片顯示左跟骨粉碎性骨折、增寬與內翻，並有原圖解析度有限及結構重疊。請用於辨識創傷軸位與跟骨輪廓，距下關節清晰度仍須逐片評估。',
    label_review_status: 'pending',
    landmarks: [
      { label: '跟骨體骨折區', x: 49, y: 75, side: 'right' },
      { label: '跟骨粗隆', x: 43, y: 94, side: 'left' },
    ],
    subject_type: 'patient',
  },
  'chest-ap-portable': {
    file: '/media/chest-ap-portable.webp',
    width: 1400,
    height: 1197,
    source_url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC13722356/#FIG2',
    author: 'Tatiana Salloum, Rohan Dureja, Waleed Cassis, Gisele Wakim',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '將來源圖 2 等比縮小為 WebP，保留原圖標記。',
    reviewed_date: '2026-12-01',
    quality_note: '此床邊前後位影像攝於氣切後。原圖箭頭及刻度標示氣胸及縱膈氣腫。',
    landmarks: [
      { label: '右肺野', x: 29, y: 48, side: 'left' },
      { label: '左鎖骨', x: 61, y: 14, side: 'right' },
      { label: '氣切管', x: 49, y: 12, side: 'left' },
    ],
  },
  'clavicle-ap-axial': {
    file: '/media/clavicle-ap-axial.webp',
    width: 651,
    height: 404,
    source_url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9145303/#jpm-12-00759-f002',
    author: 'Carlo Biz, Davide Scucchiari, Assunta Pozzuoli, Elisa Belluzzi, Nicola Luigi Bragazzi, Antonio Berizzi, Pietro Ruggieri, Arne Kienzle, Jih-Yang Ko, Henrik Bäcker',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '從原文圖 2a 擷取向頭側傾斜的單張影像，裁除版面白邊，無損轉為 WebP。保留原有骨骼影像與投照方向。',
    reviewed_date: '2026-12-02',
    projection_verification: '原文圖 2a 標註為右鎖骨頭側傾斜位，研究方法確認採 20° 頭側傾斜。圖 2b 才是無角度 AP。',
    quality_note: '這是移位的右鎖骨中段骨折案例。骨折重疊與短縮可見，胸鎖端和鄰近胸廓仍有結構重疊。請與無角度 AP 比對，勿用骨折段是否連續評估擺位品質。',
    label_review_status: 'pending',
    landmarks: [
      { label: '鎖骨內側段', x: 68, y: 19, side: 'left' },
      { label: '鎖骨中段骨折', x: 49, y: 28, side: 'right' },
      { label: '肱骨頭', x: 23, y: 47, side: 'left' },
    ],
    subject_type: 'patient',
  },
  'finger-lateral': {
    file: '/media/finger-lateral.webp',
    width: 279,
    height: 404,
    source_url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC6390556/#Fig3',
    author: 'Lei Zhang, Yu-Ming Zuo, Yong-Xin Huo, Guo-Qiang Wang, Liu Zhang',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '從來源圖 3 裁切右下角 d 圖，轉為 WebP。',
    reviewed_date: '2026-12-01',
    quality_note: '此圖為兒童左食指槌狀指術後追蹤的側位影像。可辨識兒童骨骺與指間關節。',
    landmarks: [
      { label: '遠端指間關節', x: 57, y: 27, side: 'left' },
      { label: '近端指間關節', x: 55, y: 37, side: 'right' },
    ],
  },
  'hip-cross-table-lateral': {
    file: '/media/hip-cross-table-lateral.webp',
    width: 995,
    height: 794,
    source_url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10506282/#Fig4',
    author: 'Haitian Liu, Enpeng Gao, Zhiwei Zhong, Wenjuan Wu, Zuzhuo Zhang',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '由來源圖 4b 裁切單張水平射線側位影像，轉為 WebP。',
    reviewed_date: '2026-12-01',
    quality_note: '原作者報告為股骨頸骨折，圖中可觀察骨折端角度及投照涵蓋。',
    landmarks: [
      { label: '股骨頭', x: 29, y: 49, side: 'left' },
      { label: '股骨近端骨幹', x: 82, y: 55, side: 'left' },
    ],
  },
  "chest-pa": {
    "file": "/media/chest-pa.jpg",
    "width": 1929,
    "height": 2207,
    "source_url": "https://commons.wikimedia.org/wiki/File:Normal_posteroanterior_%28PA%29_chest_radiograph_%28X-ray%29.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "依原檔呈現，解剖標示由介面獨立疊加。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "右肺尖",
        "x": 35,
        "y": 15,
        "side": "left"
      },
      {
        "label": "氣管",
        "x": 49,
        "y": 21,
        "side": "right"
      },
      {
        "label": "右肋膈角",
        "x": 8,
        "y": 90,
        "side": "right"
      }
    ]
  },
  "knee-ap": {
    "file": "/media/knee-ap.jpg",
    "width": 1067,
    "height": 1913,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_a_normal_knee_by_anteroposterior_projection.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "依原檔呈現，解剖標示由介面獨立疊加。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "股骨外側髁",
        "x": 26,
        "y": 43,
        "side": "left"
      },
      {
        "label": "脛骨棘",
        "x": 46,
        "y": 47,
        "side": "right"
      },
      {
        "label": "腓骨頭",
        "x": 15,
        "y": 65,
        "side": "right"
      }
    ]
  },
  "chest-lateral": {
    "file": "/media/chest-lateral.webp",
    "width": 1010,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:Normal_lateral_chest_radiograph_(X-ray).jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "胸椎",
        "x": 67,
        "y": 64,
        "side": "left"
      },
      {
        "label": "後肋膈角",
        "x": 68,
        "y": 87,
        "side": "left"
      }
    ]
  },
  "cspine-lateral": {
    "file": "/media/cspine-lateral.webp",
    "width": 888,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_the_cervical_spine_of_a_20_year_old_male_-_lateral.jpg",
    "author": "Staff at the Department of Radiology, UC San Diego Health.",
    "license": "Public domain",
    "license_url": "https://creativecommons.org/publicdomain/mark/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "第二頸椎",
        "x": 28,
        "y": 24,
        "side": "right"
      },
      {
        "label": "第五頸椎椎體",
        "x": 27,
        "y": 50,
        "side": "right"
      }
    ]
  },
  "pelvis-ap": {
    "file": "/media/pelvis-ap.webp",
    "width": 1400,
    "height": 1217,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_the_pelvis_of_an_18_year_old_male_-_case_2_-_anteroposterior.jpg",
    "author": "Staff at the Department of Radiology, UC San Diego Health.",
    "license": "Public domain",
    "license_url": "https://creativecommons.org/publicdomain/mark/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "右股骨頭",
        "x": 26,
        "y": 66,
        "side": "left"
      },
      {
        "label": "恥骨聯合",
        "x": 51,
        "y": 84,
        "side": "right"
      },
      {
        "label": "左閉孔",
        "x": 62,
        "y": 86,
        "side": "right"
      }
    ]
  },
  "hand-pa": {
    "file": "/media/hand-pa.webp",
    "width": 986,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_hand_by_dorsoplantar_projection.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "第三掌指關節",
        "x": 43,
        "y": 45,
        "side": "right"
      },
      {
        "label": "第一掌骨",
        "x": 63,
        "y": 73,
        "side": "right"
      }
    ]
  },
  "hand-oblique": {
    "file": "/media/hand-oblique.webp",
    "width": 669,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_hand_by_oblique_projection.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "第三掌指關節",
        "x": 36,
        "y": 44,
        "side": "right"
      },
      {
        "label": "第一掌骨",
        "x": 66,
        "y": 69,
        "side": "right"
      }
    ]
  },
  "wrist-pa": {
    "file": "/media/wrist-pa.webp",
    "width": 690,
    "height": 980,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_wrist_by_dorsoplantar_projection_(crop).jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "橈骨遠端",
        "x": 70,
        "y": 65,
        "side": "right"
      },
      {
        "label": "尺骨遠端",
        "x": 28,
        "y": 60,
        "side": "left"
      },
      {
        "label": "舟狀骨",
        "x": 70,
        "y": 38,
        "side": "right"
      }
    ]
  },
  "wrist-lateral": {
    "file": "/media/wrist-lateral.webp",
    "width": 559,
    "height": 825,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_wrist_by_lateral_projection_(crop).jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "頭狀骨",
        "x": 54,
        "y": 34,
        "side": "right"
      },
      {
        "label": "橈骨遠端",
        "x": 57,
        "y": 66,
        "side": "right"
      }
    ]
  },
  "elbow-ap": {
    "file": "/media/elbow-ap.webp",
    "width": 849,
    "height": 1138,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_elbow_by_anteroposterior_projection.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "橈骨頭",
        "x": 32,
        "y": 50,
        "side": "left"
      },
      {
        "label": "肱骨內上髁",
        "x": 62,
        "y": 40,
        "side": "right"
      }
    ]
  },
  "elbow-lateral": {
    "file": "/media/elbow-lateral.webp",
    "width": 1086,
    "height": 1103,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_elbow_by_lateral_projection.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "鷹嘴",
        "x": 70,
        "y": 85,
        "side": "left"
      },
      {
        "label": "肱骨遠端",
        "x": 73,
        "y": 66,
        "side": "right"
      }
    ]
  },
  "shoulder-ap": {
    "file": "/media/shoulder-ap.webp",
    "width": 1086,
    "height": 1253,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_shoulder_with_vacuum_sign.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "大結節於肱骨頭外側顯影。來源未註明肱骨旋轉位置。",
    "landmarks": [
      {
        "label": "肱骨頭",
        "x": 58,
        "y": 45,
        "side": "right"
      },
      {
        "label": "肱骨大結節",
        "x": 78,
        "y": 44,
        "side": "right"
      },
      {
        "label": "肩峰",
        "x": 46,
        "y": 17,
        "side": "left"
      }
    ]
  },
  "shoulder-y": {
    "file": "/media/shoulder-y.webp",
    "width": 954,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:Y-projection_X-ray_of_a_normal_shoulder.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "來源註明 Y 位略有偏斜。可用於辨識投照方向與肩胛骨輪廓。",
    "landmarks": [
      {
        "label": "肱骨頭",
        "x": 44,
        "y": 36,
        "side": "left"
      },
      {
        "label": "肩胛骨體",
        "x": 68,
        "y": 55,
        "side": "right"
      }
    ]
  },
  "knee-lateral": {
    "file": "/media/knee-lateral.webp",
    "width": 818,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_a_normal_knee_by_lateral_projection.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "來源註明髕股關節上緣可見輕微骨刺。",
    "landmarks": [
      {
        "label": "髕骨",
        "x": 14,
        "y": 37,
        "side": "right"
      },
      {
        "label": "股骨髁",
        "x": 53,
        "y": 39,
        "side": "right"
      },
      {
        "label": "脛骨平台",
        "x": 56,
        "y": 49,
        "side": "right"
      }
    ]
  },
  "patella-sunrise": {
    "file": "/media/patella-sunrise.webp",
    "width": 684,
    "height": 433,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_a_normal_patella.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "來源註明此軸位略偏斜。可對照髕股關節與旋轉判準。",
    "landmarks": [
      {
        "label": "髕骨",
        "x": 49,
        "y": 41,
        "side": "right"
      },
      {
        "label": "髕股關節間隙",
        "x": 53,
        "y": 66,
        "side": "right"
      }
    ]
  },
  "ankle-ap": {
    "file": "/media/ankle-ap.webp",
    "width": 625,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_ankle_-_frontal.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "內踝",
        "x": 23,
        "y": 73,
        "side": "left"
      },
      {
        "label": "外踝",
        "x": 77,
        "y": 77,
        "side": "right"
      },
      {
        "label": "距骨頂",
        "x": 46,
        "y": 69,
        "side": "right"
      }
    ]
  },
  "ankle-mortise": {
    "file": "/media/ankle-mortise.webp",
    "width": 716,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_ankle_-_15_degrees_internal_rotation.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "內踝",
        "x": 21,
        "y": 74,
        "side": "left"
      },
      {
        "label": "外踝",
        "x": 82,
        "y": 77,
        "side": "right"
      },
      {
        "label": "距骨頂",
        "x": 50,
        "y": 65,
        "side": "right"
      }
    ]
  },
  "ankle-lateral": {
    "file": "/media/ankle-lateral.webp",
    "width": 778,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_ankle_-_lateral.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "來源註明踝關節間隙未完全顯示。可對照側位的影像判準。",
    "landmarks": [
      {
        "label": "脛骨遠端",
        "x": 42,
        "y": 46,
        "side": "right"
      },
      {
        "label": "跟骨",
        "x": 63,
        "y": 75,
        "side": "right"
      }
    ]
  },
  "foot-ap": {
    "file": "/media/foot-ap.webp",
    "width": 611,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_right_foot_by_dorsoplantar_projection.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "第一蹠骨",
        "x": 28,
        "y": 41,
        "side": "right"
      },
      {
        "label": "第五蹠骨",
        "x": 80,
        "y": 45,
        "side": "right"
      }
    ]
  },
  "foot-oblique": {
    "file": "/media/foot-oblique.webp",
    "width": 743,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_right_foot_by_oblique_projection.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "第一蹠骨",
        "x": 24,
        "y": 45,
        "side": "left"
      },
      {
        "label": "第五蹠骨基底",
        "x": 82,
        "y": 77,
        "side": "right"
      }
    ]
  },
  "foot-lateral-standing": {
    "file": "/media/foot-lateral-standing.webp",
    "width": 1400,
    "height": 702,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_normal_right_foot_by_lateral_projection.jpg",
    "author": "Mikael Häggström",
    "license": "CC0 1.0",
    "license_url": "https://creativecommons.org/publicdomain/zero/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "跟骨",
        "x": 83,
        "y": 77,
        "side": "right"
      },
      {
        "label": "距骨",
        "x": 73,
        "y": 55,
        "side": "right"
      },
      {
        "label": "第一蹠骨",
        "x": 30,
        "y": 70,
        "side": "left"
      }
    ]
  },
  "sinuses-waters": {
    "file": "/media/sinuses-waters.webp",
    "width": 920,
    "height": 601,
    "source_url": "https://commons.wikimedia.org/wiki/File:Waters%27_View_(X_ray_Occipitometal_view).png",
    "author": "Malignant Cell",
    "license": "CC BY-SA 4.0",
    "license_url": "https://creativecommons.org/licenses/by-sa/4.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "原圖箭頭指向右側上頜竇的陰影。來源將此圖用於病變示例。",
    "landmarks": [
      {
        "label": "右上頜竇",
        "x": 23,
        "y": 65,
        "side": "left"
      },
      {
        "label": "左眼眶",
        "x": 64,
        "y": 24,
        "side": "right"
      },
      {
        "label": "鼻腔",
        "x": 45,
        "y": 42,
        "side": "right"
      }
    ]
  },
  "face-waters": {
    "file": "/media/face-waters.webp",
    "width": 587,
    "height": 587,
    "source_url": "https://commons.wikimedia.org/wiki/File:Orbital_X-ray_(Waters_view).tif",
    "author": "Erhan Erdogan, Vural Fidan and Ersem Giritli",
    "license": "CC BY 4.0",
    "license_url": "https://creativecommons.org/licenses/by/4.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "原片可見上頜竇黏膜增厚，可用於辨識眼眶與上頜竇的相對位置。",
    "landmarks": [
      {
        "label": "眼眶",
        "x": 45,
        "y": 33,
        "side": "right"
      },
      {
        "label": "上頜竇",
        "x": 39,
        "y": 51,
        "side": "left"
      },
      {
        "label": "頰骨區",
        "x": 31,
        "y": 46,
        "side": "left"
      }
    ]
  },
  "mandible-panorex": {
    "file": "/media/mandible-panorex.webp",
    "width": 1048,
    "height": 510,
    "source_url": "https://commons.wikimedia.org/wiki/File:Orthopantomogram.jpg",
    "author": "Jason7825",
    "license": "Public domain",
    "license_url": "https://creativecommons.org/publicdomain/mark/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "左下頜支",
        "x": 89,
        "y": 59,
        "side": "right"
      },
      {
        "label": "上頜後牙",
        "x": 65,
        "y": 43,
        "side": "right"
      }
    ]
  },
  "cspine-ap": {
    "file": "/media/cspine-ap.webp",
    "width": 896,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_the_cervical_spine_of_a_20_year_old_male_-_anteroposterior.jpg",
    "author": "Staff at the Department of Radiology, UC San Diego Health.",
    "license": "Public domain",
    "license_url": "https://creativecommons.org/publicdomain/mark/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "頸椎棘突",
        "x": 50,
        "y": 45,
        "side": "left"
      },
      {
        "label": "第七頸椎椎體",
        "x": 52,
        "y": 59,
        "side": "right"
      }
    ]
  },
  "cspine-open-mouth": {
    "file": "/media/cspine-open-mouth.webp",
    "width": 1390,
    "height": 1204,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_the_cervical_spine_of_a_20_year_old_male_-_odontoid.jpg",
    "author": "Staff at the Department of Radiology, UC San Diego Health.",
    "license": "Public domain",
    "license_url": "https://creativecommons.org/publicdomain/mark/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "齒突",
        "x": 49,
        "y": 32,
        "side": "right"
      },
      {
        "label": "寰椎側塊",
        "x": 36,
        "y": 40,
        "side": "left"
      }
    ]
  },
  "tspine-ap": {
    "file": "/media/tspine-ap.webp",
    "width": 453,
    "height": 943,
    "source_url": "https://commons.wikimedia.org/wiki/File:Thoracic_spine_AP.png",
    "author": "IanWhyte",
    "license": "CC BY-SA 4.0",
    "license_url": "https://creativecommons.org/licenses/by-sa/4.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "原片可見瀰漫性特發性骨肥厚，適合辨識投照範圍與基本結構。",
    "landmarks": [
      {
        "label": "胸椎椎體",
        "x": 51,
        "y": 53,
        "side": "right"
      },
      {
        "label": "後肋段",
        "x": 73,
        "y": 36,
        "side": "right"
      }
    ]
  },
  "tspine-lateral": {
    "file": "/media/tspine-lateral.webp",
    "width": 722,
    "height": 929,
    "source_url": "https://commons.wikimedia.org/wiki/File:Thoracic_spine_Lat.png",
    "author": "IanWhyte",
    "license": "CC BY-SA 4.0",
    "license_url": "https://creativecommons.org/licenses/by-sa/4.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "原片可見瀰漫性特發性骨肥厚。",
    "landmarks": [
      {
        "label": "胸椎椎體",
        "x": 48,
        "y": 66,
        "side": "left"
      },
      {
        "label": "胸椎椎間隙",
        "x": 48,
        "y": 61,
        "side": "right"
      }
    ]
  },
  "abdomen-ap-upright": {
    "file": "/media/abdomen-ap-upright.webp",
    "width": 1125,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:Upright_abdominal_X-ray_demonstrating_a_bowel_obstruction.jpg",
    "author": "James Heilman, MD",
    "license": "CC BY-SA 3.0",
    "license_url": "https://creativecommons.org/licenses/by-sa/3.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "原片示範腸阻塞的立位影像，可辨識氣液平面。",
    "landmarks": [
      {
        "label": "氣液平面",
        "x": 83,
        "y": 36,
        "side": "right"
      }
    ]
  },
  "lspine-lateral": {
    "file": "/media/lspine-lateral.webp",
    "width": 947,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:Lateral_X-ray_of_lumbar_spine_spondylosis.jpg",
    "author": "Mikael Häggström",
    "license": "CC BY-SA 3.0",
    "license_url": "https://creativecommons.org/licenses/by-sa/3.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "原圖箭頭標示骨刺，可用於辨識椎體與椎間隙。",
    "landmarks": [
      {
        "label": "腰椎椎體",
        "x": 46,
        "y": 59,
        "side": "left"
      },
      {
        "label": "腰椎椎間隙",
        "x": 54,
        "y": 63,
        "side": "right"
      }
    ]
  },
  "hip-ap": {
    "file": "/media/hip-ap.webp",
    "width": 279,
    "height": 338,
    "source_url": "https://commons.wikimedia.org/wiki/File:X-ray_of_a_normal_hip_joint.jpg",
    "author": "Article authors: Ruiz Santiago, Fernando; Santiago Chinchilla, Alicia; Ansari, Afshin; Guzmán Álvarez, Luis; Castellano García, Maria del Mar; Martínez Martínez, Alberto; Tercedor Sánchez, Juan",
    "license": "CC BY 4.0",
    "license_url": "https://creativecommons.org/licenses/by/4.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "股骨頭",
        "x": 56,
        "y": 43,
        "side": "right"
      },
      {
        "label": "股骨頸",
        "x": 64,
        "y": 56,
        "side": "right"
      },
      {
        "label": "閉孔",
        "x": 11,
        "y": 63,
        "side": "left"
      }
    ]
  },
  "knee-ap-standing": {
    "file": "/media/knee-ap-standing.webp",
    "width": 989,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:Knee_plain_X-ray_weight_bearing.jpg",
    "author": "Ptrump16",
    "license": "CC BY-SA 4.0",
    "license_url": "https://creativecommons.org/licenses/by-sa/4.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "此圖示範單膝負重。",
    "landmarks": [
      {
        "label": "股骨髁",
        "x": 50,
        "y": 42,
        "side": "left"
      },
      {
        "label": "脛骨平台",
        "x": 64,
        "y": 50,
        "side": "right"
      },
      {
        "label": "腓骨頭",
        "x": 38,
        "y": 56,
        "side": "left"
      }
    ]
  },
  "skull-lateral": {
    "file": "/media/skull-lateral.webp",
    "width": 322,
    "height": 256,
    "source_url": "https://commons.wikimedia.org/wiki/File:Lateral_projectional_radiograph_scan_of_skull.jpg",
    "author": "Waldir",
    "license": "CC BY-SA 3.0",
    "license_url": "https://creativecommons.org/licenses/by-sa/3.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "來源提供較低解析度的顱骨側位影像，可辨識顱骨外形與下頜骨。",
    "landmarks": [
      {
        "label": "額骨",
        "x": 32,
        "y": 35,
        "side": "left"
      },
      {
        "label": "枕骨",
        "x": 83,
        "y": 54,
        "side": "right"
      },
      {
        "label": "下頜體",
        "x": 24,
        "y": 88,
        "side": "right"
      }
    ]
  },
  "lspine-ap": {
    "file": "/media/lspine-ap.webp",
    "width": 521,
    "height": 924,
    "source_url": "https://commons.wikimedia.org/wiki/File:LWS_ap.jpg",
    "author": "Couraco",
    "license": "CC BY-SA 3.0",
    "license_url": "https://creativecommons.org/licenses/by-sa/3.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "landmarks": [
      {
        "label": "腰椎棘突",
        "x": 52,
        "y": 47,
        "side": "left"
      },
      {
        "label": "腰椎椎體",
        "x": 55,
        "y": 55,
        "side": "right"
      },
      {
        "label": "薦骨",
        "x": 53,
        "y": 77,
        "side": "right"
      }
    ]
  },
  "forearm-ap": {
    "file": "/media/forearm-ap.webp",
    "width": 1214,
    "height": 1400,
    "source_url": "https://commons.wikimedia.org/wiki/File:Osteogenesis_imperfecta_X-ray_(clinically_type_IV)_of_left_forearm.png",
    "author": "Unknown radiologist",
    "license": "Public domain",
    "license_url": "https://creativecommons.org/publicdomain/mark/1.0/",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "來源為成骨不全個案，骨幹明顯彎曲且照野不同於一般前臂正位。",
    "landmarks": [
      {
        "label": "腕部",
        "x": 72,
        "y": 22,
        "side": "left"
      },
      {
        "label": "前臂骨幹",
        "x": 67,
        "y": 49,
        "side": "right"
      }
    ]
  },
  "tibfib-ap": {
    "file": "/media/tibfib-ap.webp",
    "width": 650,
    "height": 965,
    "source_url": "https://commons.wikimedia.org/wiki/File:Severe_Osteomalacia_Related_to_Long-Term_Intravenous_Drug_Abuse_P01_radiograph_of_right_tibia_and_fibula.jpg",
    "author": "Leslie Gamache, Mark R. Burge",
    "license": "CC BY 3.0",
    "license_url": "https://creativecommons.org/licenses/by/3.0",
    "modification_note": "轉為 WebP，必要時等比縮小。",
    "reviewed_date": "2026-12-01",
    "quality_note": "來源為骨軟化個案，箭頭標示骨幹病變。此影像未完整納入兩端關節。",
    "landmarks": [
      {
        "label": "脛骨骨幹",
        "x": 53,
        "y": 46,
        "side": "right"
      },
      {
        "label": "腓骨骨幹",
        "x": 41,
        "y": 49,
        "side": "left"
      }
    ]
  },
  'humerus-ap': {
    file: '/media/humerus-ap.webp',
    width: 236,
    height: 900,
    source_url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC10858097/#Fig3',
    author: 'William M. Oliver, Jamie A. Nicholson, Katrina R. Bell, Thomas H. Carter, Timothy O. White, Nicholas D. Clement, Andrew D. Duckworth, A. Hamish R. W. Simpson',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '從出版商原圖 3C 分離左側單張 AP 影像，保留原投照範圍及面板代號，轉為 WebP；介面疊加繁中標示。',
    reviewed_date: '2026-12-02',
    projection_verification: '圖 3C 圖說依序列為 12 週追蹤的前後位與側位；採圖組左張前後位。可見肱骨頭、全段骨幹與肘關節。',
    label_review_status: 'pending',
    quality_note: '左肱骨幹骨折 12 週追蹤，可見癒合骨痂。攝影涵蓋肱骨頭至肘關節，近端肩胛骨僅部分入鏡。',
    landmarks: [
      { label: '肱骨頭', x: 41, y: 16, side: 'right' },
      { label: '骨折癒合骨痂', x: 65, y: 44, side: 'right' },
      { label: '肱骨幹', x: 45, y: 65, side: 'left' },
      { label: '肘關節', x: 62, y: 94, side: 'left' },
    ],
    subject_type: 'patient',
  },
  'ribs-oblique': {
    file: '/media/ribs-oblique.webp',
    width: 1200,
    height: 1145,
    source_url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC9221744/#children-09-00864-f001',
    author: 'Samuel Enci Quek, Vigil James, Leodivica Castillo, Ronald Ming Ren Tan, Gene Yong-Kwang Ong, Johannes Mayr',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '擷取圖 1B 左斜位實片本體，保留原作者箭頭、框線及側別標記；裁除 A 圖與外側放大插圖，等比縮圖並轉為 WebP。解剖標記另行疊加。',
    reviewed_date: '2026-12-02',
    quality_note: '兒童第三型成骨不全症合併肋骨骨折。原文將此圖標為仰臥左斜位胸片，未記載確切旋轉角度。原圖箭頭與框線保留，供辨讀實例；成人標準照野及擺位以教材判準另行檢查。',
    landmarks: [
      { label: '右側肋骨弧', x: 8, y: 55, side: 'right' },
      { label: '左側肋骨弧', x: 92, y: 43, side: 'left' },
      { label: '胸椎', x: 48, y: 36, side: 'right' },
    ],
    projection_verification: '原始論文圖 1B 圖說明列為左斜位胸部實片，影像本身保留 L 與 SUPINE。原文未記錄具體體位名稱與旋轉角度。',
    label_review_status: 'pending',
    subject_type: 'patient',
  },
  'sacrum-ap-axial': {
    file: '/media/sacrum-ap-axial.webp',
    width: 406,
    height: 323,
    source_url: 'https://psychosocial.com/index.php/ijpr/article/view/6570',
    author: 'Rini Indrati, Siti Daryati, Dewi Kartikasari, Sri Mulyati',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '由出版商 PDF 第 3 頁的圖 2b 擷取內嵌影像，保留原照野及 L／B1 標記，轉為 WebP；介面疊加繁中標示。',
    reviewed_date: '2026-12-02',
    projection_verification: '圖 2b 圖說標示為薦骨 AP 軸位。研究方法以骨盆模體實際曝光，中心射線頭側 15°，射源至影像接收器距離 100 公分。',
    label_review_status: 'pending',
    subject_type: 'phantom',
    quality_note: '骨盆模體的實際 X 光曝光影像，用於觀察薦骨和兩側薦髂關節的投影。影像未使用病人，無法示範臨床病變。',
    landmarks: [
      { label: '腰薦交界', x: 47, y: 35, side: 'right' },
      { label: '右側薦骨孔', x: 39, y: 49, side: 'left' },
      { label: '左薦髂關節', x: 68, y: 48, side: 'right' },
      { label: '薦骨中線', x: 50, y: 62, side: 'right' },
    ],
  },
  'skull-pa': {
    file: '/media/skull-pa.webp',
    width: 1072,
    height: 1087,
    source_url: 'https://pmc.ncbi.nlm.nih.gov/articles/PMC12397749/#FIG3',
    author: 'Manhar Shinh',
    license: 'CC BY 4.0',
    license_url: 'https://creativecommons.org/licenses/by/4.0/',
    modification_note: '從出版社原始圖 3 擷取 D 面板並轉為 WebP，保留圖版字母及原作者箭頭。解剖標記另行疊加。',
    reviewed_date: '2026-12-02',
    quality_note: '此圖為顱鎖骨發育不全症病例。原圖白箭頭指出未閉合的顱縫及囟門。來源面板上緣切及顱頂，岩部骨影偏低。可藉此比對全顱涵蓋，以及 0° PA 的岩部骨影判準。',
    projection_verification: '病例內文及圖 3D 圖說均明記顱骨後前位。雙側眼眶可見，岩部仍投影於眼眶區。原文未報告管球角度及 SID。',
    label_review_status: 'pending',
    landmarks: [
      { label: '顱縫投影', x: 53, y: 17, side: 'right' },
      { label: '眼眶上緣', x: 29, y: 39, side: 'left' },
      { label: '鼻中隔', x: 48, y: 59, side: 'right' },
    ],
    subject_type: 'patient',
  },
};
