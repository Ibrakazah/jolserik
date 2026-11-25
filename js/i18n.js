// UI strings: kk / ru / en / zh. Kazakh and Chinese are AI translations checked by AI (see evals/content_report.md).
export const LANGS = ["kk", "ru", "en", "zh"];
export const LANG_LABEL = { kk: "Қаз", ru: "Рус", en: "Eng", zh: "中文" };

const S = {
  theme_auto: { kk: "Тақырып: авто", ru: "Тема: авто", en: "Theme: auto", zh: "主题：自动" },
  theme_light: { kk: "Тақырып: жарық", ru: "Тема: светлая", en: "Theme: light", zh: "主题：浅色" },
  theme_dark: { kk: "Тақырып: қараңғы", ru: "Тема: тёмная", en: "Theme: dark", zh: "主题：深色" },
  hero_title: {
    kk: "Байланыссыз саябақта: дәретхана, кері бұрылу уақыты, гид",
    ru: "В нацпарке без связи: туалет, время разворота, гид",
    en: "In a national park with no signal: toilets, turnaround time, guide",
    zh: "在没有网络的国家公园：厕所、折返时间、导览",
  },
  hero_p1: {
    kk: "соқпақпен ең жақын дәретханаға дейін (≈ {min} мин) — Төменгі Көлсайдан, байланыссыз",
    ru: "по тропе до ближайшего туалета (≈ {min} мин) от нижнего Кольсая — без связи",
    en: "along the trail to the nearest toilet (≈ {min} min) from lower Kolsai — offline",
    zh: "从下科尔赛湖沿步道到最近厕所（约{min}分钟）——无需网络",
  },
  hero_p2: {
    kk: "— ортаңғы көлге {date} {start}-де шықсаңыз, қараңғы түскенше оралу үшін осы уақытта кері бұрылыңыз",
    ru: "— развернитесь не позже, если вышли к среднему озеру в {start} ({date}), чтобы выйти до темноты",
    en: "— turn back by then if you left for the middle lake at {start} ({date}) to be out before dark",
    zh: "——若{date} {start}出发去中湖，最迟此时折返才能在天黑前离开",
  },
  hero_p3: {
    kk: "Көлсай соқпақтарының (тұрақтан ≤1 сағ, {km} км) ең жақын дәретханадан 15 минуттан алыс; +3 дәретхана → {after}% (OSM)",
    ru: "троп Кольсая (≤1 ч от парковки, {km} км) дальше 15 минут от туалета; +3 туалета → {after}% (данные OSM)",
    en: "of Kolsai trails (≤1 h from parking, {km} km) are over 15 min from a toilet; +3 toilets → {after}% (OSM data)",
    zh: "的科尔赛步道（距停车场1小时内，{km}公里）距厕所超过15分钟；增设3个厕所→{after}%（OSM数据）",
  },
  hero_tourist: { kk: "Мен туристпін", ru: "Я турист", en: "I'm a visitor", zh: "我是游客" },
  hero_admin: { kk: "Саябақ панелі", ru: "Панель парка", en: "Park panel", zh: "公园管理面板" },
  tagline: { kk: "Байланыссыз саябақ", ru: "Нацпарк без связи", en: "Parks, offline", zh: "离线公园向导" },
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
  offline_mid: { kk: "Офлайн · сақталған деректер", ru: "Офлайн · сохранённые данные", en: "Offline · saved data", zh: "离线 · 已保存数据" },
  offline_short: { kk: "Офлайн", ru: "Офлайн", en: "Offline", zh: "离线" },
  offline: { kk: "Байланыс жоқ — сақталған деректермен жұмыс істейміз", ru: "Нет связи — работаем по сохранённым данным", en: "No signal — working from saved data", zh: "无网络——使用已保存的数据" },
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
  // ---- D16: safety, graph routes, forecast, phrases, data trust, coverage ----
  r_missing: { kk: "Нысан жоқ / жабық", ru: "Объекта нет / закрыт", en: "Not there / closed", zh: "设施不存在/已关闭" },
  missing_btn: { kk: "Нысан жоқ / жабық", ru: "Объекта нет / закрыт", en: "Not there / closed", zh: "此处没有/已关闭" },
  missing_saved: {
    kk: "Рахмет! Хабарлама кезекке қосылды — рейнджерге QR арқылы беріңіз.",
    ru: "Спасибо! Отметка в очереди — передайте рейнджеру через QR.",
    en: "Thanks! Added to the queue — hand it to a ranger via QR.",
    zh: "谢谢！已加入队列——请通过二维码交给护林员。",
  },
  osm_date: { kk: "OSM деректері", ru: "данные OSM от", en: "OSM data of", zh: "OSM数据日期" },
  by_trail_time: { kk: "соқпақпен", ru: "по тропе", en: "by trail", zh: "沿步道" },
  no_path: { kk: "жол табылмады: түзу × 1,4", ru: "пути по тропам нет: прямая × 1,4", en: "no trail path: straight × 1.4", zh: "无步道路径：直线×1.4" },
  winter: {
    kk: "қараша–наурыз: қар мен мұз, уақыт × 1,25",
    ru: "ноябрь–март: снег и лёд, время × 1,25",
    en: "Nov–Mar: snow and ice, time × 1.25",
    zh: "11月至3月：冰雪，时间×1.25",
  },
  gorge: {
    kk: "Шатқалда ерте қараңғы түседі: көкжиекті тау жабады, күн батуынан 35 мин бұрын",
    ru: "В ущелье темнеет раньше: горизонт закрыт горами, берём закат минус 35 мин",
    en: "It gets dark earlier in the gorge: mountains block the horizon, we use sunset minus 35 min",
    zh: "峡谷中天黑得更早：群山遮挡地平线，按日落前35分钟计算",
  },
  dark_at: { kk: "Шатқалда қараңғы", ru: "Темно в ущелье", en: "Dark in the gorge", zh: "峡谷天黑" },
  turn_title: { kk: "Кері бұрылу уақыты", ru: "Точка разворота", en: "Turnaround time", zh: "折返时间" },
  turn_by: { kk: "Қараңғы түскенше шығу үшін кері бұрылыңыз, кешіктірмей:", ru: "Чтобы выйти до темноты, развернитесь не позже", en: "To be out before dark, turn back no later than", zh: "为在天黑前离开，最迟请在此时折返：" },
  turn_reach: { kk: "Мақсатқа жетесіз", ru: "До цели дойдёте в", en: "You reach the goal at", zh: "到达目标时间" },
  turn_fail: {
    kk: "Мақсатқа бұрылу уақытына дейін жетпейсіз — жақынырақ нүктені таңдаңыз",
    ru: "До цели не дойдёте к моменту разворота — выберите цель ближе",
    en: "You won't reach the goal by the turnaround time — pick a closer goal",
    zh: "折返时间前到不了目标——请选择更近的目标",
  },
  turn_now: { kk: "Қазір кері бұрылыңыз", ru: "Пора возвращаться сейчас", en: "Turn back now", zh: "现在就该返回" },
  weather: { kk: "Ауа райы (3 күн)", ru: "Погода на 3 дня", en: "Weather, 3 days", zh: "3天天气" },
  weather_src: { kk: "Open-Meteo болжамы, сақталған", ru: "прогноз Open-Meteo, сохранён", en: "Open-Meteo forecast, saved", zh: "Open-Meteo预报，保存于" },
  weather_none: {
    kk: "Болжам жоқ: пакетті байланыс бар жерде жүктеңіз.",
    ru: "Прогноза нет: скачайте пакет, пока есть связь.",
    en: "No forecast: download the pack while you have signal.",
    zh: "没有预报：请在有网络时下载离线包。",
  },
  w_low: { kk: "төменгі нүкте", ru: "нижняя точка", en: "low point", zh: "低处" },
  w_high: { kk: "жоғарғы нүкте", ru: "верхняя точка", en: "high point", zh: "高处" },
  w_snow: { kk: "қар", ru: "снег", en: "snow", zh: "降雪" },
  w_gust: { kk: "екпін", ru: "порывы", en: "gusts", zh: "阵风" },
  cm: { kk: "см", ru: "см", en: "cm", zh: "厘米" },
  ms: { kk: "м/с", ru: "м/с", en: "m/s", zh: "米/秒" },
  phrases: { kk: "Жүргізушіге көрсетіңіз (中文)", ru: "Покажите водителю (中文)", en: "Show the driver (中文)", zh: "给司机或店主看" },
  phrases_note: {
    kk: "Машиналық аударма, ИИ тексерген, тілді білетін адам тексеруі керек.",
    ru: "Машинный перевод, проверен ИИ, нужна проверка носителем.",
    en: "Machine translation checked by AI; needs a native speaker check.",
    zh: "机器翻译，经AI检查，需母语者核对。",
  },
  // park panel: coverage
  cov_title: { kk: "Қызмет жетпейтін учаскелер", ru: "Дыры покрытия", en: "Coverage holes", zh: "服务覆盖缺口" },
  cov_sub: {
    kk: "Ең жақын дәретханаға (жәшікке) дейін жаяу шектен ұзақ жүретін соқпақтардың үлесі. Соқпақ графы бойынша, OSM деректері.",
    ru: "Доля километров троп, откуда до ближайшего туалета (урны) идти дольше порога. Считается по графу троп OSM.",
    en: "Share of trail km from which the nearest toilet (bin) is farther than the threshold, along the OSM trail graph.",
    zh: "到最近厕所（垃圾桶）步行超过阈值的步道公里占比，按OSM步道网络计算。",
  },
  cov_toilets: { kk: "Дәретхана", ru: "Туалеты", en: "Toilets", zh: "厕所" },
  cov_bins: { kk: "Жәшіктер", ru: "Урны", en: "Bins", zh: "垃圾桶" },
  cov_thr: { kk: "Шек", ru: "Порог", en: "Threshold", zh: "阈值" },
  cov_zone: { kk: "Аймақ", ru: "Зона", en: "Zone", zh: "范围" },
  cov_z1: { kk: "тұрақтан ≤1 сағ", ru: "≤1 ч от парковки", en: "≤1 h from parking", zh: "距停车场≤1小时" },
  cov_z2: { kk: "тұрақтан ≤2 сағ", ru: "≤2 ч от парковки", en: "≤2 h from parking", zh: "距停车场≤2小时" },
  cov_zall: { kk: "барлық соқпақ", ru: "все тропы", en: "all trails", zh: "全部步道" },
  cov_add: { kk: "Жаңа нысан қосу", ru: "Добавить новых", en: "Add new", zh: "新增" },
  cov_was: { kk: "болды", ru: "было", en: "was", zh: "现状" },
  cov_now: { kk: "болады", ru: "станет", en: "becomes", zh: "新增后" },
  cov_holes: { kk: "соқпақтың шектен тыс бөлігі", ru: "троп дальше порога", en: "of trails beyond threshold", zh: "步道超出阈值" },
  cov_in_osm: { kk: "OSM-де графта", ru: "в OSM на графе", en: "in OSM on the graph", zh: "OSM中位于网络上" },
  cov_pick: { kk: "Ұсынылатын орын", ru: "Предлагаемое место", en: "Suggested spot", zh: "建议位置" },
  cov_gain: { kk: "жабады", ru: "закрывает", en: "covers", zh: "覆盖" },
  cov_legend_ok: { kk: "шек ішінде", ru: "в пределах порога", en: "within threshold", zh: "阈值内" },
  cov_legend_bad: { kk: "шектен тыс", ru: "дальше порога", en: "beyond threshold", zh: "超出阈值" },
  rep_layer: { kk: "Туристердің хабарламалары", ru: "Жалобы туристов", en: "Tourist reports", zh: "游客报告" },
  rep_show: { kk: "Картада көрсету", ru: "Показать на карте", en: "Show on map", zh: "在地图上显示" },
  a_verify_object: { kk: "Орнында тексеріп, OSM картасын түзету.", ru: "Проверить на месте и поправить карту OSM.", en: "Check on site and fix the OSM map.", zh: "现场核实并修正OSM地图。" },
  night_now: { kk: "Қазір қараңғы — шықпаңыз", ru: "Сейчас темно — не выходите на тропу", en: "It is dark now — stay off the trail", zh: "现在天黑——请勿上步道" },
  until_sunrise: { kk: "Күн шыққанша", ru: "До рассвета", en: "Until sunrise", zh: "距日出" },
  demo_date: { kk: "Демо-күн", ru: "Демо-дата", en: "Demo date", zh: "演示日期" },
  qr_too_big: {
    kk: "Хабарлама тым көп, QR-ға сыймайды. Файлға сақтап, рейнджерге беріңіз.",
    ru: "Жалоб слишком много для одного QR. Сохраните файл и передайте рейнджеру.",
    en: "Too many reports for one QR. Save a file and hand it to a ranger.",
    zh: "报告太多，无法放入一个二维码。请保存文件交给护林员。",
  },
  kb: { kk: "КБ", ru: "КБ", en: "KB", zh: "KB" },
  load_err: { kk: "Жүктеу қатесі", ru: "Ошибка загрузки", en: "Load error", zh: "加载错误" },
  priority: { kk: "басымдық", ru: "приоритет", en: "priority", zh: "优先级" },
  pack_missing: {
    kk: "Саябақ пакеті жоқ (байланыс жоқ). Байланыс болғанда жүктеңіз.",
    ru: "Пакета парка нет на устройстве, а связи нет. Скачайте пакет, когда появится связь.",
    en: "No park pack on this device and no signal. Download it when online.",
    zh: "本设备没有公园离线包且无网络。请在有网络时下载。",
  },
  dl_pack: { kk: "Пакетті жүктеу", ru: "Скачать пакет", en: "Download pack", zh: "下载离线包" },
  adm_show_own: { kk: "Осы құрылғыдағы (берілмеген)", ru: "С этого устройства (ещё не переданные)", en: "From this device (not handed over)", zh: "本设备（未交接）" },
  cov_none: {
    kk: "OSM-де бұл түрдегі нысан жоқ: 100% — деректің жоқтығы, нақты жағдай емес.",
    ru: "В OSM таких объектов нет: 100% — это отсутствие данных, а не обязательно реальность.",
    en: "No such objects in OSM: 100% reflects missing data, not necessarily reality.",
    zh: "OSM中没有此类设施：100%反映数据缺失，不一定是实际情况。",
  },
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
  document.dispatchEvent(new Event("langchange"));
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

// place names: prefer the UI language, never show Cyrillic in the Chinese UI if a Latin/Chinese name exists
const NAME_ORDER = { kk: ["kk", "ru", "en"], ru: ["ru", "kk", "en"], en: ["en", "ru", "kk"], zh: ["zh", "en", "ru", "kk"] };
export function pickName(names) {
  if (!names) return "";
  for (const l of NAME_ORDER[lang] || NAME_ORDER.ru) if (names[l]) return names[l];
  return "";
}

export function fmtDist(m) {
  const dec = lang === "en" || lang === "zh" ? "." : ",";
  if (Math.round(m / 10) * 10 < 1000) return `${Math.round(m / 10) * 10} ${t("scale_m")}`;
  const km1 = Math.round(m / 100) / 10;
  const km = km1 < 10 ? km1.toFixed(1) : String(Math.round(m / 1000));
  return `${km.replace(".", dec)} ${t("scale_km")}`;
}
export function fmtDur(hours) {
  const total = Math.max(0, Math.round(hours * 60));
  const h = Math.floor(total / 60), m = total % 60;
  return h ? `${h} ${t("h")} ${m} ${t("min")}` : `${m} ${t("min")}`;
}
// compact network badge: icon + short text, the full sentence goes to the tooltip
export function renderNetBadge(el) {
  const on = navigator.onLine;
  el.classList.toggle("off", !on);
  el.title = on ? t("online") : t("offline");
  el.innerHTML = on ? `<span class="net-txt">${t("online")}</span>`
    : `<svg class="net-ico" viewBox="0 0 24 24" aria-hidden="true"><path d="M2 20h3v-3H2zM7 20h3v-7H7zM12 20h3V9h-3z" fill="currentColor" opacity=".45"/><path d="M3 3l18 18" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span class="net-txt net-long">${t("offline_mid")}</span><span class="net-txt net-short">${t("offline_short")}</span>`;
  el.setAttribute("aria-label", el.title);
}

export function applyStatic(root = document) {
  root.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  root.querySelectorAll("[data-i18n-ph]").forEach((el) => { el.placeholder = t(el.dataset.i18nPh); });
  root.querySelectorAll("[data-i18n-aria]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nAria)); });
}
