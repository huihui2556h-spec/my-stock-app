// Comprehensive Taiwan Market Industry & Stock Classification Database
export const NAME_MAP: Record<string, string> = {
  // 1. 半導體族群
  "Semi-Foundry": "半導體-晶圓代工與先進製程",
  "Semi-IC-Design": "半導體-IC設計與矽智財 (ASIC/IP)",
  "Semi-OSAT-Equip": "半導體-設備耗材與先進封測 (CoWoS)",
  "Memory-Flash": "記憶體與控制IC (DRAM/NAND)",

  // 2. AI 伺服器與硬體設備
  "AI-ODM-PC": "AI 伺服器與品牌代工 (ODM/EMS)",
  "AI-Cooling": "AI 伺服器-散熱水冷與散熱模組",
  "AI-Chassis-Rails": "AI 伺服器-機殼滑軌與連接元件",

  // 3. 電子零組件與光通
  "PCB-Substrate": "PCB 載板與銅箔基板 (ABF/BT/CCL)",
  "CPO-Silicon-Photonics": "光通訊與矽光子 (CPO/光收發)",
  "Passive-Crystals": "被動元件與石英元件 (MLCC/電阻)",
  "Display-Optics": "面板光電與光學鏡頭 (鏡頭/驅動IC)",
  "Network-Satellite": "網通設備與低軌衛星 (5G/地面站)",

  // 4. 重電與能源政策
  "Power-Grid-Energy": "重電電力與綠能儲能 (電網/風光電)",

  // 5. 航運與交通物流
  "Shipping-Logistics": "航運海運與空運物流 (貨櫃/散裝/航空)",

  // 6. 汽車零組件與機器人
  "Auto-EV-Parts": "汽車零組件與電動車 (車用電子/功率元件)",
  "Robotics-Automation": "機器人與智慧自動化 (工具機/減速機)",

  // 7. 金融保險
  "Financial-Banking": "金融金控與證券保險 (銀行/壽險/券商)",

  // 8. 生技醫療
  "Biotech-Pharma": "生技醫療與製藥醫材 (新藥/CDMO/醫材)",

  // 9. 傳統產業
  "Steel-Metals": "鋼鐵金屬與基礎建設 (大成鋼/中鋼/特殊鋼)",
  "Petrochem-Chemicals": "塑膠石化與特用化學 (台塑四寶/特化)",
  "Construction-Cement": "營建營造與水泥建材 (建商/預拌混凝土)",
  "Consumer-Tourism": "內需餐飲觀光與零售 (超商/飯店/自行車)",
  "Software-Gaming": "資訊服務與遊戲軟體 (資安/遊戲/雲端)"
};

export const SECTOR_CATEGORIES = [
  { id: 'all', name: '🌐 全市場所有族群' },
  { id: 'semi', name: '⚡ 半導體核心' },
  { id: 'ai', name: '🤖 AI 伺服器與散熱' },
  { id: 'components', name: '🔌 零組件與光通網通' },
  { id: 'energy_shipping', name: '⚡ 重電綠能與航運' },
  { id: 'auto_robotics', name: '🦾 車用與機器人' },
  { id: 'finance_bio', name: '💼 金融與生技醫藥' },
  { id: 'traditional', name: '🏗️ 傳產鋼鐵塑化營建' }
];

export const SECTOR_TO_CATEGORY: Record<string, string> = {
  "Semi-Foundry": "semi",
  "Semi-IC-Design": "semi",
  "Semi-OSAT-Equip": "semi",
  "Memory-Flash": "semi",

  "AI-ODM-PC": "ai",
  "AI-Cooling": "ai",
  "AI-Chassis-Rails": "ai",

  "PCB-Substrate": "components",
  "CPO-Silicon-Photonics": "components",
  "Passive-Crystals": "components",
  "Display-Optics": "components",
  "Network-Satellite": "components",

  "Power-Grid-Energy": "energy_shipping",
  "Shipping-Logistics": "energy_shipping",

  "Auto-EV-Parts": "auto_robotics",
  "Robotics-Automation": "auto_robotics",

  "Financial-Banking": "finance_bio",
  "Biotech-Pharma": "finance_bio",

  "Steel-Metals": "traditional",
  "Petrochem-Chemicals": "traditional",
  "Construction-Cement": "traditional",
  "Consumer-Tourism": "traditional",
  "Software-Gaming": "components"
};

export const INDUSTRY_CHAINS_EN: Record<string, string[]> = {
  // 1. 半導體-晶圓代工與先進製程
  "Semi-Foundry": [
    "2330.TW", "2303.TW", "5347.TWO", "6770.TW", "6488.TWO", "5483.TWO", "3532.TW", "3707.TWO", "3016.TW"
  ],
  // 2. 半導體-IC設計與矽智財
  "Semi-IC-Design": [
    "2454.TW", "3661.TW", "3443.TW", "6643.TWO", "3035.TW", "3529.TWO", "6526.TW", "2379.TW",
    "3034.TW", "4966.TW", "4968.TW", "3227.TWO", "6415.TW", "2436.TW", "6237.TWO", "8016.TW",
    "3014.TW", "6138.TW", "3545.TW", "2458.TW", "8081.TWO"
  ],
  // 3. 半導體-設備耗材與先進封測 (CoWoS)
  "Semi-OSAT-Equip": [
    "3711.TW", "2449.TW", "6147.TWO", "6239.TW", "3131.TWO", "3583.TW", "1560.TW", "6187.TWO",
    "2467.TW", "3680.TW", "8028.TW", "3413.TW", "3587.TWO", "3289.TWO", "5443.TWO", "6640.TWO",
    "6768.TW", "6667.TW"
  ],
  // 4. 記憶體與控制IC
  "Memory-Flash": [
    "2408.TW", "2337.TW", "2344.TW", "3006.TW", "8299.TW", "3260.TWO", "2451.TW", "3264.TWO",
    "3546.TW", "6233.TWO", "6104.TW", "6515.TW"
  ],
  // 5. AI 伺服器與品牌代工
  "AI-ODM-PC": [
    "2317.TW", "2382.TW", "3231.TW", "6669.TW", "2356.TW", "2376.TW", "2357.TW", "2377.TW",
    "2395.TW", "3706.TW", "4938.TW", "2324.TW", "2353.TW", "3005.TW"
  ],
  // 6. AI 伺服器-散熱水冷
  "AI-Cooling": [
    "3017.TW", "3324.TW", "2421.TW", "6230.TW", "3653.TW", "8996.TW", "6125.TWO", "3483.TW",
    "3376.TW", "6803.TW", "1582.TW"
  ],
  // 7. AI 伺服器-機殼滑軌與連接
  "AI-Chassis-Rails": [
    "2059.TW", "8210.TW", "3693.TW", "3013.TW", "3533.TW", "3665.TW", "3023.TW", "2328.TW",
    "6197.TW", "5457.TW", "3217.TWO", "8155.TWO"
  ],
  // 8. PCB 載板與銅箔基板
  "PCB-Substrate": [
    "8046.TW", "3037.TW", "3189.TW", "2383.TW", "6274.TW", "6213.TW", "8358.TWO", "2368.TW",
    "2313.TW", "2367.TW", "4958.TW", "3044.TW", "6153.TW", "4927.TW", "5469.TW", "6269.TW", "8039.TW"
  ],
  // 9. 光通訊與矽光子 (CPO)
  "CPO-Silicon-Photonics": [
    "3363.TWO", "4979.TWO", "3081.TWO", "6451.TW", "3450.TW", "4977.TW", "3163.TWO", "6442.TW",
    "4908.TWO", "3234.TWO", "6426.TWO", "8086.TWO"
  ],
  // 10. 被動元件與石英元件
  "Passive-Crystals": [
    "2327.TW", "2492.TW", "6173.TWO", "6127.TWO", "2478.TW", "3026.TW", "2428.TW", "3042.TW",
    "3221.TWO", "6449.TW", "2472.TW"
  ],
  // 11. 面板光電與光學鏡頭
  "Display-Optics": [
    "2409.TW", "3481.TW", "6116.TW", "3008.TW", "3406.TW", "3362.TW", "3504.TW", "3441.TWO",
    "6706.TW", "6742.TW", "3454.TW"
  ],
  // 12. 網通設備與低軌衛星
  "Network-Satellite": [
    "2345.TW", "5388.TW", "6285.TW", "3704.TW", "3596.TW", "3491.TWO", "2314.TW", "3380.TW",
    "2419.TW", "3062.TW", "6214.TW"
  ],
  // 13. 重電電力與綠能儲能
  "Power-Grid-Energy": [
    "1513.TW", "1503.TW", "1519.TW", "1514.TW", "1504.TW", "1609.TW", "1605.TW", "1618.TW",
    "6806.TW", "9958.TW", "3708.TW", "6443.TW", "6477.TW"
  ],
  // 14. 航運海運與空運物流
  "Shipping-Logistics": [
    "2603.TW", "2609.TW", "2615.TW", "2606.TW", "2637.TW", "2605.TW", "2618.TW", "2610.TW",
    "2634.TW", "2636.TW", "5608.TWO", "2617.TW"
  ],
  // 15. 汽車零組件與電動車
  "Auto-EV-Parts": [
    "2207.TW", "2201.TW", "2204.TW", "1319.TW", "1522.TW", "6605.TW", "1536.TW", "2481.TW",
    "5425.TWO", "3675.TW", "2351.TW", "8255.TW", "1568.TW", "4526.TW"
  ],
  // 16. 機器人與智慧自動化
  "Robotics-Automation": [
    "2359.TW", "2049.TW", "4583.TW", "1590.TW", "8374.TWO", "2464.TW", "4576.TW", "2365.TW",
    "6188.TWO", "1516.TW"
  ],
  // 17. 金融金控與證券保險
  "Financial-Banking": [
    "2881.TW", "2882.TW", "2891.TW", "2886.TW", "2884.TW", "2892.TW", "2880.TW", "2885.TW",
    "2883.TW", "2887.TW", "2890.TW", "2834.TW", "5880.TW", "2801.TW", "6005.TW"
  ],
  // 18. 生技醫療與製藥醫材
  "Biotech-Pharma": [
    "6472.TW", "6446.TWO", "1795.TW", "4743.TWO", "4147.TWO", "4162.TWO", "1760.TW", "4736.TW",
    "6589.TWO", "6782.TW", "4105.TWO", "1789.TW", "1734.TW", "4174.TWO"
  ],
  // 19. 鋼鐵金屬與基礎建設
  "Steel-Metals": [
    "2002.TW", "2014.TW", "2027.TW", "2031.TW", "2006.TW", "2028.TW", "2015.TW", "2009.TW",
    "5009.TWO", "2020.TW", "2034.TW"
  ],
  // 20. 塑膠石化與特用化學
  "Petrochem-Chemicals": [
    "1301.TW", "1303.TW", "1326.TW", "6505.TW", "1304.TW", "1308.TW", "1314.TW", "1710.TW",
    "1711.TW", "4770.TW", "1723.TW", "4722.TW", "1717.TW"
  ],
  // 21. 營建營造與水泥建材
  "Construction-Cement": [
    "2501.TW", "2520.TW", "2542.TW", "2548.TW", "5534.TW", "2511.TW", "1802.TW", "1101.TW",
    "1102.TW", "2534.TW", "5522.TW", "2504.TW", "2545.TW"
  ],
  // 22. 內需餐飲觀光與零售
  "Consumer-Tourism": [
    "2912.TW", "5903.TWO", "1216.TW", "2727.TW", "2753.TW", "2707.TW", "2731.TW", "5706.TW",
    "9921.TW", "9914.TW", "9910.TW", "9904.TW", "8454.TW"
  ],
  // 23. 資訊服務與遊戲軟體
  "Software-Gaming": [
    "3293.TWO", "5478.TWO", "6111.TWO", "6180.TWO", "2471.TW", "6214.TW", "2453.TW", "3029.TW",
    "6183.TW", "5287.TWO"
  ]
};

// Huge Dictionary of Taiwan Stock Names, Symbols and Sectors
export const COMMON_STOCKS: Record<string, { name: string; symbol: string; sector: string }> = {
  // 半導體核心
  "2330": { name: "台積電", symbol: "2330.TW", sector: "晶圓代工" },
  "2303": { name: "聯電", symbol: "2303.TW", sector: "晶圓代工" },
  "5347": { name: "世界", symbol: "5347.TWO", sector: "晶圓代工" },
  "6770": { name: "力積電", symbol: "6770.TW", sector: "晶圓代工" },
  "6488": { name: "環球晶", symbol: "6488.TWO", sector: "半導體矽晶圓" },
  "5483": { name: "中美晶", symbol: "5483.TWO", sector: "半導體矽晶圓" },
  "3532": { name: "台勝科", symbol: "3532.TW", sector: "半導體矽晶圓" },
  "3707": { name: "漢磊", symbol: "3707.TWO", sector: "第三代半導體" },
  "3016": { name: "嘉晶", symbol: "3016.TW", sector: "第三代半導體" },

  // IC 設計
  "2454": { name: "聯發科", symbol: "2454.TW", sector: "IC 設計" },
  "3661": { name: "世芯-KY", symbol: "3661.TW", sector: "ASIC 矽智財" },
  "3443": { name: "創意", symbol: "3443.TW", sector: "ASIC 矽智財" },
  "6643": { name: "M31", symbol: "6643.TWO", sector: "ASIC 矽智財" },
  "3035": { name: "智原", symbol: "3035.TW", sector: "ASIC 矽智財" },
  "3529": { name: "力旺", symbol: "3529.TWO", sector: "嵌入式記憶體 IP" },
  "6526": { name: "達發", symbol: "6526.TW", sector: "通訊 IC" },
  "2379": { name: "瑞昱", symbol: "2379.TW", sector: "網通音效 IC" },
  "3034": { name: "聯詠", symbol: "3034.TW", sector: "面板驅動 IC" },
  "4966": { name: "譜瑞-KY", symbol: "4966.TW", sector: "高速傳輸介面" },
  "4968": { name: "立積", symbol: "4968.TW", sector: "射頻前端 IC" },
  "3227": { name: "原相", symbol: "3227.TWO", sector: "CMOS 感測 IC" },
  "6415": { name: "矽力-KY", symbol: "6415.TW", sector: "電源管理 IC" },
  "2436": { name: "偉詮電", symbol: "2436.TW", sector: "電源管理 IC" },
  "6237": { name: "驊訊", symbol: "6237.TWO", sector: "音效控制 IC" },
  "8016": { name: "矽創", symbol: "8016.TW", sector: "驅動與感測 IC" },
  "3014": { name: "聯陽", symbol: "3014.TW", sector: "PC 控制 IC" },
  "6138": { name: "茂達", symbol: "6138.TW", sector: "風扇電源 IC" },
  "3545": { name: "敦泰", symbol: "3545.TW", sector: "觸控顯示 IC" },
  "2458": { name: "義隆", symbol: "2458.TW", sector: "觸控晶片" },
  "8081": { name: "致新", symbol: "8081.TWO", sector: "電源管理 IC" },

  // 封測與先進封裝設備
  "3711": { name: "日月光投控", symbol: "3711.TW", sector: "半導體封測" },
  "2449": { name: "京元電子", symbol: "2449.TW", sector: "晶圓測試" },
  "6147": { name: "頎邦", symbol: "6147.TWO", sector: "驅動 IC 封測" },
  "6239": { name: "力成", symbol: "6239.TW", sector: "記憶體封測" },
  "3131": { name: "弘塑", symbol: "3131.TWO", sector: "CoWoS 濕製程設備" },
  "3583": { name: "辛耘", symbol: "3583.TW", sector: "先進封裝設備" },
  "1560": { name: "中砂", symbol: "1560.TW", sector: "鑽石碟/再生晶圓" },
  "6187": { name: "萬潤", symbol: "6187.TWO", sector: "CoWoS 點膠檢測" },
  "2467": { name: "志聖", symbol: "2467.TW", sector: "載板熱製程設備" },
  "3680": { name: "家登", symbol: "3680.TW", sector: "極紫外光光罩盒" },
  "8028": { name: "昇陽半導體", symbol: "8028.TW", sector: "晶圓薄化/再生" },
  "3413": { name: "京鼎", symbol: "3413.TW", sector: "半導體蝕刻設備" },
  "3587": { name: "閎康", symbol: "3587.TWO", sector: "半導體檢測分析" },
  "3289": { name: "宜特", symbol: "3289.TWO", sector: "驗證分析服務" },
  "5443": { name: "均豪", symbol: "5443.TWO", sector: "半導體設備" },
  "6640": { name: "均華", symbol: "6640.TWO", sector: "先進封裝揀晶設備" },
  "6768": { name: "鈦昇", symbol: "6768.TW", sector: "雷射封裝設備" },
  "6667": { name: "日揚", symbol: "6667.TW", sector: "真空腔體模組" },
  "6139": { name: "亞翔", symbol: "6139.TW", sector: "無塵室廠務工程" },
  "6182": { name: "合晶", symbol: "6182.TWO", sector: "半導體矽晶圓" },

  // 記憶體
  "2408": { name: "南亞科", symbol: "2408.TW", sector: "DRAM 製造" },
  "2337": { name: "旺宏", symbol: "2337.TW", sector: "NOR/ROM Flash" },
  "2344": { name: "華邦電", symbol: "2344.TW", sector: "DRAM/Flash" },
  "3006": { name: "晶豪科", symbol: "3006.TW", sector: "利基型 DRAM" },
  "8299": { name: "群聯", symbol: "8299.TW", sector: "NAND 控制 IC" },
  "3260": { name: "威剛", symbol: "3260.TWO", sector: "記憶體模組" },
  "2451": { name: "創見", symbol: "2451.TW", sector: "記憶體模組" },
  "3264": { name: "欣銓", symbol: "3264.TWO", sector: "記憶體晶圓測試" },
  "3546": { name: "宇瞻", symbol: "3546.TW", sector: "工業記憶體" },
  "6233": { name: "旺玖", symbol: "6233.TWO", sector: "控制晶片" },
  "6104": { name: "創惟", symbol: "6104.TW", sector: "USB 控制 IC" },
  "6515": { name: "穎崴", symbol: "6515.TW", sector: "半導體測試治具" },

  // AI 伺服器 ODM / 品牌代工
  "2317": { name: "鴻海", symbol: "2317.TW", sector: "AI 伺服器 / EMS" },
  "2382": { name: "廣達", symbol: "2382.TW", sector: "AI 伺服器 ODM" },
  "3231": { name: "緯創", symbol: "3231.TW", sector: "AI 伺服器基板代工" },
  "6669": { name: "緯穎", symbol: "6669.TW", sector: "雲端白牌伺服器" },
  "2356": { name: "英業達", symbol: "2356.TW", sector: "AI 伺服器代工" },
  "2376": { name: "技嘉", symbol: "2376.TW", sector: "AI 伺服器與主機板" },
  "2357": { name: "華碩", symbol: "2357.TW", sector: "AI 伺服器與 PC" },
  "2377": { name: "微星", symbol: "2377.TW", sector: "電競與伺服器" },
  "2395": { name: "研華", symbol: "2395.TW", sector: "工業電腦 Edge AI" },
  "3706": { name: "神達", symbol: "3706.TW", sector: "伺服器系統整合" },
  "4938": { name: "和碩", symbol: "4938.TW", sector: "電子代工製造" },
  "2324": { name: "仁寶", symbol: "2324.TW", sector: "筆電與伺服器代工" },
  "2353": { name: "宏碁", symbol: "2353.TW", sector: "品牌 PC 與伺服器" },
  "3005": { name: "神基", symbol: "3005.TW", sector: "強固型電腦" },

  // 散熱水冷
  "3017": { name: "奇鋐", symbol: "3017.TW", sector: "水冷散熱模組/機箱" },
  "3324": { name: "雙鴻", symbol: "3324.TW", sector: "水冷板與散熱模組" },
  "2421": { name: "建準", symbol: "2421.TW", sector: "伺服器散熱風扇" },
  "6230": { name: "力致", symbol: "6230.TW", sector: "薄型熱管與散熱" },
  "3653": { name: "健策", symbol: "3653.TW", sector: "均熱片與導線架" },
  "8996": { name: "高力", symbol: "8996.TW", sector: "水冷熱交換歧管" },
  "6125": { name: "廣運", symbol: "6125.TWO", sector: "水冷散熱與自動化" },
  "3483": { name: "力致", symbol: "3483.TW", sector: "散熱模組" },
  "3376": { name: "新日興", symbol: "3376.TW", sector: "軸承鉸鏈/折疊零組件" },
  "6803": { name: "泰碩", symbol: "6803.TW", sector: "散熱導管模組" },
  "1582": { name: "信錦", symbol: "1582.TW", sector: "樞紐與機構件" },

  // 機殼滑軌與連接元件
  "2059": { name: "川湖", symbol: "2059.TW", sector: "AI 伺服器高階導軌" },
  "8210": { name: "勤誠", symbol: "8210.TW", sector: "伺服器高密度機殼" },
  "3693": { name: "營邦", symbol: "3693.TW", sector: "雲端儲存伺服機箱" },
  "3013": { name: "晟銘電", symbol: "3013.TW", sector: "AI 水冷機櫃機箱" },
  "3533": { name: "嘉澤", symbol: "3533.TW", sector: "CPU Socket 連接器" },
  "3665": { name: "貿聯-KY", symbol: "3665.TW", sector: "高頻高速線束連接" },
  "3023": { name: "信邦", symbol: "3023.TW", sector: "綠能與高階線束" },
  "2328": { name: "廣宇", symbol: "2328.TW", sector: "連接線器與 PCB" },
  "6197": { name: "佳必琪", symbol: "6197.TW", sector: "高速傳輸連接器" },
  "5457": { name: "迅得", symbol: "5457.TW", sector: "半導體自動化設備" },
  "3217": { name: "優群", symbol: "3217.TWO", sector: "DDR5/PCIe 連接器" },
  "8155": { name: "博智", symbol: "8155.TWO", sector: "高階伺服器多層板" },

  // PCB / 載板
  "8046": { name: "南電", symbol: "8046.TW", sector: "ABF/BT IC 載板" },
  "3037": { name: "欣興", symbol: "3037.TW", sector: "ABF 載板領導廠" },
  "3189": { name: "景碩", symbol: "3189.TW", sector: "BT/ABF 載板" },
  "2383": { name: "台光電", symbol: "2383.TW", sector: "無鹵銅箔基板 (CCL)" },
  "6274": { name: "台燿", symbol: "6274.TW", sector: "高頻高速 CCL" },
  "6213": { name: "聯茂", symbol: "6213.TW", sector: "銅箔基板 (CCL)" },
  "8358": { name: "金居", symbol: "8358.TWO", sector: "RG 伺服器電解銅箔" },
  "2368": { name: "金像電", symbol: "2368.TW", sector: "AI 伺服器多層板" },
  "2313": { name: "華通", symbol: "2313.TW", sector: "高階 HDI / 衛星板" },
  "2367": { name: "燿華", symbol: "2367.TW", sector: "低軌衛星/車用 HDI" },
  "4958": { name: "臻鼎-KY", symbol: "4958.TW", sector: "軟硬複合板與載板" },
  "3044": { name: "健鼎", symbol: "3044.TW", sector: "伺服器與記憶體板" },
  "6153": { name: "嘉聯益", symbol: "6153.TW", sector: "軟性電路板 (FPC)" },
  "4927": { name: "泰鼎-KY", symbol: "4927.TW", sector: "雙面及多層 PCB" },
  "5469": { name: "瀚宇博", symbol: "5469.TW", sector: "多層印刷電路板" },
  "6269": { name: "台郡", symbol: "6269.TW", sector: "軟板設計製造" },
  "8039": { name: "台虹", symbol: "8039.TW", sector: "軟性銅箔基板 (FCCL)" },

  // 光通訊 / 矽光子 (CPO)
  "3363": { name: "上詮", symbol: "3363.TWO", sector: "矽光子光纖陣列" },
  "4979": { name: "華星光", symbol: "4979.TWO", sector: "光收發光通訊晶粒" },
  "3081": { name: "聯亞", symbol: "3081.TWO", sector: "光通訊磊晶片" },
  "6451": { name: "訊芯-KY", symbol: "6451.TW", sector: "CPO 模組先進封裝" },
  "3450": { name: "聯鈞", symbol: "3450.TW", sector: "光通訊雷射封裝" },
  "4977": { name: "眾達-KY", symbol: "4977.TW", sector: "高速光收發模組" },
  "3163": { name: "波若威", symbol: "3163.TWO", sector: "光纖分波主被動元件" },
  "6442": { name: "光聖", symbol: "6442.TW", sector: "光纖連接模組" },
  "4908": { name: "前鼎", symbol: "4908.TWO", sector: "光纖收發模組" },
  "3234": { name: "光環", symbol: "3234.TWO", sector: "光電半導體主動元件" },
  "6426": { name: "統新", symbol: "6426.TWO", sector: "光學鍍膜濾鏡" },
  "8086": { name: "宏捷科", symbol: "8086.TWO", sector: "砷化鎵化合物晶圓" },

  // 被動元件
  "2327": { name: "國巨", symbol: "2327.TW", sector: "被動元件龍頭 (MLCC)" },
  "2492": { name: "華新科", symbol: "2492.TW", sector: "MLCC / 晶片電阻" },
  "6173": { name: "信昌電", symbol: "6173.TWO", sector: "高壓大功率電容" },
  "6127": { name: "九豪", symbol: "6127.TWO", sector: "氧化鋁陶瓷基板" },
  "2478": { name: "大毅", symbol: "2478.TW", sector: "晶片電阻/保護元件" },
  "3026": { name: "禾伸堂", symbol: "3026.TW", sector: "積層陶瓷電容" },
  "2428": { name: "興勤", symbol: "2428.TW", sector: "熱敏電阻/過壓保護" },
  "3042": { name: "晶技", symbol: "3042.TW", sector: "石英震盪器元件" },
  "3221": { name: "台嘉碩", symbol: "3221.TWO", sector: "表面聲波濾波器" },
  "6449": { name: "鈺邦", symbol: "6449.TW", sector: "固態電解電容" },
  "2472": { name: "立隆電", symbol: "2472.TW", sector: "鋁質電解電容" },

  // 面板光電 / 光學鏡頭
  "2409": { name: "友達", symbol: "2409.TW", sector: "TFT-LCD 顯示面板" },
  "3481": { name: "群創", symbol: "3481.TW", sector: "顯示面板與車載" },
  "6116": { name: "彩晶", symbol: "6116.TW", sector: "中小尺寸顯示面板" },
  "3008": { name: "大立光", symbol: "3008.TW", sector: "光學塑膠鏡頭龍頭" },
  "3406": { name: "玉晶光", symbol: "3406.TW", sector: "潛望鏡與 VR 鏡頭" },
  "3362": { name: "先進光", symbol: "3362.TW", sector: "筆電與車載鏡頭" },
  "3504": { name: "揚明光", symbol: "3504.TW", sector: "車用光學微投模組" },
  "3441": { name: "聯一光", symbol: "3441.TWO", sector: "光學玻璃毛胚研磨" },
  "6706": { name: "惠特", symbol: "6706.TW", sector: "LED / 矽光點測分選" },
  "6742": { name: "澤米", symbol: "6742.TW", sector: "半導體光學鍍膜" },
  "3454": { name: "晶睿", symbol: "3454.TW", sector: "AI 網路安控攝影機" },
  "6456": { name: "GIS-KY", symbol: "6456.TW", sector: "觸控顯示模組" },

  // 網通設備與低軌衛星
  "2345": { name: "智邦", symbol: "2345.TW", sector: "400G/800G 白牌交換器" },
  "5388": { name: "中磊", symbol: "5388.TW", sector: "家用寬頻與 5G FWA" },
  "6285": { name: "啟碁", symbol: "6285.TW", sector: "車聯網與網通天線" },
  "3704": { name: "合勤控", symbol: "3704.TW", sector: "資安與電信網路設備" },
  "3596": { name: "智易", symbol: "3596.TW", sector: "寬頻路由器與智慧家庭" },
  "3491": { name: "昇達科", symbol: "3491.TWO", sector: "低軌衛星微波元件" },
  "2314": { name: "台揚", symbol: "2314.TW", sector: "衛星通訊收發機" },
  "3380": { name: "明泰", symbol: "3380.TW", sector: "交換器與光纖模組" },
  "2419": { name: "仲琦", symbol: "2419.TW", sector: "纜線數據機" },
  "3062": { name: "建漢", symbol: "3062.TW", sector: "寬頻無線網通" },
  "6214": { name: "精誠", symbol: "6214.TW", sector: "資訊服務與系統整合" },

  // 重電電力與綠能儲能
  "1513": { name: "中興電", symbol: "1513.TW", sector: "GIS 氣體絕緣開關" },
  "1503": { name: "士電", symbol: "1503.TW", sector: "電力變壓器與電裝" },
  "1519": { name: "華城", symbol: "1519.TW", sector: "超特高壓電力變壓器" },
  "1514": { name: "亞力", symbol: "1514.TW", sector: "配電盤與軌道變電" },
  "1504": { name: "東元", symbol: "1504.TW", sector: "重電馬達與儲能" },
  "1609": { name: "大亞", symbol: "1609.TW", sector: "特高壓電線電纜" },
  "1605": { name: "華新", symbol: "1605.TW", sector: "線纜與不銹鋼" },
  "1618": { name: "合機", symbol: "1618.TW", sector: "超高壓電纜" },
  "6806": { name: "森崴能源", symbol: "6806.TW", sector: "離岸風電與儲能電廠" },
  "9958": { name: "世紀鋼", symbol: "9958.TW", sector: "水下風電基礎鋼構" },
  "3708": { name: "上緯投控", symbol: "3708.TW", sector: "環保風電葉片樹脂" },
  "6443": { name: "元晶", symbol: "6443.TW", sector: "太陽能高效電池模組" },
  "6477": { name: "安集", symbol: "6477.TW", sector: "太陽能電廠營運" },

  // 航運物流
  "2603": { name: "長榮", symbol: "2603.TW", sector: "貨櫃航運龍頭" },
  "2609": { name: "陽明", symbol: "2609.TW", sector: "貨櫃航運" },
  "2615": { name: "萬海", symbol: "2615.TW", sector: "近洋與遠洋貨櫃航運" },
  "2606": { name: "裕民", symbol: "2606.TW", sector: "散裝航運好望角型" },
  "2637": { name: "慧洋-KY", symbol: "2637.TW", sector: "散裝節能船隊" },
  "2605": { name: "新興", symbol: "2605.TW", sector: "大型油輪與散裝船" },
  "2618": { name: "長榮航", symbol: "2618.TW", sector: "航空客貨運領導廠" },
  "2610": { name: "華航", symbol: "2610.TW", sector: "航空貨運與客運" },
  "2634": { name: "漢翔", symbol: "2634.TW", sector: "軍用商用航空發動機" },
  "2636": { name: "台驊投控", symbol: "2636.TW", sector: "海空運承攬物流" },
  "5608": { name: "四維航", symbol: "5608.TWO", sector: "中小型散裝航運" },
  "2617": { name: "台航", symbol: "2617.TW", sector: "散裝貨運與拖船" },

  // 汽車零組件 / 電動車
  "2207": { name: "和泰車", symbol: "2207.TW", sector: "台灣汽車銷售龍頭" },
  "2201": { name: "裕隆", symbol: "2201.TW", sector: "國產汽車代工製造" },
  "2204": { name: "中華", symbol: "2204.TW", sector: "商用車與休旅乘用車" },
  "1319": { name: "東陽", symbol: "1319.TW", sector: "AM 汽車保險桿塑膠件" },
  "1522": { name: "堤維西", symbol: "1522.TW", sector: "AM/OEM 車用車燈" },
  "6605": { name: "帝寶", symbol: "6605.TW", sector: "車燈模組外銷" },
  "1536": { name: "和大", symbol: "1536.TW", sector: "電動車減速齒輪箱" },
  "2481": { name: "強茂", symbol: "2481.TW", sector: "車用整流二極體" },
  "5425": { name: "台半", symbol: "5425.TWO", sector: "車用功率半導體" },
  "3675": { name: "德微", symbol: "3675.TW", sector: "晶圓製造與車用封裝" },
  "2351": { name: "順德", symbol: "2351.TW", sector: "車用高功率導線架" },
  "8255": { name: "朋程", symbol: "8255.TW", sector: "車用發電機二極體" },
  "1568": { name: "倉佑", symbol: "1568.TW", sector: "自動變速箱零組件" },
  "4526": { name: "東台", symbol: "4526.TW", sector: "PCB 鑽孔與綜合加工機" },

  // 機器人與自動化
  "2359": { name: "所羅門", symbol: "2359.TW", sector: "AI 視覺與協作機器人" },
  "2049": { name: "上銀", symbol: "2049.TW", sector: "滾珠螺桿與線性滑軌" },
  "4583": { name: "台灣精銳", symbol: "4583.TW", sector: "高精度行星減速機" },
  "1590": { name: "亞德客-KY", symbol: "1590.TW", sector: "氣動元件與傳動導軌" },
  "8374": { name: "羅昇", symbol: "8374.TWO", sector: "自動化傳動代理系統" },
  "2464": { name: "盟立", symbol: "2464.TW", sector: "自動化搬運與無人搬運" },
  "4576": { name: "大銀微系統", symbol: "4576.TW", sector: "微米奈米級定位平台" },
  "2365": { name: "昆盈", symbol: "2365.TW", sector: "電腦周邊與智慧影像" },
  "6188": { name: "廣明", symbol: "6188.TWO", sector: "達明協作型機器人" },
  "1516": { name: "川飛", symbol: "1516.TW", sector: "精密齒輪減速機" },

  // 金融證券
  "2881": { name: "富邦金", symbol: "2881.TW", sector: "多元金控與產壽險" },
  "2882": { name: "國泰金", symbol: "2882.TW", sector: "壽險與資產管理金控" },
  "2891": { name: "中信金", symbol: "2891.TW", sector: "消費金融與財富管理" },
  "2886": { name: "兆豐金", symbol: "2886.TW", sector: "官股龍頭與外匯進出口" },
  "2884": { name: "玉山金", symbol: "2884.TW", sector: "數位金融與優質消金" },
  "2892": { name: "第一金", symbol: "2892.TW", sector: "中小企業企金官股" },
  "2880": { name: "華南金", symbol: "2880.TW", sector: "官股優質金控" },
  "2885": { name: "元大金", symbol: "2885.TW", sector: "證券與期貨龍頭金控" },
  "2883": { name: "開發金", symbol: "2883.TW", sector: "凱基金控 / 證券壽險" },
  "2887": { name: "台新金", symbol: "2887.TW", sector: "消費金融與新光整合" },
  "2890": { name: "永豐金", symbol: "2890.TW", sector: "全方位金控與券商" },
  "2834": { name: "臺企銀", symbol: "2834.TW", sector: "中小企業輔導專業銀行" },
  "5880": { name: "合庫金", symbol: "5880.TW", sector: "農漁會信用官股銀行" },
  "2801": { name: "彰銀", symbol: "2801.TW", sector: "三商銀官股商業銀行" },
  "6005": { name: "群益證", symbol: "6005.TW", sector: "獨立大型專業券商" },

  // 生技醫療
  "6472": { name: "保瑞", symbol: "6472.TW", sector: "CDMO 代工與學名藥" },
  "6446": { name: "藥華藥", symbol: "6446.TWO", sector: "罕見血癌新藥研發" },
  "1795": { name: "美時", symbol: "1795.TW", sector: "國際特殊學名藥銷售" },
  "4743": { name: "合一", symbol: "4743.TWO", sector: "糖尿病足傷口新藥" },
  "4147": { name: "中裕", symbol: "4147.TWO", sector: "愛滋病單株抗體新藥" },
  "4162": { name: "智擎", symbol: "4162.TWO", sector: "抗癌標靶新藥授權" },
  "1760": { name: "寶齡富錦", symbol: "1760.TW", sector: "腎病新藥與醫美檢驗" },
  "4736": { name: "泰博", symbol: "4736.TW", sector: "血糖機與抗原檢驗" },
  "6589": { name: "台康生技", symbol: "6589.TWO", sector: "生物相似藥與抗體" },
  "6782": { name: "視陽", symbol: "6782.TW", sector: "矽水膠隱形眼鏡製造" },
  "4105": { name: "東洋", symbol: "4105.TWO", sector: "微脂體微球抗癌藥" },
  "1789": { name: "神隆", symbol: "1789.TW", sector: "原料藥 (API) 專業製造" },
  "1734": { name: "杏輝", symbol: "1734.TW", sector: "綜合藥品與生技保健" },
  "4174": { name: "浩鼎", symbol: "4174.TWO", sector: "癌症主動免疫新藥" },

  // 鋼鐵金屬
  "2002": { name: "中鋼", symbol: "2002.TW", sector: "台灣粗鋼與熱冷軋龍頭" },
  "2014": { name: "中鴻", symbol: "2014.TW", sector: "熱軋鋼捲下游單軋" },
  "2027": { name: "大成鋼", symbol: "2027.TW", sector: "美國不銹鋼鋁板通路" },
  "2031": { name: "新光鋼", symbol: "2031.TW", sector: "耐震鋼構與綠能支架" },
  "2006": { name: "東和鋼鐵", symbol: "2006.TW", sector: "電爐鋼筋與 H 型鋼" },
  "2028": { name: "威致", symbol: "2028.TW", sector: "電爐鋼筋與特殊合金鋼" },
  "2015": { name: "豐興", symbol: "2015.TW", sector: "型鋼與螺紋鋼筋" },
  "2009": { name: "第一銅", symbol: "2009.TW", sector: "銅片與銅合金製品" },
  "5009": { name: "榮剛", symbol: "5009.TWO", sector: "航太能源特殊合金鋼" },
  "2020": { name: "美亞", symbol: "2020.TW", sector: "鋼管與鍍鋅管製造" },
  "2034": { name: "允強", symbol: "2034.TW", sector: "不銹鋼板管材製造" },

  // 塑膠石化
  "1301": { name: "台塑", symbol: "1301.TW", sector: "PVC 與塑膠基礎原料" },
  "1303": { name: "南亞", symbol: "1303.TW", sector: "聚酯纖維與電子材料" },
  "1326": { name: "台化", symbol: "1326.TW", sector: "PTA 與芳香烴石化製品" },
  "6505": { name: "台塑化", symbol: "6505.TW", sector: "煉油與乙烯裂解" },
  "1304": { name: "台聚", symbol: "1304.TW", sector: "EVA 太陽能封裝薄膜" },
  "1308": { name: "亞聚", symbol: "1308.TW", sector: "LDPE 與 EVA 樹脂" },
  "1314": { name: "中石化", symbol: "1314.TW", sector: "CPL 與 AN 尼龍原料" },
  "1710": { name: "東聯", symbol: "1710.TW", sector: "環氧乙烷 (EG) 製造" },
  "1711": { name: "永光", symbol: "1711.TW", sector: "半導體光阻劑特用化學" },
  "4770": { name: "上品", symbol: "4770.TW", sector: "氟素樹脂半導體槽車" },
  "1723": { name: "中碳", symbol: "1723.TW", sector: "煤化學與鋰電池負極材料" },
  "4722": { name: "國精化", symbol: "4722.TW", sector: "UV 光固化樹脂" },
  "1717": { name: "長興", symbol: "1717.TW", sector: "乾膜光阻與合成樹脂" },

  // 營建水泥
  "2501": { name: "國建", symbol: "2501.TW", sector: "國泰集團房地產開發" },
  "2520": { name: "冠德", symbol: "2520.TW", sector: "捷運聯開建案開發" },
  "2542": { name: "興富發", symbol: "2542.TW", sector: "全台首購住宅推案建商" },
  "2548": { name: "華固", symbol: "2548.TW", sector: "大台北高總價頂級商辦" },
  "5534": { name: "長虹", symbol: "5534.TW", sector: "雙北精華住宅與科技園區" },
  "2511": { name: "太子", symbol: "2511.TW", sector: "統一集團不動產建設" },
  "1802": { name: "台玻", symbol: "1802.TW", sector: "平板玻璃與電子玻纖布" },
  "1101": { name: "台泥", symbol: "1101.TW", sector: "低碳水泥與儲能電池能源" },
  "1102": { name: "亞泥", symbol: "1102.TW", sector: "水泥與電力公用事業" },
  "2534": { name: "宏盛", symbol: "2534.TW", sector: "仁愛帝寶建商住宅" },
  "5522": { name: "遠雄", symbol: "5522.TW", sector: "廠辦總部與商住複合園區" },
  "2504": { name: "國產", symbol: "2504.TW", sector: "低碳預拌混凝土龍頭" },
  "2545": { name: "皇翔", symbol: "2545.TW", sector: "雙北豪宅與商辦建案" },

  // 內需消費觀光
  "2912": { name: "統一超", symbol: "2912.TW", sector: "7-ELEVEN 零售連鎖龍頭" },
  "5903": { name: "全家", symbol: "5903.TWO", sector: "全家便利商店通路" },
  "1216": { name: "統一", symbol: "1216.TW", sector: "食品製造與民生通路" },
  "2727": { name: "王品", symbol: "2727.TW", sector: "連鎖餐飲餐飲集團" },
  "2753": { name: "八方雲集", symbol: "2753.TW", sector: "平價中式速食鍋貼連鎖" },
  "2707": { name: "晶華", symbol: "2707.TW", sector: "五星級商務觀光飯店" },
  "2731": { name: "雄獅", symbol: "2731.TW", sector: "出入境綜合旅遊觀光" },
  "5706": { name: "鳳凰", symbol: "5706.TW", sector: "郵輪海外團體旅遊" },
  "9921": { name: "巨大", symbol: "9921.TW", sector: "捷安特自行車製造" },
  "9914": { name: "美利達", symbol: "9914.TW", sector: "高級自行車與電動車" },
  "9910": { name: "豐泰", symbol: "9910.TW", sector: "Nike 運動鞋專業代工" },
  "9904": { name: "寶成", symbol: "9904.TW", sector: "全球運動鞋代工與通路" },
  "8454": { name: "富邦媒", symbol: "8454.TW", sector: "momo 電子商務龍頭" },

  // 遊戲軟體資訊
  "3293": { name: "鈊象", symbol: "3293.TWO", sector: "手遊與線上博弈權利金" },
  "5478": { name: "智冠", symbol: "5478.TWO", sector: "遊戲點數金流服務" },
  "6111": { name: "大宇資", symbol: "6111.TWO", sector: "經典遊戲 IP 授權" },
  "6180": { name: "橘子", symbol: "6180.TWO", sector: "天堂手遊代理營運" },
  "2471": { name: "資通", symbol: "2471.TW", sector: "金融軟體系統開發" },
  "2453": { name: "凌群", symbol: "2453.TW", sector: "系統整合與生成式 AI" },
  "3029": { name: "零壹", symbol: "3029.TW", sector: "企業雲端資安代理" },
  "6183": { name: "關貿", symbol: "6183.TW", sector: "通關與電子發票金流" },
  "5287": { name: "數字", symbol: "5287.TWO", sector: "591 房屋與網路平台" }
};
