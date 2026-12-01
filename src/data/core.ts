const guideSources = [
  { name: 'iRadTech · 公開示範', url: 'https://iradtech.com/iradtech-mobile-web-images/', note: '已比對胸部 PA 的站姿、入射方向、中心、照野與品質判準。' },
  { name: 'ASRT Radiography Positioning Guide', url: 'https://www.asrt.org/main/continuing-education/earn-ce/featured-ce/radiography-positioning-guide-institutional', note: '已查閱機構版公開教材大綱，個別單元需教材存取權。' },
];

export const core = [
  {
    id: 'chest-pa',
    region: 'thorax',
    angle: '0°（垂直板面）',
    sid: '約 180 公分',
    name: '胸部',
    code: 'PA',
    projection: '胸部後前位',
    english: 'Chest · Posteroanterior',
    description: '從鎖骨、肩胛骨與肺野判讀站立胸部後前位的擺位品質。',
    direction: '後 → 前',
    center: '第七胸椎高度',
    steps: [
      { title: '怎麼擺', text: '站立面向直立偵測板，胸前靠近板面，軀幹中線對準中央。下巴抬離肺尖，雙肩放低並前捲。依指示深吸氣後短暫屏息。' },
      { title: '照哪裡', text: '中心射線自背部向前，垂直於偵測板，對準約第七胸椎高度的軀幹中線。一般站立胸片常用約 180 公分的射源至偵測器距離。' },
      { title: '涵蓋哪裡', text: '照野涵蓋雙側肺尖、肺外緣與兩側肋膈角。依胸廓大小調整照野，保留辨識這些邊界所需的範圍。' },
      { title: '怎樣算合格', text: '雙側鎖骨內端至胸椎棘突的距離應大致相等，肩胛骨大致移出肺野。肺尖至肋膈角完整，肺野充分展開，輪廓清晰。' },
      { title: '常見錯誤', text: '兩側鎖骨內端和棘突的相對距離不同時，先檢查是否旋轉。若肩胛骨與肺野重疊，重新確認雙肩是否充分前捲。' },
    ],
    sources: [
      { name: 'Radiopaedia · Chest (PA view)', url: 'https://radiopaedia.org/articles/chest-pa-view', note: '胸部後前位投照條目，查核時頁面拒絕存取。' },
      ...guideSources,
    ],
    quiz: {
      prompt: '辨認胸部 PA 是否旋轉時，先比較哪一組線索？',
      options: ['肺尖與鎖骨的高度', '雙側鎖骨內端到棘突的距離', '雙側肋膈角的清楚程度'],
      correct: 1,
      explanation: '雙側鎖骨內端至棘突的距離應大致相等。左右明顯不對稱時，應回看病人是否有軀幹旋轉。',
    },
  },
  {
    id: 'knee-ap',
    region: 'lower',
    angle: '依體型與院內規範',
    sid: '依院內規範',
    name: '膝關節',
    code: 'AP',
    projection: '膝關節前後位',
    english: 'Knee · Anteroposterior',
    description: '從關節間隙與腓骨頭的重疊情形，判讀膝關節前後位的擺位品質。',
    direction: '前 → 後',
    center: '髕骨下緣遠端',
    steps: [
      { title: '怎麼擺', text: '仰臥或坐姿，支撐患側腿並在可耐受範圍內伸直。將膝關節置中，確認髕骨朝前。遇外傷或疼痛時，維持安全支撐並避免強行轉動。' },
      { title: '照哪裡', text: '中心射線由前往後對準膝關節，常以髕骨下緣遠端約 1 至 1.5 公分為定位點。射線角度依個體及院內投照規範調整。' },
      { title: '涵蓋哪裡', text: '照野以膝關節為中心，納入股骨遠端、脛骨和腓骨近端，以及周圍軟組織邊緣。' },
      { title: '怎樣算合格', text: '股骨內外髁外觀大致對稱，腓骨頭與外側脛骨輕度重疊，脛股關節間隙可辨。' },
      { title: '常見錯誤', text: '腓骨頭與脛骨重疊過多或幾乎完全分離時，先檢查肢體旋轉。脛股關節間隙難以辨認時，再檢查膝部是否屈曲及射線角度。' },
    ],
    sources: [
      { name: 'Radiopaedia · Knee (AP view)', url: 'https://radiopaedia.org/articles/knee-ap-view', note: '膝關節前後位投照條目，查核時頁面拒絕存取。' },
      { name: 'CE4RT · Radiographic Positioning of the Knee in AP Views', url: 'https://ce4rt.com/rad-tech-talk/resources/radiographic-positioning-of-the-knee-in-ap-views/', note: '已比對膝關節 AP 的姿勢、中心、照野與品質判準。' },
      ...guideSources,
    ],
    quiz: {
      prompt: '一般膝關節 AP 的腓骨頭與外側脛骨應呈現什麼關係？',
      options: ['腓骨頭完全被脛骨遮住', '腓骨頭與脛骨完全分離', '腓骨頭與脛骨輕度重疊'],
      correct: 2,
      explanation: '一般 AP 擺位下腓骨頭與外側脛骨輕度重疊。重疊過多或幾乎完全分離時，可回查膝部旋轉。',
    },
  },
];
