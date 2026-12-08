import { ExportFormat, FilterPresetId } from '../types/editor';

export type Locale = 'en' | 'zh-CN' | 'zh-TW' | 'ja';

export interface LocaleOption {
  id: Locale;
  label: string;
}

export const LOCALE_OPTIONS: LocaleOption[] = [
  { id: 'en', label: 'English' },
  { id: 'zh-CN', label: '简体中文' },
  { id: 'zh-TW', label: '繁體中文' },
  { id: 'ja', label: '日本語' },
];

export interface TranslationDict {
  brand: string;
  navAria: string;
  tabCrop: string;
  tabFilters: string;
  tabExport: string;
  importBtn: string;
  close: string;
  noPhoto: string;
  noPhotoShort: string;
  untitledImage: string;
  fileInputAria: string;
  inspectorAria: string;
  stageAria: string;

  // Picker
  pickerTitle: string;
  pickerDropTitle: string;
  pickerSelectBtn: string;
  pickerPasteBtn: string;

  // Stage controls
  undo: string;
  redo: string;
  undoAria: string;
  redoAria: string;
  compare: string;
  resetAll: string;
  closeImageAria: string;
  dropReplace: string;
  splitSliderAria: string;
  originalLabel: string;
  compressedPreviewTag: string;
  editedTag: string;
  panModeAria: string;
  panModeTitle: string;
  panLabel: string;
  zoomOutAria: string;
  zoomInAria: string;
  zoomSliderAria: string;
  actualSizeAria: string;
  fitLabel: string;
  handleLabels: {
    nw: string;
    n: string;
    ne: string;
    e: string;
    se: string;
    s: string;
    sw: string;
    w: string;
  };

  // Crop panel
  aspectTitle: string;
  aspectGroupAria: string;
  aspectFree: string;
  sizeTitle: string;
  lockAspectAria: string;
  unlockAspectAria: string;
  widthLabel: string;
  heightLabel: string;
  applyCrop: string;
  appliedCrop: string;
  reset: string;
  rotateFlipTitle: string;
  rotateCcwAria: string;
  rotateCwAria: string;
  flipHorizontalAria: string;
  flipVerticalAria: string;
  flipHorizontal: string;
  flipVertical: string;
  straightenLabel: string;
  zeroAngle: string;

  // Filter panel
  presetsTitle: string;
  presets: Record<FilterPresetId, string>;
  toneTitle: string;
  colorTitle: string;
  dblClickReset: string;
  sliders: {
    brightness: string;
    contrast: string;
    exposure: string;
    sharpen: string;
    vignette: string;
    saturation: string;
    temperature: string;
    tint: string;
    hueRotate: string;
    sepia: string;
    blur: string;
  };

  // Export panel
  sizeCardTitle: string;
  calculating: string;
  outputLabel: string;
  sourceLabel: string;
  savedLabel: (pct: number) => string;
  sameSize: string;
  formatTitle: string;
  formatGroupAria: string;
  formatDescriptions: Record<ExportFormat, string>;
  avifFallbackNotice: string;
  targetSizeToggle: string;
  qualityLabel: string;
  qualityReadout: (q: number) => string;
  maxLimitKb: string;
  qualityLow: string;
  qualityBalanced: string;
  qualityHigh: string;
  resizeTitle: string;
  scaleOriginal: string;
  scalePercent: string;
  scaleMaxWidth: string;
  transparentFill: string;
  previewQuality: string;
  exitPreviewQuality: string;
  exportBtn: (formatLabel: string, sizeText?: string) => string;
  exportedMessage: (fileName: string, sizeText: string) => string;

  // Errors & clipboard
  errInvalidImage: string;
  errDecodeFailed: string;
  hintPressPaste: string;
  hintNoClipboardImage: string;

  // Settings menu
  settingsAria: string;
  settingsTitle: string;
  settingsLanguage: string;
  settingsDefaultFormat: string;
  settingsDefaultQuality: string;
  settingsCropGrid: string;
  settingsFilenameSuffix: string;
  settingsResetDefaults: string;
  prevPageAria: string;
  nextPageAria: string;
  convertingLabel: string;
}

export const TRANSLATIONS: Record<Locale, TranslationDict> = {
  en: {
    brand: 'Dor.Cut',
    navAria: 'Main workspace navigation',
    tabCrop: 'Crop',
    tabFilters: 'Adjust',
    tabExport: 'Export',
    importBtn: 'Import',
    close: 'Close',
    noPhoto: 'No photo selected',
    noPhotoShort: 'No photo',
    untitledImage: 'Untitled',
    fileInputAria: 'Select local image file',
    inspectorAria: 'Image inspector panel',
    stageAria: 'Image canvas workspace',

    pickerTitle: 'Select or drop a photo',
    pickerDropTitle: 'Drop to open',
    pickerSelectBtn: 'Choose Photo',
    pickerPasteBtn: 'Paste',

    undo: 'Undo',
    redo: 'Redo',
    undoAria: 'Undo (Ctrl+Z)',
    redoAria: 'Redo (Ctrl+Y)',
    compare: 'Compare',
    resetAll: 'Reset',
    closeImageAria: 'Close current photo',
    dropReplace: 'Drop to replace',
    splitSliderAria: 'Before and after split slider',
    originalLabel: 'Original',
    compressedPreviewTag: 'Compressed',
    editedTag: 'Edited',
    panModeAria: 'Hand pan mode',
    panModeTitle: 'Pan canvas',
    panLabel: 'Pan',
    zoomOutAria: 'Zoom out',
    zoomInAria: 'Zoom in',
    zoomSliderAria: 'Canvas zoom level',
    actualSizeAria: 'Actual size 100%',
    fitLabel: 'Fit',
    handleLabels: {
      nw: 'Top-left crop handle',
      n: 'Top crop handle',
      ne: 'Top-right crop handle',
      e: 'Right crop handle',
      se: 'Bottom-right crop handle',
      s: 'Bottom crop handle',
      sw: 'Bottom-left crop handle',
      w: 'Left crop handle',
    },

    aspectTitle: 'Ratio',
    aspectGroupAria: 'Crop aspect ratio',
    aspectFree: 'Free',
    sizeTitle: 'Size (px)',
    lockAspectAria: 'Lock aspect ratio',
    unlockAspectAria: 'Unlock aspect ratio',
    widthLabel: 'W',
    heightLabel: 'H',
    applyCrop: 'Apply Crop',
    appliedCrop: 'Applied',
    reset: 'Reset',
    rotateFlipTitle: 'Rotate & Flip',
    rotateCcwAria: 'Rotate 90° counter-clockwise',
    rotateCwAria: 'Rotate 90° clockwise',
    flipHorizontalAria: 'Flip horizontal',
    flipVerticalAria: 'Flip vertical',
    flipHorizontal: 'Flip H',
    flipVertical: 'Flip V',
    straightenLabel: 'Straighten',
    zeroAngle: 'Zero',

    presetsTitle: 'Presets',
    presets: {
      none: 'Original',
      vivid: 'Vivid',
      cinematic: 'Cinematic',
      warmFilm: 'Warm Film',
      fresh: 'Fresh',
      mono: 'Mono',
      noir: 'Noir',
      vintage: 'Vintage',
    },
    toneTitle: 'Light',
    colorTitle: 'Color',
    dblClickReset: 'Double-click to reset',
    sliders: {
      brightness: 'Brightness',
      contrast: 'Contrast',
      exposure: 'Exposure',
      sharpen: 'Sharpen',
      vignette: 'Vignette',
      saturation: 'Saturation',
      temperature: 'Temp',
      tint: 'Tint',
      hueRotate: 'Hue',
      sepia: 'Sepia',
      blur: 'Blur',
    },

    sizeCardTitle: 'Size',
    calculating: 'Encoding...',
    outputLabel: 'Output',
    sourceLabel: 'Original',
    savedLabel: (pct) => `-${pct}%`,
    sameSize: '0%',
    formatTitle: 'Format',
    formatGroupAria: 'Export format',
    formatDescriptions: {
      [ExportFormat.JPEG]: 'Universal photo',
      [ExportFormat.PNG]: 'Lossless · Alpha',
      [ExportFormat.WebP]: 'Compact · Alpha',
      [ExportFormat.AVIF]: 'Ultra-small · High quality',
      [ExportFormat.BMP]: 'Uncompressed bitmap',
    },
    avifFallbackNotice: 'AVIF unsupported here, using WebP',
    targetSizeToggle: 'Target file size',
    qualityLabel: 'Quality',
    qualityReadout: (q) => `Q ${q}%`,
    maxLimitKb: 'Max (KB)',
    qualityLow: 'Smallest',
    qualityBalanced: 'Balanced',
    qualityHigh: 'Best',
    resizeTitle: 'Resize',
    scaleOriginal: 'Original',
    scalePercent: 'Scale',
    scaleMaxWidth: 'Max W',
    transparentFill: 'Matte fill',
    previewQuality: 'Preview Compression',
    exitPreviewQuality: 'Exit Preview',
    exportBtn: (fmt, size) => (size ? `Export ${fmt} (${size})` : `Export ${fmt}`),
    exportedMessage: (name, size) => `Saved ${name} · ${size}`,

    errInvalidImage: 'Please choose an image file',
    errDecodeFailed: 'Could not decode image',
    hintPressPaste: 'Press Ctrl+V / ⌘V to paste',
    hintNoClipboardImage: 'No image in clipboard',

    settingsAria: 'Settings',
    settingsTitle: 'Settings',
    settingsLanguage: 'Language',
    settingsDefaultFormat: 'Default Format',
    settingsDefaultQuality: 'Default Quality',
    settingsCropGrid: 'Crop Grid',
    settingsFilenameSuffix: 'Append "-edited"',
    settingsResetDefaults: 'Reset Defaults',
    prevPageAria: 'Previous page',
    nextPageAria: 'Next page',
    convertingLabel: 'Converting...',
  },

  'zh-CN': {
    brand: 'Dor.Cut',
    navAria: '主工作区导航',
    tabCrop: '裁剪',
    tabFilters: '调色',
    tabExport: '导出',
    importBtn: '导入',
    close: '关闭',
    noPhoto: '未选择照片',
    noPhotoShort: '未选照片',
    untitledImage: '未命名',
    fileInputAria: '选择本地图片文件',
    inspectorAria: '图像参数调节面板',
    stageAria: '图像画布编辑区',

    pickerTitle: '选择或拖入照片',
    pickerDropTitle: '松开载入',
    pickerSelectBtn: '选择照片',
    pickerPasteBtn: '粘贴',

    undo: '撤销',
    redo: '重做',
    undoAria: '撤销 (Ctrl+Z)',
    redoAria: '重做 (Ctrl+Y)',
    compare: '对比',
    resetAll: '还原',
    closeImageAria: '关闭当前照片',
    dropReplace: '松开替换',
    splitSliderAria: '原图与效果分屏对比滑杆',
    originalLabel: '原图',
    compressedPreviewTag: '压缩预览',
    editedTag: '调色后',
    panModeAria: '抓手平移模式',
    panModeTitle: '平移画布',
    panLabel: '平移',
    zoomOutAria: '缩小图片',
    zoomInAria: '放大图片',
    zoomSliderAria: '画布缩放比例',
    actualSizeAria: '实际像素 100%',
    fitLabel: '适应',
    handleLabels: {
      nw: '左上角裁剪点',
      n: '顶部裁剪点',
      ne: '右上角裁剪点',
      e: '右侧裁剪点',
      se: '右下角裁剪点',
      s: '底部裁剪点',
      sw: '左下角裁剪点',
      w: '左侧裁剪点',
    },

    aspectTitle: '比例',
    aspectGroupAria: '裁剪比例',
    aspectFree: '自由',
    sizeTitle: '尺寸 (px)',
    lockAspectAria: '锁定宽高比例',
    unlockAspectAria: '解除比例锁定',
    widthLabel: '宽',
    heightLabel: '高',
    applyCrop: '应用裁剪',
    appliedCrop: '已应用',
    reset: '重置',
    rotateFlipTitle: '旋转与翻转',
    rotateCcwAria: '逆时针旋转 90 度',
    rotateCwAria: '顺时针旋转 90 度',
    flipHorizontalAria: '水平翻转',
    flipVerticalAria: '垂直翻转',
    flipHorizontal: '水平',
    flipVertical: '垂直',
    straightenLabel: '微调角度',
    zeroAngle: '归零',

    presetsTitle: '滤镜预设',
    presets: {
      none: '原图',
      vivid: '鲜明',
      cinematic: '电影感',
      warmFilm: '暖色胶片',
      fresh: '通透',
      mono: '黑白',
      noir: '暗调',
      vintage: '复古',
    },
    toneTitle: '光影',
    colorTitle: '色彩',
    dblClickReset: '双击归零',
    sliders: {
      brightness: '亮度',
      contrast: '对比度',
      exposure: '曝光',
      sharpen: '锐化',
      vignette: '暗角',
      saturation: '饱和度',
      temperature: '色温',
      tint: '色调',
      hueRotate: '色相',
      sepia: '复古',
      blur: '模糊',
    },

    sizeCardTitle: '体积',
    calculating: '计算中...',
    outputLabel: '导出',
    sourceLabel: '原图',
    savedLabel: (pct) => `省 ${pct}%`,
    sameSize: '持平',
    formatTitle: '格式',
    formatGroupAria: '导出格式',
    formatDescriptions: {
      [ExportFormat.JPEG]: '通用照片格式',
      [ExportFormat.PNG]: '无损 · 支持透明',
      [ExportFormat.WebP]: '高压缩 · 支持透明',
      [ExportFormat.AVIF]: '极小体积 · 高画质',
      [ExportFormat.BMP]: '无压缩位图',
    },
    avifFallbackNotice: '浏览器不支持 AVIF，已转为 WebP',
    targetSizeToggle: '按目标体积压缩',
    qualityLabel: '画质',
    qualityReadout: (q) => `画质 ${q}%`,
    maxLimitKb: '上限 (KB)',
    qualityLow: '小体积',
    qualityBalanced: '均衡',
    qualityHigh: '高画质',
    resizeTitle: '缩放',
    scaleOriginal: '原尺寸',
    scalePercent: '比例',
    scaleMaxWidth: '限宽',
    transparentFill: '透明底色',
    previewQuality: '预览压缩画质',
    exitPreviewQuality: '退出画质预览',
    exportBtn: (fmt, size) => (size ? `导出 ${fmt} (${size})` : `导出 ${fmt}`),
    exportedMessage: (name, size) => `已导出 ${name} · ${size}`,

    errInvalidImage: '请选择图片文件',
    errDecodeFailed: '图片无法解码',
    hintPressPaste: '请按 Ctrl+V / ⌘V 粘贴',
    hintNoClipboardImage: '剪贴板暂无图片',

    settingsAria: '设置',
    settingsTitle: '设置',
    settingsLanguage: '语言',
    settingsDefaultFormat: '默认格式',
    settingsDefaultQuality: '默认画质',
    settingsCropGrid: '裁剪参考线',
    settingsFilenameSuffix: '添加 -edited 后缀',
    settingsResetDefaults: '恢复默认',
    prevPageAria: '上一页',
    nextPageAria: '下一页',
    convertingLabel: '转换中...',
  },

  'zh-TW': {
    brand: 'Dor.Cut',
    navAria: '主工作區導覽',
    tabCrop: '裁切',
    tabFilters: '調色',
    tabExport: '匯出',
    importBtn: '匯入',
    close: '關閉',
    noPhoto: '尚未選擇相片',
    noPhotoShort: '未選相片',
    untitledImage: '未命名',
    fileInputAria: '選擇本機圖片檔案',
    inspectorAria: '影像參數面板',
    stageAria: '影像畫布編輯區',

    pickerTitle: '選擇或拖入相片',
    pickerDropTitle: '放開載入',
    pickerSelectBtn: '選擇相片',
    pickerPasteBtn: '貼上',

    undo: '復原',
    redo: '重做',
    undoAria: '復原 (Ctrl+Z)',
    redoAria: '重做 (Ctrl+Y)',
    compare: '對比',
    resetAll: '還原',
    closeImageAria: '關閉目前相片',
    dropReplace: '放開替換',
    splitSliderAria: '原圖與效果分屏對比滑桿',
    originalLabel: '原圖',
    compressedPreviewTag: '壓縮預覽',
    editedTag: '調色後',
    panModeAria: '平移畫布模式',
    panModeTitle: '平移畫布',
    panLabel: '平移',
    zoomOutAria: '縮小圖片',
    zoomInAria: '放大圖片',
    zoomSliderAria: '畫布縮放比例',
    actualSizeAria: '實際像素 100%',
    fitLabel: '適應',
    handleLabels: {
      nw: '左上角裁切點',
      n: '頂部裁切點',
      ne: '右上角裁切點',
      e: '右側裁切點',
      se: '右下角裁切點',
      s: '底部裁切點',
      sw: '左下角裁切點',
      w: '左側裁切點',
    },

    aspectTitle: '比例',
    aspectGroupAria: '裁切比例',
    aspectFree: '自由',
    sizeTitle: '尺寸 (px)',
    lockAspectAria: '鎖定長寬比例',
    unlockAspectAria: '解除比例鎖定',
    widthLabel: '寬',
    heightLabel: '高',
    applyCrop: '套用裁切',
    appliedCrop: '已套用',
    reset: '重設',
    rotateFlipTitle: '旋轉與翻轉',
    rotateCcwAria: '逆時針旋轉 90 度',
    rotateCwAria: '順時針旋轉 90 度',
    flipHorizontalAria: '水平翻轉',
    flipVerticalAria: '垂直翻轉',
    flipHorizontal: '水平',
    flipVertical: '垂直',
    straightenLabel: '微調角度',
    zeroAngle: '歸零',

    presetsTitle: '濾鏡預設',
    presets: {
      none: '原圖',
      vivid: '鮮明',
      cinematic: '電影感',
      warmFilm: '暖色底片',
      fresh: '通透',
      mono: '黑白',
      noir: '暗調',
      vintage: '復古',
    },
    toneTitle: '光影',
    colorTitle: '色彩',
    dblClickReset: '雙擊歸零',
    sliders: {
      brightness: '亮度',
      contrast: '對比度',
      exposure: '曝光',
      sharpen: '銳化',
      vignette: '暗角',
      saturation: '飽和度',
      temperature: '色溫',
      tint: '色調',
      hueRotate: '色相',
      sepia: '復古',
      blur: '模糊',
    },

    sizeCardTitle: '檔案大小',
    calculating: '計算中...',
    outputLabel: '匯出',
    sourceLabel: '原圖',
    savedLabel: (pct) => `省 ${pct}%`,
    sameSize: '持平',
    formatTitle: '格式',
    formatGroupAria: '匯出格式',
    formatDescriptions: {
      [ExportFormat.JPEG]: '通用相片格式',
      [ExportFormat.PNG]: '無損 · 支援透明',
      [ExportFormat.WebP]: '高壓縮 · 支援透明',
      [ExportFormat.AVIF]: '極小體積 · 高畫質',
      [ExportFormat.BMP]: '無壓縮點陣圖',
    },
    avifFallbackNotice: '瀏覽器不支援 AVIF，已轉為 WebP',
    targetSizeToggle: '依目標大小壓縮',
    qualityLabel: '畫質',
    qualityReadout: (q) => `畫質 ${q}%`,
    maxLimitKb: '上限 (KB)',
    qualityLow: '小體積',
    qualityBalanced: '均衡',
    qualityHigh: '高畫質',
    resizeTitle: '縮放',
    scaleOriginal: '原尺寸',
    scalePercent: '比例',
    scaleMaxWidth: '限寬',
    transparentFill: '透明底色',
    previewQuality: '預覽壓縮畫質',
    exitPreviewQuality: '結束畫質預覽',
    exportBtn: (fmt, size) => (size ? `匯出 ${fmt} (${size})` : `匯出 ${fmt}`),
    exportedMessage: (name, size) => `已匯出 ${name} · ${size}`,

    errInvalidImage: '請選擇圖片檔案',
    errDecodeFailed: '無法解碼圖片',
    hintPressPaste: '請按 Ctrl+V / ⌘V 貼上',
    hintNoClipboardImage: '剪貼簿尚無圖片',

    settingsAria: '設定',
    settingsTitle: '設定',
    settingsLanguage: '語言',
    settingsDefaultFormat: '預設格式',
    settingsDefaultQuality: '預設畫質',
    settingsCropGrid: '裁切格線',
    settingsFilenameSuffix: '加上 -edited 後綴',
    settingsResetDefaults: '重設為預設值',
    prevPageAria: '上一頁',
    nextPageAria: '下一頁',
    convertingLabel: '轉換中...',
  },

  ja: {
    brand: 'Dor.Cut',
    navAria: 'メインナビゲーション',
    tabCrop: '切り抜き',
    tabFilters: '調整',
    tabExport: '書き出し',
    importBtn: '開く',
    close: '閉じる',
    noPhoto: '写真未選択',
    noPhotoShort: '未選択',
    untitledImage: '名称未設定',
    fileInputAria: 'ローカル画像を選択',
    inspectorAria: '編集パネル',
    stageAria: 'キャンバス領域',

    pickerTitle: '写真を選択またはドロップ',
    pickerDropTitle: 'ドロップして開く',
    pickerSelectBtn: '写真を選択',
    pickerPasteBtn: '貼り付け',

    undo: '元に戻す',
    redo: 'やり直す',
    undoAria: '元に戻す (Ctrl+Z)',
    redoAria: 'やり直す (Ctrl+Y)',
    compare: '比較',
    resetAll: '元に戻す',
    closeImageAria: '写真を閉じる',
    dropReplace: 'ドロップして置換',
    splitSliderAria: 'ビフォー・アフター比較スライダー',
    originalLabel: '元画像',
    compressedPreviewTag: '圧縮プレビュー',
    editedTag: '編集後',
    panModeAria: '手のひら移動モード',
    panModeTitle: 'キャンバス移動',
    panLabel: '移動',
    zoomOutAria: '縮小',
    zoomInAria: '拡大',
    zoomSliderAria: 'ズーム倍率',
    actualSizeAria: '等倍 100%',
    fitLabel: '全体',
    handleLabels: {
      nw: '左上の切り抜きハンドル',
      n: '上の切り抜きハンドル',
      ne: '右上の切り抜きハンドル',
      e: '右の切り抜きハンドル',
      se: '右下の切り抜きハンドル',
      s: '下の切り抜きハンドル',
      sw: '左下の切り抜きハンドル',
      w: '左の切り抜きハンドル',
    },

    aspectTitle: '比率',
    aspectGroupAria: '切り抜き比率',
    aspectFree: '自由',
    sizeTitle: 'サイズ (px)',
    lockAspectAria: '縦横比をロック',
    unlockAspectAria: '縦横比ロック解除',
    widthLabel: '幅',
    heightLabel: '高さ',
    applyCrop: '適用',
    appliedCrop: '適用済み',
    reset: 'リセット',
    rotateFlipTitle: '回転・反転',
    rotateCcwAria: '左に90度回転',
    rotateCwAria: '右に90度回転',
    flipHorizontalAria: '左右反転',
    flipVerticalAria: '上下反転',
    flipHorizontal: '左右',
    flipVertical: '上下',
    straightenLabel: '傾き補正',
    zeroAngle: '0°に戻す',

    presetsTitle: 'プリセット',
    presets: {
      none: 'オリジナル',
      vivid: '鮮やか',
      cinematic: 'シネマ',
      warmFilm: '暖色フィルム',
      fresh: '爽やか',
      mono: 'モノクロ',
      noir: 'ノワール',
      vintage: 'ビンテージ',
    },
    toneTitle: '光・階調',
    colorTitle: 'カラー',
    dblClickReset: 'ダブルクリックで初期化',
    sliders: {
      brightness: '明るさ',
      contrast: 'コントラスト',
      exposure: '露光量',
      sharpen: 'シャープ',
      vignette: '周辺減光',
      saturation: '彩度',
      temperature: '色温度',
      tint: '色合い',
      hueRotate: '色相',
      sepia: 'セピア',
      blur: 'ぼかし',
    },

    sizeCardTitle: '容量',
    calculating: '計算中...',
    outputLabel: '書き出し',
    sourceLabel: '元サイズ',
    savedLabel: (pct) => `-${pct}%`,
    sameSize: '0%',
    formatTitle: '形式',
    formatGroupAria: '書き出し形式',
    formatDescriptions: {
      [ExportFormat.JPEG]: '標準写真形式',
      [ExportFormat.PNG]: '可逆圧縮・透過対応',
      [ExportFormat.WebP]: '高圧縮・透過対応',
      [ExportFormat.AVIF]: '超軽量・高画質',
      [ExportFormat.BMP]: '無圧縮ビットマップ',
    },
    avifFallbackNotice: 'AVIF非対応のため WebP で書き出します',
    targetSizeToggle: '目標サイズで圧縮',
    qualityLabel: '画質',
    qualityReadout: (q) => `画質 ${q}%`,
    maxLimitKb: '上限 (KB)',
    qualityLow: '軽量',
    qualityBalanced: '標準',
    qualityHigh: '高画質',
    resizeTitle: 'リサイズ',
    scaleOriginal: '原寸',
    scalePercent: '倍率',
    scaleMaxWidth: '最大幅',
    transparentFill: '透過背景色',
    previewQuality: '圧縮画質をプレビュー',
    exitPreviewQuality: 'プレビュー終了',
    exportBtn: (fmt, size) => (size ? `${fmt} で保存 (${size})` : `${fmt} で保存`),
    exportedMessage: (name, size) => `保存完了 ${name} · ${size}`,

    errInvalidImage: '画像ファイルを選択してください',
    errDecodeFailed: '画像を読み込めませんでした',
    hintPressPaste: 'Ctrl+V / ⌘V で貼り付け',
    hintNoClipboardImage: 'クリップボードに画像がありません',

    settingsAria: '設定',
    settingsTitle: '設定',
    settingsLanguage: '言語',
    settingsDefaultFormat: '既定の形式',
    settingsDefaultQuality: '既定の画質',
    settingsCropGrid: '三分割グリッド',
    settingsFilenameSuffix: '-edited を付与',
    settingsResetDefaults: '初期設定に戻す',
    prevPageAria: '前のページ',
    nextPageAria: '次のページ',
    convertingLabel: '変換中...',
  },
};

export function isValidLocale(value: unknown): value is Locale {
  return value === 'en' || value === 'zh-CN' || value === 'zh-TW' || value === 'ja';
}
