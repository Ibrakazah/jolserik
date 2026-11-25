// UI strings: kk / ru / en / zh. Kazakh and Chinese are AI translations checked by AI (see evals/content_report.md).
export const LANGS = ["kk", "ru", "en", "zh"];
export const LANG_LABEL = { kk: "Қаз", ru: "Рус", en: "Eng", zh: "中文" };

const S = {
  tagline: {
    kk: "Байланыссыз саябақ серігі",
    ru: "Попутчик по нацпарку без связи",
    en: "Your offline national-park companion",
    zh: "无网络也能用的国家公园向导",
  },
  choose_park: { kk: "Саябақты таңдаңыз", ru: "Выберите парк", en: "Choose a park", zh: "选择公园" },
  choose_hint: {
    kk: "Жолға дейін, байланыс бар жерде жүктеп алыңыз: картадан бастап гидке дейін бәрі телефонда сақталады.",
    ru: "Скачайте до поездки, пока есть связь: карта, туалеты, гид и правила останутся в телефоне.",
    en: "Download before the trip while you have signal: map, toilets, guide and rules stay on your phone.",
    zh: "出发前在有网络时下载：地图、厕所、导览和规定都会保存在手机里。",
  },
  download: { kk: "Офлайн үшін жүктеу", ru: "Скачать для офлайна", en: "Download for offline", zh: "下载离线包" },
  downloading: { kk: "Жүктелуде…", ru: "Загрузка…", en: "Downloading…", zh: "下载中…" },
  open: { kk: "Ашу", ru: "Открыть", en: "Open", zh: "打开" },
  saved_offline: { kk: "Офлайн сақталған", ru: "Сохранено офлайн", en: "Saved offline", zh: "已离线保存" },
  remove: { kk: "Өшіру", ru: "Удалить", en: "Remove", zh: "删除" },
  online: { kk: "Желіде", ru: "Онлайн", en: "Online", zh: "在线" },
  offline: { kk: "Байланыс жоқ — бәрі жұмыс істейді", ru: "Нет связи — всё работает", en: "No signal — all works", zh: "无网络——功能正常" },
  pois: { kk: "нысан", ru: "точек", en: "places", zh: "个地点" },
  stories_n: { kk: "әңгіме", ru: "историй", en: "stories", zh: "个故事" },
  data_src: { kk: "Дерек көзі", ru: "Данные", en: "Data", zh: "数据" },

  tab_near: { kk: "Жақын", ru: "Рядом", en: "Nearby", zh: "附近" },
  tab_sun: { kk: "Күн батуы", ru: "Закат", en: "Sunset", zh: "日落" },
  tab_guide: { kk: "Гид", ru: "Гид", en: "Guide", zh: "导览" },
  tab_report: { kk: "Хабарлау", ru: "Сообщить", en: "Report", zh: "报告" },

  you_here: { kk: "Сіз осындасыз", ru: "Вы здесь", en: "You are here", zh: "您在这里" },
  pos_none: {
    kk: "Орын белгісіз. GPS қосыңыз немесе демо-орынды таңдаңыз.",
    ru: "Позиция неизвестна. Включите GPS или выберите демо-позицию.",
    en: "Position unknown. Turn on GPS or pick a demo position.",
    zh: "位置未知。请开启GPS或选择演示位置。",
  },
  gps: { kk: "GPS", ru: "GPS", en: "GPS", zh: "GPS" },
  demo_pos: { kk: "Демо-орын", ru: "Демо-позиция", en: "Demo position", zh: "演示位置" },
  gps_wait: { kk: "GPS ізделуде…", ru: "Ищем GPS…", en: "Waiting for GPS…", zh: "正在定位…" },
  gps_err: { kk: "GPS қолжетімсіз", ru: "GPS недоступен", en: "GPS unavailable", zh: "GPS不可用" },
  gps_far: {
    kk: "Сіз саябақтан тыс жердесіз — демо-орынды қолданыңыз",
    ru: "Вы далеко от парка — для показа используйте демо-позицию",
    en: "You are far from the park — use a demo position to try it",
    zh: "您离公园很远——可使用演示位置体验",
  },
  accuracy: { kk: "дәлдігі", ru: "точность", en: "accuracy", zh: "精度" },
  demo_time: { kk: "Демо-уақыт", ru: "Демо-время", en: "Demo time", zh: "演示时间" },
  real_time: { kk: "нақты уақыт", ru: "реальное время", en: "real time", zh: "实际时间" },

  k_toilets: { kk: "Дәретхана", ru: "Туалет", en: "Toilet", zh: "厕所" },
  k_water: { kk: "Су", ru: "Вода", en: "Water", zh: "水源" },
  k_parking: { kk: "Тұрақ", ru: "Парковка", en: "Parking", zh: "停车场" },
  k_viewpoint: { kk: "Шолу алаңы", ru: "Смотровая", en: "Viewpoint", zh: "观景台" },
  k_shelter: { kk: "Баспана", ru: "Укрытие", en: "Shelter", zh: "避难所" },
  k_camp_site: { kk: "Кемпинг", ru: "Кемпинг", en: "Campsite", zh: "露营地" },
  k_information: { kk: "Ақпарат", ru: "Информация", en: "Information", zh: "信息点" },
  k_cafe: { kk: "Кафе", ru: "Кафе", en: "Café", zh: "咖啡馆" },
  k_guest_house: { kk: "Қонақ үй", ru: "Гостевой дом", en: "Guest house", zh: "民宿" },
  k_hotel: { kk: "Мейманхана", ru: "Гостиница", en: "Hotel", zh: "酒店" },
  k_waste_basket: { kk: "Қоқыс жәшігі", ru: "Урна", en: "Bin", zh: "垃圾桶" },
  k_spring: { kk: "Бұлақ", ru: "Родник", en: "Spring", zh: "泉水" },
  k_drinking_water: { kk: "Ауыз су", ru: "Питьевая вода", en: "Drinking water", zh: "饮用水" },
  k_peak: { kk: "Шың", ru: "Вершина", en: "Peak", zh: "山峰" },
  k_lake: { kk: "Көл", ru: "Озеро", en: "Lake", zh: "湖" },
  k_attraction: { kk: "Көрікті жер", ru: "Достопримечательность", en: "Sight", zh: "景点" },
  k_picnic_site: { kk: "Пикник", ru: "Пикник", en: "Picnic", zh: "野餐区" },
  spring_note: { kk: "бұлақ суын қайнатыңыз", ru: "воду из родника кипятите", en: "boil spring water", zh: "泉水请煮沸后饮用" },

  nearest: { kk: "Ең жақын", ru: "Ближайшее", en: "Nearest", zh: "最近" },
  straight: { kk: "түзу бойынша", ru: "по прямой", en: "straight line", zh: "直线距离" },
  by_trail: { kk: "соқпақпен", ru: "по тропе", en: "by trail", zh: "沿步道" },
  none_type: {
    kk: "Бұл түрдегі нысан пакетте жоқ (OSM-де белгіленбеген).",
    ru: "Таких точек в пакете нет (не отмечены в OpenStreetMap).",
    en: "No such places in the pack (not mapped in OpenStreetMap).",
    zh: "离线包中没有此类地点（OpenStreetMap未标注）。",
  },
  show_map: { kk: "Картадан көрсету", ru: "Показать на карте", en: "Show on map", zh: "在地图上显示" },
  unnamed: { kk: "атаусыз", ru: "без названия", en: "unnamed", zh: "未命名" },

  sunrise: { kk: "Күн шығуы", ru: "Восход", en: "Sunrise", zh: "日出" },
  sunset: { kk: "Күн батуы", ru: "Закат", en: "Sunset", zh: "日落" },
  until_sunset: { kk: "Күн батқанша", ru: "До заката", en: "Until sunset", zh: "距日落" },
  after_sunset: { kk: "Күн батып кетті", ru: "Солнце уже село", en: "The sun has set", zh: "太阳已落山" },
  tz_note: { kk: "Алматы уақыты (UTC+5)", ru: "время Алматы (UTC+5)", en: "Almaty time (UTC+5)", zh: "阿拉木图时间（UTC+5）" },
  return_to: { kk: "Тұраққа қайту", ru: "Вернуться к парковке", en: "Back to parking", zh: "返回停车场" },
  plan_trip: { kk: "Барып қайту", ru: "Сходить и вернуться", en: "Go there and back", zh: "往返行程" },
  pick_target: { kk: "Қайда барасыз?", ru: "Куда хотите сходить?", en: "Where do you want to go?", zh: "想去哪里？" },
  you_make_it: { kk: "Үлгересіз", ru: "Успеваете", en: "You will make it", zh: "来得及" },
  tight: { kk: "Уақыт тығыз", ru: "Впритык", en: "Tight", zh: "时间紧张" },
  no_time: { kk: "Үлгермейсіз", ru: "Не успеете до темноты", en: "Not before dark", zh: "天黑前来不及" },
  margin: { kk: "қор", ru: "запас", en: "margin", zh: "余量" },
  late_by: { kk: "кешігу", ru: "опоздание", en: "late by", zh: "超出" },
  estimate_note: {
    kk: "Бағалау: 4 км/сағ + әр 600 м өрге 1 сағ (Нейсмит ережесі). Уақыт қорын қалдырыңыз.",
    ru: "Оценка: 4 км/ч + 1 ч на каждые 600 м подъёма (правило Нейсмита). Закладывайте запас.",
    en: "Estimate: 4 km/h + 1 h per 600 m of ascent (Naismith's rule). Leave a margin.",
    zh: "估算：时速4公里，每爬升600米加1小时（奈史密斯法则）。请预留余量。",
  },
  method_trail: { kk: "OSM соқпағы бойынша", ru: "по тропе OSM", en: "along OSM trail", zh: "沿OSM步道" },
  method_straight: { kk: "түзу × 1,3 (соқпақ белгісіз)", ru: "прямая × 1,3 (тропа неизвестна)", en: "straight × 1.3 (trail unknown)", zh: "直线×1.3（步道未知）" },
  ascent: { kk: "өрлеу", ru: "подъём", en: "ascent", zh: "爬升" },
  walk: { kk: "жаяу", ru: "пешком", en: "walking", zh: "步行" },
  there: { kk: "Ол жаққа", ru: "Туда", en: "There", zh: "去程" },
  back: { kk: "Кері", ru: "Обратно", en: "Back", zh: "返程" },
  h: { kk: "сағ", ru: "ч", en: "h", zh: "小时" },
  min: { kk: "мин", ru: "мин", en: "min", zh: "分钟" },
  need_pos: { kk: "Алдымен орныңызды анықтаңыз.", ru: "Сначала определите позицию.", en: "Set your position first.", zh: "请先确定位置。" },

  guide_all: { kk: "Саябақ туралы", ru: "О парке", en: "About the park", zh: "关于公园" },
  rules: { kk: "Саябақ ережелері", ru: "Правила парка", en: "Park rules", zh: "公园规定" },
  trash: { kk: "Қоқысты не істеу керек", ru: "Что делать с мусором", en: "What to do with trash", zh: "如何处理垃圾" },
  mt_note: {
    kk: "Қазақша мәтін — ИИ аудармасы, ИИ тексерген.",
    ru: "",
    en: "",
    zh: "机器翻译，经AI检查。",
  },
  read_story: { kk: "Оқу", ru: "Читать", en: "Read", zh: "阅读" },
  close: { kk: "Жабу", ru: "Закрыть", en: "Close", zh: "关闭" },
  elevation: { kk: "биіктігі", ru: "высота", en: "elevation", zh: "海拔" },
  from_you: { kk: "сізден", ru: "от вас", en: "from you", zh: "距您" },
  go_here: { kk: "Барып қайту уақыты", ru: "Успею сходить?", en: "Can I go and return?", zh: "能往返吗？" },

  r_trash: { kk: "Қоқыс / толы жәшік", ru: "Мусор / полная урна", en: "Trash / full bin", zh: "垃圾/垃圾桶满了" },
  r_toilet_broken: { kk: "Дәретхана бұзылған", ru: "Туалет сломан или грязный", en: "Toilet broken or dirty", zh: "厕所损坏或脏" },
  r_toilet_missing: { kk: "Мұнда дәретхана керек", ru: "Здесь нужен туалет", en: "A toilet is needed here", zh: "这里需要厕所" },
  r_danger: { kk: "Қауіпті учаске", ru: "Опасный участок", en: "Dangerous spot", zh: "危险路段" },
  r_other: { kk: "Басқа", ru: "Другое", en: "Other", zh: "其他" },
  note_ph: { kk: "Қысқаша жазыңыз (міндетті емес)", ru: "Коротко опишите (необязательно)", en: "Short note (optional)", zh: "简短说明（可选）" },
  save_report: { kk: "Сақтау", ru: "Сохранить", en: "Save", zh: "保存" },
  report_where: { kk: "Орны: ағымдағы позиция", ru: "Место: текущая позиция", en: "Location: current position", zh: "位置：当前位置" },
  report_center: { kk: "Орны: карта ортасы (позиция белгісіз)", ru: "Место: центр карты (позиция неизвестна)", en: "Location: map centre (position unknown)", zh: "位置：地图中心（位置未知）" },
  queue: { kk: "Кезек", ru: "Очередь", en: "Queue", zh: "队列" },
  queue_saved: {
    kk: "телефонда сақталды — рейнджерге беріңіз",
    ru: "сохранено на телефоне — передайте рейнджеру",
    en: "saved on this phone — hand over to a ranger",
    zh: "已保存在手机上——请交给护林员",
  },
  queue_empty: { kk: "Кезек бос", ru: "Очередь пуста", en: "Queue is empty", zh: "队列为空" },
  handed: { kk: "берілді", ru: "передано", en: "handed over", zh: "已交接" },
  saved_ok: { kk: "Сақталды. Рахмет!", ru: "Сохранено. Спасибо!", en: "Saved. Thank you!", zh: "已保存，谢谢！" },
  show_qr: { kk: "QR көрсету", ru: "Показать QR", en: "Show QR", zh: "显示二维码" },
  save_file: { kk: "Файлға сақтау", ru: "Сохранить файл", en: "Save file", zh: "保存文件" },
  qr_hint: {
    kk: "Рейнджер саябақ панелінде осы QR-ды сканерлейді. Байланыс керек емес.",
    ru: "Рейнджер сканирует этот QR в панели парка. Связь не нужна.",
    en: "A ranger scans this QR in the park panel. No signal needed.",
    zh: "护林员在公园管理面板扫描此二维码，无需网络。",
  },
  mark_handed: { kk: "Берілді деп белгілеу", ru: "Отметить «передано»", en: "Mark as handed over", zh: "标记为已交接" },
  why_no_server: {
    kk: "Хабарламалар сервер арқылы емес, QR немесе файл арқылы беріледі: байланыссыз жерде де жоғалмайды.",
    ru: "Жалобы передаются не через сервер, а QR-кодом или файлом: так они не теряются там, где нет связи.",
    en: "Reports travel by QR or file, not a server: nothing is lost where there is no signal.",
    zh: "报告通过二维码或文件传递，而非服务器：没有网络也不会丢失。",
  },
  admin_link: { kk: "Саябақ панелі", ru: "Панель парка", en: "Park panel", zh: "公园管理面板" },
  back_parks: { kk: "Саябақтар", ru: "Парки", en: "Parks", zh: "公园" },
  scale_m: { kk: "м", ru: "м", en: "m", zh: "米" },
  scale_km: { kk: "км", ru: "км", en: "km", zh: "公里" },
  // ---- park panel (admin) ----
  adm_title: { kk: "Саябақ панелі", ru: "Панель парка", en: "Park panel", zh: "公园管理面板" },
  adm_sub: {
    kk: "Туристердің хабарламалары: қай жерде қоқыс жиналады, қай жерге дәретхана керек.",
    ru: "Жалобы туристов: где копится мусор, где нужен туалет, где опасно.",
    en: "Tourist reports: where trash piles up, where toilets are needed, where it is dangerous.",
    zh: "游客报告：哪里垃圾堆积、哪里需要厕所、哪里危险。",
  },
  adm_reports: { kk: "хабарлама", ru: "жалоб", en: "reports", zh: "条报告" },
  adm_hot: { kk: "ыстық нүкте", ru: "горячих точек", en: "hotspots", zh: "热点" },
  adm_resolved: { kk: "шешілді", ru: "решено", en: "resolved", zh: "已解决" },
  adm_show_demo: { kk: "Демо-хабарламаларды көрсету", ru: "Показывать демо-жалобы", en: "Show demo reports", zh: "显示演示报告" },
  adm_demo: { kk: "ДЕМО", ru: "ДЕМО", en: "DEMO", zh: "演示" },
  adm_demo_note: {
    kk: "Демо-хабарламалар — синтетикалық, панельді көрсету үшін ғана.",
    ru: "Демо-жалобы синтетические, только для показа панели.",
    en: "Demo reports are synthetic, only to show the panel.",
    zh: "演示报告为合成数据，仅用于展示面板。",
  },
  adm_import: { kk: "Хабарламаларды қабылдау", ru: "Принять жалобы", en: "Receive reports", zh: "接收报告" },
  adm_scan: { kk: "QR сканерлеу", ru: "Сканировать QR", en: "Scan QR", zh: "扫描二维码" },
  adm_paste: { kk: "Кодты қою", ru: "Вставить код", en: "Paste code", zh: "粘贴代码" },
  adm_file: { kk: "Файл ашу", ru: "Открыть файл", en: "Open file", zh: "打开文件" },
  adm_csv: { kk: "CSV экспорт", ru: "Экспорт CSV", en: "Export CSV", zh: "导出CSV" },
  adm_imported: { kk: "Қабылданды", ru: "Принято", en: "Imported", zh: "已导入" },
  adm_new: { kk: "жаңа", ru: "новых", en: "new", zh: "条新的" },
  adm_bad: { kk: "Кодты оқу мүмкін болмады", ru: "Не удалось прочитать код", en: "Could not read the code", zh: "无法读取代码" },
  adm_cam_err: { kk: "Камера қолжетімсіз — кодты қойыңыз", ru: "Камера недоступна — вставьте код", en: "Camera unavailable — paste the code", zh: "相机不可用——请粘贴代码" },
  adm_work: { kk: "Жұмыста", ru: "В работе", en: "In progress", zh: "处理中" },
  adm_done: { kk: "Шешілді", ru: "Решено", en: "Resolved", zh: "已解决" },
  adm_reset: { kk: "Қалпына", ru: "Сброс", en: "Reset", zh: "重置" },
  adm_st_new: { kk: "жаңа", ru: "новая", en: "new", zh: "新" },
  adm_near: { kk: "жанында", ru: "рядом с", en: "near", zh: "附近" },
  adm_period: { kk: "кезең", ru: "период", en: "period", zh: "时间段" },
  adm_own: { kk: "Осы құрылғыдағы", ru: "С этого устройства", en: "From this device", zh: "本设备" },
  adm_empty: { kk: "Хабарлама жоқ", ru: "Жалоб нет", en: "No reports", zh: "暂无报告" },
  adm_method: {
    kk: "Кластерлеу: түрі бойынша, 150 м радиуста, 72 сағаттан ұзақ үзіліс бөледі. Басымдық = түр салмағы × жаңалығы.",
    ru: "Кластеры: по типу, в радиусе 150 м, разрыв больше 72 ч делит кластер. Приоритет = вес типа × свежесть жалоб.",
    en: "Clusters: by type, within 150 m, a gap over 72 h splits a cluster. Priority = type weight × recency.",
    zh: "聚类：按类型、150米半径，间隔超过72小时则拆分。优先级 = 类型权重 × 新近程度。",
  },
  a_add_bin: { kk: "Қосымша контейнер қойып, шығаруды жиілету (таңертеңгі рейс).", ru: "Поставить дополнительный контейнер и чаще вывозить (утренний рейс).", en: "Add a bin and collect more often (morning run).", zh: "增设垃圾箱并提高清运频次（早班）。" },
  a_clean_patrol: { kk: "Рейнджердің келесі айналымында жинау.", ru: "Убрать при ближайшем обходе рейнджера.", en: "Clean up on the next ranger patrol.", zh: "在下次巡逻时清理。" },
  a_repair_toilet: { kk: "Дәретхананы жөндеуге/тазалауға жіберу; бұзылса, жабық деп белгілеп, жақынына көрсеткіш қою.", ru: "Отправить ремонт и уборку туалета; если сломан — закрыть и повесить указатель к ближайшему рабочему.", en: "Send repair/cleaning; if broken, close it and signpost the nearest working one.", zh: "安排维修和清洁；如损坏，关闭并设置指向最近可用厕所的标识。" },
  a_consider_toilet: { kk: "Осы жерге биодәретхана қоюды қарастыру. Ең жақын дәретхана:", ru: "Рассмотреть установку биотуалета здесь. Ближайший туалет:", en: "Consider placing a portable toilet here. Nearest toilet:", zh: "考虑在此设置移动厕所。最近的厕所：" },
  a_signpost_toilet: { kk: "Ең жақын дәретханаға көрсеткіш қою:", ru: "Поставить указатель к ближайшему туалету:", en: "Signpost the nearest toilet:", zh: "设置指向最近厕所的标识：" },
  a_inspect_today: { kk: "Учаскені бүгін тексеру; ескерту белгісін немесе қоршау қою.", ru: "Проверить участок сегодня; поставить предупреждающий знак или ограждение.", en: "Inspect today; put up a warning sign or barrier.", zh: "今天检查该路段；设置警示牌或护栏。" },
  a_review_notes: { kk: "Туристердің жазбаларын оқып, қолмен шешу.", ru: "Прочитать заметки туристов и решить вручную.", en: "Read the tourists' notes and decide manually.", zh: "阅读游客留言并人工处理。" },
  no_toilet_in_pack: { kk: "пакетте жоқ", ru: "в пакете нет", en: "none in pack", zh: "离线包中没有" },
};

let lang = "ru";
try {
  const saved = localStorage.getItem("jolserik.lang");
  if (LANGS.includes(saved)) lang = saved;
  else {
    const nav = (navigator.language || "ru").slice(0, 2);
    lang = { kk: "kk", ru: "ru", en: "en", zh: "zh" }[nav] || "ru";
  }
} catch { /* storage unavailable */ }

export const getLang = () => lang;
export function setLang(l) {
  lang = l;
  try { localStorage.setItem("jolserik.lang", l); } catch { /* ignore */ }
  document.documentElement.lang = l === "zh" ? "zh-Hans" : l;
}
export function t(key) {
  const e = S[key];
  if (!e) return key;
  return e[lang] ?? e.ru;
}
// pick from a {kk,ru,en,zh} object with fallbacks
export function pick(obj) {
  if (!obj) return "";
  if (typeof obj === "string") return obj;
  return obj[lang] || obj.ru || obj.en || obj.kk || Object.values(obj)[0] || "";
}

export function fmtDist(m) {
  const dec = lang === "en" || lang === "zh" ? "." : ",";
  if (m < 1000) return `${Math.round(m / 10) * 10} ${t("scale_m")}`;
  const km = m < 10000 ? (m / 1000).toFixed(1) : String(Math.round(m / 1000));
  return `${km.replace(".", dec)} ${t("scale_km")}`;
}
export function fmtDur(hours) {
  const total = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(total / 60), m = total % 60;
  return h ? `${h} ${t("h")} ${m} ${t("min")}` : `${m} ${t("min")}`;
}
export function applyStatic(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
}
