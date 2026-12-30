"use strict";

const STORAGE = {
  theme: "chemlab_drag_theme_v1",
  bench: "chemlab_drag_bench_v1",
  reagentSettings: "chemlab_drag_reagent_settings_v1",
  sound: "chemlab_drag_sound_v1"
};

const FREE_EQUIPMENT = new Set(["beaker", "test_tube"]);
const MAX_EQUIPMENT = 10;
const MAX_REAGENTS_PER_VESSEL = 10;
const PAIR_PAGE_SIZE = 40;
const COMBINATION_FILTERS = [
  { id: "all", label: "全部" },
  { id: "reaction", label: "发生反应" },
  { id: "precipitate", label: "产生沉淀" },
  { id: "gas", label: "产生气体" },
  { id: "explosion", label: "爆炸" },
  { id: "combustion", label: "燃烧 / 强光" },
  { id: "condition", label: "需条件" },
  { id: "indicator", label: "指示剂" },
  { id: "physical", label: "物理混合" },
  { id: "no_change", label: "无明显变化" },
  { id: "unknown", label: "数据不足" }
];

const THEMES = {
  sky: { name: "晴空蓝", meta: "#edf4fb" },
  mint: { name: "薄荷绿", meta: "#e8f5ef" },
  peach: { name: "蜜桃橙", meta: "#fbecdf" },
  night: { name: "夜蓝", meta: "#08131d" }
};

const EQUIPMENT = [
  {
    id: "beaker",
    name: "烧杯",
    category: "器皿",
    aliases: ["beaker", "烧杯", "杯子", "反应容器"],
    formula: "100 mL",
    icon: "beaker",
    kind: "beaker",
    container: true,
    capacity: 100,
    hint: "适合混合多种试剂"
  },
  {
    id: "test_tube",
    name: "试管",
    category: "器皿",
    aliases: ["test tube", "试管", "反应管"],
    formula: "25 mL",
    icon: "tube",
    kind: "tube",
    container: true,
    capacity: 25,
    hint: "敞口，气体容易逸散"
  },
  {
    id: "conical_flask",
    name: "锥形瓶",
    category: "器皿",
    aliases: ["flask", "三角瓶", "锥瓶", "erlenmeyer"],
    formula: "150 mL",
    icon: "flask",
    kind: "flask",
    container: true,
    capacity: 150,
    hint: "气体生成演示"
  },
  {
    id: "cylinder",
    name: "量筒",
    category: "器皿",
    aliases: ["cylinder", "量筒", "量杯"],
    formula: "100 mL",
    icon: "cylinder",
    kind: "cylinder",
    container: true,
    capacity: 100,
    hint: "观察液面与体积"
  },
  {
    id: "dish",
    name: "蒸发皿",
    category: "器皿",
    aliases: ["dish", "蒸发皿", "蒸发盘"],
    formula: "90 mm",
    icon: "dish",
    kind: "dish",
    container: true,
    capacity: 50,
    hint: "少量液体与结晶观察"
  },
  {
    id: "gas_jar",
    name: "带塞集气瓶",
    formula: "250 mL · 气密",
    icon: "gasjar",
    kind: "gasjar",
    container: true,
    capacity: 250,
    gasTight: true,
    hint: "可短时保留气体，支持点燃类气体反应"
  },
  {
    id: "lamp",
    name: "酒精灯",
    category: "加热",
    aliases: ["lamp", "酒精灯", "加热", "火焰"],
    formula: "热源",
    icon: "lamp",
    kind: "lamp",
    container: false,
    hint: "点燃后拖到器皿下方供热"
  },
  {
    id: "thermometer",
    name: "温度计",
    category: "测量",
    aliases: ["thermometer", "温度", "测温"],
    formula: "−10~110°C",
    icon: "thermometer",
    kind: "thermometer",
    container: false,
    hint: "装饰与温度提示"
  },
  {
    id: "rod",
    name: "玻璃棒",
    category: "工具",
    aliases: ["rod", "玻璃棒", "搅拌棒", "搅拌"],
    formula: "搅拌",
    icon: "rod",
    kind: "rod",
    container: false,
    hint: "点击搅拌当前器皿"
  }
];

const REAGENTS = [
  {
    id: "hcl",
    name: "盐酸",
    category: "酸",
    aliases: ["稀盐酸", "氢氯酸", "HCl", "acid"],
    formula: "HCl",
    color: "#cfe7f0",
    phase: "solution",
    dose: 20,
    unit: "mL",
    concentration: 0.1,
    molarMass: 36.46,
    safety: "低浓度教学样品"
  },
  {
    id: "naoh",
    name: "氢氧化钠",
    category: "碱",
    aliases: ["烧碱", "NaOH", "碱液", "base"],
    formula: "NaOH",
    color: "#d4e9ef",
    phase: "solution",
    dose: 20,
    unit: "mL",
    concentration: 0.1,
    molarMass: 40,
    safety: "低浓度教学样品"
  },
  {
    id: "cuso4",
    name: "硫酸铜",
    category: "盐",
    aliases: ["胆矾", "CuSO4", "copper sulfate", "蓝色溶液"],
    formula: "CuSO₄",
    color: "#258dd2",
    phase: "solution",
    dose: 20,
    unit: "mL",
    concentration: 0.1,
    molarMass: 159.61,
    safety: "注意标识"
  },
  {
    id: "na2co3",
    name: "碳酸钠",
    category: "盐",
    aliases: ["纯碱", "苏打", "Na2CO3", "碳酸盐"],
    formula: "Na₂CO₃",
    color: "#eceee8",
    phase: "solid",
    dose: 1,
    unit: "g",
    molarMass: 105.99,
    safety: "低风险"
  },
  {
    id: "nahco3",
    name: "碳酸氢钠",
    category: "盐",
    aliases: ["小苏打", "NaHCO3", "baking soda", "碳酸氢盐"],
    formula: "NaHCO₃",
    color: "#eeeee7",
    phase: "solid",
    dose: 1,
    unit: "g",
    molarMass: 84.01,
    safety: "低风险"
  },
  {
    id: "phenolphthalein",
    name: "酚酞",
    category: "指示剂",
    aliases: ["PP", "phenolphthalein", "酸碱指示剂", "变色"],
    formula: "指示剂",
    color: "#d3e7ee",
    phase: "solution",
    dose: 1,
    unit: "mL",
    concentration: 0.01,
    molarMass: 318.33,
    safety: "低风险"
  },
  {
    id: "agno3",
    name: "硝酸银",
    category: "盐",
    aliases: ["硝酸银溶液", "AgNO3", "silver nitrate", "银离子"],
    formula: "AgNO₃",
    color: "#d9eaed",
    phase: "solution",
    dose: 10,
    unit: "mL",
    concentration: 0.05,
    molarMass: 169.87,
    safety: "注意标识"
  },
  {
    id: "nacl",
    name: "氯化钠",
    category: "盐",
    aliases: ["食盐水", "NaCl", "saline", "氯离子"],
    formula: "NaCl",
    color: "#dceef1",
    phase: "solution",
    dose: 20,
    unit: "mL",
    concentration: 0.1,
    molarMass: 58.44,
    safety: "低风险"
  },
  {
    id: "fe",
    name: "铁粉",
    category: "金属",
    aliases: ["铁", "Fe", "iron", "金属"],
    formula: "Fe",
    color: "#77828a",
    phase: "solid",
    dose: 1,
    unit: "g",
    molarMass: 55.85,
    safety: "低风险"
  },
  {
    id: "h2o2",
    name: "过氧化氢",
    category: "氧化剂",
    aliases: ["双氧水", "H2O2", "hydrogen peroxide", "氧气"],
    formula: "H₂O₂",
    color: "#d5ebf1",
    phase: "solution",
    dose: 15,
    unit: "mL",
    concentration: 0.88,
    molarMass: 34.01,
    safety: "低浓度教学样品"
  },
  {
    id: "mno2",
    name: "二氧化锰",
    category: "反应助剂",
    aliases: ["MnO2", "催化剂", "manganese dioxide"],
    formula: "MnO₂",
    color: "#3c4143",
    phase: "solid",
    dose: 0.1,
    unit: "g",
    molarMass: 86.94,
    safety: "注意标识"
  },
  {
    id: "iodine",
    name: "碘溶液",
    category: "指示剂",
    aliases: ["碘水", "I2", "iodine", "淀粉检验"],
    formula: "I₂",
    color: "#9b7133",
    phase: "solution",
    dose: 2,
    unit: "mL",
    concentration: 0.01,
    molarMass: 253.81,
    safety: "低浓度教学样品"
  },
  {
    id: "starch",
    name: "淀粉溶液",
    category: "反应助剂",
    aliases: ["淀粉", "starch", "多糖", "碘"],
    formula: "淀粉",
    color: "#e5eae4",
    phase: "solution",
    dose: 5,
    unit: "mL",
    concentration: 0.01,
    molarMass: null,
    safety: "低风险"
  },
  {
    id: "caoh2",
    name: "石灰水",
    category: "碱",
    aliases: ["氢氧化钙", "Ca(OH)2", "lime water", "二氧化碳检验"],
    formula: "Ca(OH)₂",
    color: "#dcebef",
    phase: "solution",
    dose: 20,
    unit: "mL",
    concentration: 0.02,
    molarMass: 74.09,
    safety: "低风险"
  },
  {
    id: "h2so4",
    name: "稀硫酸",
    category: "酸",
    aliases: ["硫酸", "H2SO4", "sulfuric acid", "强酸"],
    formula: "H₂SO₄",
    color: "#d5e9ef",
    phase: "solution",
    dose: 20,
    unit: "mL",
    concentration: 0.1,
    molarMass: 98.08,
    safety: "低浓度教学样品"
  },
  {
    id: "acetic",
    name: "乙酸",
    category: "酸",
    aliases: ["醋酸", "CH3COOH", "acetic acid", "弱酸", "食醋"],
    formula: "CH₃COOH",
    color: "#dcecf0",
    phase: "solution",
    dose: 20,
    unit: "mL",
    concentration: 0.1,
    molarMass: 60.05,
    safety: "低浓度教学样品"
  },
  {
    id: "koh",
    name: "氢氧化钾",
    category: "碱",
    aliases: ["KOH", "苛性钾", "potassium hydroxide", "强碱"],
    formula: "KOH",
    color: "#d8e9ef",
    phase: "solution",
    dose: 20,
    unit: "mL",
    concentration: 0.1,
    molarMass: 56.11,
    safety: "注意标识"
  },
  {
    id: "ammonia",
    name: "氨水",
    category: "碱",
    aliases: ["NH3", "氨溶液", "ammonia", "弱碱", "铜氨"],
    formula: "NH₃·H₂O",
    color: "#dcecef",
    phase: "solution",
    dose: 10,
    unit: "mL",
    concentration: 0.05,
    molarMass: 35.05,
    safety: "注意气味"
  },
  {
    id: "fecl3",
    name: "氯化铁",
    category: "盐",
    aliases: ["FeCl3", "三氯化铁", "iron chloride", "铁离子"],
    formula: "FeCl₃",
    color: "#bd743a",
    phase: "solution",
    dose: 15,
    unit: "mL",
    concentration: 0.05,
    molarMass: 162.2,
    safety: "注意标识"
  },
  {
    id: "bacl2",
    name: "氯化钡",
    category: "盐",
    aliases: ["BaCl2", "钡盐", "barium chloride", "硫酸根检验"],
    formula: "BaCl₂",
    color: "#dbecef",
    phase: "solution",
    dose: 10,
    unit: "mL",
    concentration: 0.1,
    molarMass: 208.23,
    safety: "受限教学样品"
  },
  {
    id: "na2so4",
    name: "硫酸钠",
    category: "盐",
    aliases: ["Na2SO4", "芒硝溶液", "sodium sulfate", "硫酸根"],
    formula: "Na₂SO₄",
    color: "#dceef1",
    phase: "solution",
    dose: 20,
    unit: "mL",
    concentration: 0.1,
    molarMass: 142.04,
    safety: "低风险"
  },
  {
    id: "ki",
    name: "碘化钾",
    category: "盐",
    aliases: ["KI", "potassium iodide", "催化剂", "碘离子"],
    formula: "KI",
    color: "#dcecef",
    phase: "solution",
    dose: 10,
    unit: "mL",
    concentration: 0.1,
    molarMass: 166,
    safety: "低风险"
  },
  {
    id: "kmno4",
    name: "高锰酸钾",
    category: "氧化剂",
    aliases: ["KMnO4", "紫药水", "potassium permanganate", "氧化剂"],
    formula: "KMnO₄",
    color: "#713892",
    phase: "solution",
    dose: 5,
    unit: "mL",
    concentration: 0.01,
    molarMass: 158.03,
    safety: "注意标识"
  },
  {
    id: "bleach",
    name: "次氯酸钠溶液",
    category: "氧化剂",
    aliases: ["NaClO", "漂白水", "84消毒液", "bleach", "氯系"],
    formula: "NaClO",
    color: "#d7e8c8",
    phase: "solution",
    dose: 10,
    unit: "mL",
    concentration: 0.1,
    molarMass: 74.44,
    safety: "危险演示"
  },
  {
    id: "mg",
    name: "镁条",
    category: "金属",
    aliases: ["Mg", "镁", "magnesium", "燃烧"],
    formula: "Mg",
    color: "#b8c0c3",
    phase: "solid",
    dose: 0.5,
    unit: "g",
    molarMass: 24.31,
    safety: "危险演示"
  },
  {
    id: "zn",
    name: "锌粒",
    category: "金属",
    aliases: ["Zn", "锌", "zinc", "活泼金属"],
    formula: "Zn",
    color: "#89969b",
    phase: "solid",
    dose: 1,
    unit: "g",
    molarMass: 65.38,
    safety: "低风险"
  },
  {
    id: "al",
    name: "铝粉",
    category: "金属",
    aliases: ["Al", "铝", "aluminum", "铝热剂"],
    formula: "Al",
    color: "#a4afb3",
    phase: "solid",
    dose: 0.5,
    unit: "g",
    molarMass: 26.98,
    safety: "危险演示"
  },
  {
    id: "cu",
    name: "铜片",
    category: "金属",
    aliases: ["Cu", "铜", "copper", "置换"],
    formula: "Cu",
    color: "#b85f42",
    phase: "solid",
    dose: 1,
    unit: "g",
    molarMass: 63.55,
    safety: "低风险"
  },
  {
    id: "na",
    name: "钠块",
    category: "金属",
    aliases: ["Na", "金属钠", "sodium", "遇水"],
    formula: "Na",
    color: "#d9ddd7",
    phase: "solid",
    dose: 0.1,
    unit: "g",
    molarMass: 22.99,
    safety: "危险演示"
  },
  {
    id: "o2",
    name: "氧气",
    category: "气体",
    aliases: ["O2", "oxygen", "氧", "助燃"],
    formula: "O₂",
    color: "#e1eff2",
    phase: "gas",
    dose: 20,
    unit: "mL",
    molarMass: 32,
    safety: "注意标识"
  },
  {
    id: "h2",
    name: "氢气",
    category: "气体",
    aliases: ["H2", "hydrogen", "氢", "可燃气体"],
    formula: "H₂",
    color: "#dcebf0",
    phase: "gas",
    dose: 20,
    unit: "mL",
    molarMass: 2.02,
    safety: "危险演示"
  },
  {
    id: "co2",
    name: "二氧化碳",
    category: "气体",
    aliases: ["CO2", "carbon dioxide", "碳酸气", "石灰水"],
    formula: "CO₂",
    color: "#e0eef1",
    phase: "gas",
    dose: 20,
    unit: "mL",
    molarMass: 44.01,
    safety: "低风险"
  },
  {
    id: "fe2o3",
    name: "氧化铁",
    category: "反应助剂",
    aliases: ["Fe2O3", "三氧化二铁", "iron oxide", "铝热剂"],
    formula: "Fe₂O₃",
    color: "#a65336",
    phase: "solid",
    dose: 1,
    unit: "g",
    molarMass: 159.69,
    safety: "危险演示"
  },
  {
    id: "cao",
    name: "氧化钙",
    category: "反应助剂",
    aliases: ["CaO", "生石灰", "calcium oxide", "遇水放热"],
    formula: "CaO",
    color: "#e9e9e1",
    phase: "solid",
    dose: 1,
    unit: "g",
    molarMass: 56.08,
    safety: "注意标识"
  },
  {
    id: "ethanol",
    name: "乙醇",
    category: "有机物",
    aliases: ["C2H5OH", "酒精", "ethanol", "可燃液体"],
    formula: "C₂H₅OH",
    color: "#dcebee",
    phase: "liquid",
    dose: 10,
    unit: "mL",
    molarMass: 46.07,
    safety: "危险演示"
  },
  {
    id: "vitamin_c",
    name: "维生素 C",
    category: "有机物",
    aliases: ["抗坏血酸", "VC", "ascorbic acid", "还原剂"],
    formula: "C₆H₈O₆",
    color: "#f0eee1",
    phase: "solid",
    dose: 0.5,
    unit: "g",
    molarMass: 176.12,
    safety: "低风险"
  },
  {
    id: "soap",
    name: "洗洁精",
    category: "反应助剂",
    aliases: ["表面活性剂", "泡沫", "soap", "洗洁精"],
    formula: "发泡剂",
    color: "#dce9e8",
    phase: "solution",
    dose: 5,
    unit: "mL",
    concentration: 0.05,
    molarMass: null,
    safety: "低风险"
  },
  {
    id: "water",
    name: "水",
    category: "溶剂",
    aliases: ["H2O", "蒸馏水", "water", "溶剂"],
    formula: "H₂O",
    color: "#c8e1ec",
    phase: "liquid",
    dose: 20,
    unit: "mL",
    molarMass: 18.02,
    safety: "低风险"
  },
  {
    id: "universal_indicator",
    name: "通用指示剂",
    category: "指示剂",
    aliases: ["pH指示剂", "universal indicator", "彩虹", "酸碱"],
    formula: "pH",
    color: "#b7c862",
    phase: "solution",
    dose: 1,
    unit: "mL",
    concentration: 0.01,
    molarMass: null,
    safety: "低风险"
  },
  {
    id: "litmus",
    name: "石蕊",
    category: "指示剂",
    aliases: ["石蕊试液", "litmus", "变红", "变蓝"],
    formula: "指示剂",
    color: "#8872b6",
    phase: "solution",
    dose: 1,
    unit: "mL",
    concentration: 0.01,
    molarMass: null,
    safety: "低风险"
  },
  {
    id: "citric",
    name: "柠檬酸",
    category: "酸",
    aliases: ["枸橼酸", "C6H8O7", "citric acid", "弱酸", "汽水"],
    formula: "C₆H₈O₇",
    color: "#e2eeee",
    phase: "solution",
    dose: 20,
    unit: "mL",
    concentration: 0.1,
    molarMass: 192.12,
    safety: "低风险"
  },
  {
    id: "cacl2",
    name: "氯化钙",
    category: "盐",
    aliases: ["CaCl2", "calcium chloride", "钙离子", "干燥剂"],
    formula: "CaCl₂",
    color: "#dcecef",
    phase: "solution",
    dose: 15,
    unit: "mL",
    concentration: 0.1,
    molarMass: 110.98,
    safety: "低风险"
  },
  {
    id: "thiosulfate",
    name: "硫代硫酸钠",
    category: "盐",
    aliases: ["大苏打", "海波", "Na2S2O3", "thiosulfate", "硫沉淀"],
    formula: "Na₂S₂O₃",
    color: "#dcebec",
    phase: "solution",
    dose: 15,
    unit: "mL",
    concentration: 0.1,
    molarMass: 158.11,
    safety: "注意气味"
  },
  {
    id: "yeast",
    name: "酵母",
    category: "反应助剂",
    aliases: ["干酵母", "yeast", "生物催化", "过氧化氢酶", "泡沫"],
    formula: "生物催化剂",
    color: "#ddcbaa",
    phase: "solid",
    dose: 1,
    unit: "g",
    molarMass: null,
    safety: "低风险"
  },
  {
    id: "cucl2",
    name: "氯化铜",
    category: "盐",
    aliases: ["CuCl2", "copper chloride", "铜离子", "蓝绿色"],
    formula: "CuCl₂",
    color: "#4ba79a",
    phase: "solution",
    dose: 15,
    unit: "mL",
    concentration: 0.05,
    molarMass: 134.45,
    safety: "注意标识"
  },
  {
    id: "phenol",
    name: "苯酚溶液",
    category: "有机物",
    aliases: ["苯酚", "石炭酸", "phenol", "C6H5OH", "紫色显色"],
    formula: "C₆H₅OH",
    color: "#dcebed",
    phase: "solution",
    dose: 10,
    unit: "mL",
    concentration: 0.05,
    molarMass: 94.11,
    safety: "注意标识"
  },
  {
    id: "bromine_water",
    name: "溴水",
    category: "氧化剂",
    aliases: ["溴水", "Br2", "bromine water", "不饱和键检验"],
    formula: "Br₂",
    color: "#d58a34",
    phase: "solution",
    dose: 5,
    unit: "mL",
    concentration: 0.02,
    molarMass: 159.81,
    safety: "危险演示"
  },
  {
    id: "vegetable_oil",
    name: "植物油",
    category: "有机物",
    aliases: ["食用油", "油脂", "甘油三酯", "vegetable oil", "皂化"],
    formula: "油脂",
    color: "#ead89b",
    phase: "liquid",
    dose: 10,
    unit: "mL",
    molarMass: null,
    density: 0.91,
    safety: "低风险"
  },
  {
    id: "egg_white",
    name: "鸡蛋清",
    category: "有机物",
    aliases: ["蛋白溶液", "蛋清", "egg white", "蛋白质", "变性"],
    formula: "蛋白质",
    color: "#eeeedf",
    phase: "liquid",
    dose: 10,
    unit: "mL",
    molarMass: null,
    safety: "低风险"
  },
  {
    id: "fehling",
    name: "斐林试剂",
    category: "反应助剂",
    aliases: ["Fehling", "斐林", "铜还原", "还原糖检验", "砖红色沉淀"],
    formula: "Cu²⁺ / 酒石酸盐",
    color: "#3c83bc",
    phase: "solution",
    dose: 10,
    unit: "mL",
    concentration: 0.05,
    molarMass: 249.68,
    safety: "注意标识"
  },
  {
    id: "tollens",
    name: "银氨溶液",
    category: "反应助剂",
    aliases: ["Tollens", "托伦试剂", "银镜反应", "氨银溶液", "醛基检验"],
    formula: "[Ag(NH₃)₂]OH",
    color: "#e8e8df",
    phase: "solution",
    dose: 10,
    unit: "mL",
    concentration: 0.03,
    molarMass: 158.94,
    safety: "危险演示"
  },
  {
    id: "glucose",
    name: "葡萄糖",
    category: "有机物",
    aliases: ["右旋糖", "C6H12O6", "glucose", "还原糖", "醛基"],
    formula: "C₆H₁₂O₆",
    color: "#f0eee2",
    phase: "solid",
    dose: 1,
    unit: "g",
    molarMass: 180.16,
    safety: "低风险"
  }
];

const REACTIONS = [
  {
    id: "neutral",
    name: "酸与碱中和",
    type: "中和反应",
    required: { hcl: 1, naoh: 1 },
    equation: "HCl + NaOH → NaCl + H₂O",
    color: "#d5eaf1",
    tempDelta: 4.1,
    summary: "H⁺ 与 OH⁻ 结合生成水，溶液趋于中性。",
    tags: ["澄清", "放热", "pH 变化"],
    confidence: "高",
    priority: 10
  },
  {
    id: "carbonate_gas_hcl",
    name: "盐酸与碳酸钠",
    type: "气体生成",
    required: { hcl: 2, na2co3: 1 },
    equation: "2HCl + Na₂CO₃ → 2NaCl + H₂O + CO₂↑",
    color: "#d7ebf2",
    gas: true,
    tempDelta: 1.1,
    summary: "酸与碳酸根作用，生成二氧化碳气泡。",
    tags: ["无色气泡", "气体上升", "放热"],
    confidence: "高",
    priority: 10
  },
  {
    id: "copper_hydroxide",
    name: "蓝色氢氧化物沉淀",
    type: "沉淀反应",
    required: { cuso4: 1, naoh: 2 },
    equation: "CuSO₄ + 2NaOH → Cu(OH)₂↓ + Na₂SO₄",
    color: "#c9e8f2",
    precipitate: "#258fd7",
    tempDelta: 0.3,
    summary: "铜离子与氢氧根形成难溶的蓝色氢氧化铜。",
    tags: ["蓝色沉淀", "逐渐下沉", "颜色变浅"],
    confidence: "高",
    priority: 10
  },
  {
    id: "silver_chloride",
    name: "白色氯化银沉淀",
    type: "沉淀反应",
    required: { agno3: 1, nacl: 1 },
    equation: "AgNO₃ + NaCl → AgCl↓ + NaNO₃",
    color: "#e6edf0",
    precipitate: "#f7f4e9",
    tempDelta: 0,
    summary: "银离子与氯离子结合，形成难溶的白色沉淀。",
    tags: ["白色沉淀", "溶液变浑浊", "逐渐下沉"],
    confidence: "高",
    priority: 10
  },
  {
    id: "iron_copper",
    name: "铁置换铜",
    type: "置换反应",
    required: { fe: 1, cuso4: 1 },
    equation: "Fe + CuSO₄ → FeSO₄ + Cu",
    color: "#acd7b0",
    deposit: "#a96242",
    tempDelta: 0.8,
    summary: "铁把铜离子还原成铜，蓝色溶液逐渐变为浅绿色。",
    tags: ["析出铜", "蓝变绿", "固体表面变化"],
    confidence: "高",
    priority: 9
  },
  {
    id: "iron_acid",
    name: "铁与盐酸反应",
    type: "置换反应",
    required: { fe: 1, hcl: 2 },
    equation: "Fe + 2HCl → FeCl₂ + H₂↑",
    color: "#b8dcc1",
    gas: true,
    tempDelta: 3.6,
    summary: "铁与盐酸反应，金属表面产生气泡并生成浅绿色亚铁离子。",
    tags: ["气泡", "浅绿色", "放热"],
    confidence: "高",
    priority: 9
  },
  {
    id: "h2o2_decompose",
    name: "过氧化氢催化分解",
    type: "催化分解",
    required: { h2o2: 2 },
    catalysts: { mno2: 1 },
    equation: "2H₂O₂ —MnO₂→ 2H₂O + O₂↑",
    color: "#d8edf2",
    gas: true,
    tempDelta: 2.1,
    summary: "二氧化锰让过氧化氢更快分解，产生氧气气泡。",
    tags: ["快速气泡", "催化剂", "放热"],
    confidence: "高",
    priority: 10
  },
  {
    id: "starch_iodine",
    name: "淀粉遇碘变蓝",
    type: "特征显色",
    required: { starch: 1, iodine: 1 },
    equation: "I₂ + 淀粉 → 蓝色淀粉-碘包合物",
    color: "#244a9b",
    tempDelta: 0,
    summary: "碘进入淀粉的螺旋结构，体系出现深蓝色。",
    tags: ["深蓝色", "特征检验"],
    confidence: "高",
    priority: 9
  },
  {
    id: "silver_with_hcl",
    name: "盐酸与硝酸银",
    type: "沉淀反应",
    required: { agno3: 1, hcl: 1 },
    equation: "AgNO₃ + HCl → AgCl↓ + HNO₃",
    color: "#e4ecef",
    precipitate: "#f7f4e9",
    tempDelta: 0,
    summary: "盐酸中的氯离子与银离子形成白色氯化银沉淀。",
    tags: ["白色沉淀", "变浑浊"],
    confidence: "高",
    priority: 8
  },
  {
    id: "sulfuric_naoh",
    name: "稀硫酸与氢氧化钠",
    type: "中和反应",
    required: { h2so4: 1, naoh: 2 },
    equation: "H₂SO₄ + 2NaOH → Na₂SO₄ + 2H₂O",
    color: "#d7ebf2",
    tempDelta: 4.5,
    summary: "二元强酸与强碱按 1:2 的计量关系中和。",
    tags: ["澄清", "放热", "pH 变化"],
    confidence: "高",
    priority: 10
  },
  {
    id: "acetic_naoh",
    name: "乙酸与氢氧化钠",
    type: "中和反应",
    required: { acetic: 1, naoh: 1 },
    equation: "CH₃COOH + NaOH → CH₃COONa + H₂O",
    color: "#dceef2",
    tempDelta: 2.7,
    summary: "弱酸与强碱发生中和，生成乙酸钠和水。",
    tags: ["澄清", "放热", "弱酸"],
    confidence: "高",
    priority: 9
  },
  {
    id: "hcl_nahco3",
    name: "盐酸与小苏打",
    type: "气体生成",
    required: { hcl: 1, nahco3: 1 },
    equation: "HCl + NaHCO₃ → NaCl + H₂O + CO₂↑",
    color: "#d7ebf2",
    gas: true,
    tempDelta: 0.8,
    summary: "碳酸氢钠与盐酸反应，快速释放二氧化碳。",
    tags: ["密集气泡", "气体上升"],
    confidence: "高",
    priority: 10
  },
  {
    id: "acetic_nahco3",
    name: "乙酸与小苏打",
    type: "气体生成",
    required: { acetic: 1, nahco3: 1 },
    equation: "CH₃COOH + NaHCO₃ → CH₃COONa + H₂O + CO₂↑",
    color: "#dceef1",
    gas: true,
    tempDelta: 0.4,
    summary: "弱酸与小苏打反应，产生较温和的二氧化碳气泡。",
    tags: ["气泡", "较温和", "弱酸"],
    confidence: "高",
    priority: 9
  },
  {
    id: "sulfuric_na2co3",
    name: "稀硫酸与碳酸钠",
    type: "气体生成",
    required: { h2so4: 1, na2co3: 1 },
    equation: "H₂SO₄ + Na₂CO₃ → Na₂SO₄ + H₂O + CO₂↑",
    color: "#d7ebf2",
    gas: true,
    tempDelta: 1.2,
    summary: "稀硫酸与碳酸盐反应，生成二氧化碳气体。",
    tags: ["气泡", "气体上升", "放热"],
    confidence: "高",
    priority: 10
  },
  {
    id: "fecl3_naoh",
    name: "红褐色氢氧化铁沉淀",
    type: "沉淀反应",
    required: { fecl3: 1, naoh: 3 },
    equation: "FeCl₃ + 3NaOH → Fe(OH)₃↓ + 3NaCl",
    color: "#d8e4df",
    precipitate: "#9d4e2f",
    tempDelta: 0.2,
    summary: "铁离子与氢氧根形成红褐色絮状沉淀。",
    tags: ["红褐色沉淀", "逐渐下沉", "颜色对比"],
    confidence: "高",
    priority: 10
  },
  {
    id: "bacl2_na2so4",
    name: "白色硫酸钡沉淀",
    type: "沉淀反应",
    required: { bacl2: 1, na2so4: 1 },
    equation: "BaCl₂ + Na₂SO₄ → BaSO₄↓ + 2NaCl",
    color: "#e6ecec",
    precipitate: "#f8f3e7",
    tempDelta: 0,
    summary: "钡离子与硫酸根形成难溶的白色硫酸钡。",
    tags: ["白色沉淀", "硫酸根检验"],
    confidence: "高",
    priority: 9
  },
  {
    id: "zn_cuso4",
    name: "锌置换铜",
    type: "置换反应",
    required: { zn: 1, cuso4: 1 },
    equation: "Zn + CuSO₄ → ZnSO₄ + Cu",
    color: "#c4dfd4",
    deposit: "#a65c41",
    tempDelta: 0.7,
    summary: "锌将铜离子还原为金属铜，蓝色逐渐变浅。",
    tags: ["析出铜", "蓝变浅", "置换"],
    confidence: "高",
    priority: 9
  },
  {
    id: "cu_agno3",
    name: "铜置换银",
    type: "置换反应",
    required: { cu: 1, agno3: 2 },
    equation: "Cu + 2AgNO₃ → Cu(NO₃)₂ + 2Ag",
    color: "#bcd9e8",
    deposit: "#d3d4ce",
    tempDelta: 0.3,
    summary: "铜表面析出银白色金属，溶液逐渐呈浅蓝色。",
    tags: ["银白色沉积", "浅蓝色", "置换"],
    confidence: "高",
    priority: 9
  },
  {
    id: "mg_hcl",
    name: "镁与盐酸",
    type: "置换反应",
    required: { mg: 1, hcl: 2 },
    equation: "Mg + 2HCl → MgCl₂ + H₂↑",
    color: "#d9edf2",
    gas: true,
    tempDelta: 5.6,
    summary: "活泼金属镁与盐酸快速反应，产生氢气并明显放热。",
    tags: ["快速气泡", "明显放热", "金属溶解"],
    confidence: "高",
    priority: 10
  },
  {
    id: "zn_hcl",
    name: "锌与盐酸",
    type: "置换反应",
    required: { zn: 1, hcl: 2 },
    equation: "Zn + 2HCl → ZnCl₂ + H₂↑",
    color: "#d9edf2",
    gas: true,
    tempDelta: 4.2,
    summary: "锌与盐酸反应，金属表面持续产生氢气气泡。",
    tags: ["气泡", "放热", "金属溶解"],
    confidence: "高",
    priority: 9
  },
  {
    id: "iodine_vitc",
    name: "维生素 C 使碘褪色",
    type: "氧化还原",
    required: { iodine: 1, vitamin_c: 1 },
    equation: "I₂ + C₆H₈O₆ → 2HI + C₆H₆O₆",
    color: "#ecebe1",
    tempDelta: 0,
    summary: "维生素 C 还原碘，棕黄色逐渐褪去。",
    tags: ["棕黄褪色", "还原反应", "颜色变浅"],
    confidence: "高",
    priority: 9
  },
  {
    id: "kmno4_vitc",
    name: "维生素 C 使高锰酸钾褪色",
    type: "氧化还原",
    required: { kmno4: 1, vitamin_c: 1 },
    equation: "2MnO₄⁻ + 5C₆H₈O₆ + 6H⁺ → 2Mn²⁺ + 5C₆H₆O₆ + 8H₂O",
    color: "#ecebe3",
    tempDelta: 0,
    summary: "紫红色高锰酸钾被维生素 C 还原，溶液逐渐变浅。",
    tags: ["紫色褪去", "还原反应", "颜色变化"],
    confidence: "较高",
    priority: 9
  },
  {
    id: "copper_ammonia",
    name: "铜氨配合物",
    type: "络合显色",
    required: { cuso4: 1, ammonia: 4 },
    equation: "Cu²⁺ + 4NH₃ → [Cu(NH₃)₄]²⁺",
    color: "#245ab7",
    tempDelta: 0,
    summary: "铜离子与过量氨水形成深蓝色配合物。",
    tags: ["深蓝色", "络合反应", "颜色加深"],
    confidence: "高",
    priority: 9
  },
  {
    id: "co2_limewater",
    name: "石灰水检验二氧化碳",
    type: "沉淀反应",
    required: { co2: 1, caoh2: 1 },
    equation: "CO₂ + Ca(OH)₂ → CaCO₃↓ + H₂O",
    color: "#e4ecea",
    precipitate: "#f6f3e8",
    tempDelta: 0,
    summary: "二氧化碳让澄清石灰水变浑浊，生成碳酸钙。",
    tags: ["变浑浊", "白色沉淀", "CO₂检验"],
    confidence: "高",
    priority: 10
  },
  {
    id: "cao_water",
    name: "生石灰遇水",
    type: "化合反应",
    required: { cao: 1, water: 1 },
    equation: "CaO + H₂O → Ca(OH)₂",
    color: "#e7edeb",
    tempDelta: 9,
    effect: "steam",
    summary: "氧化钙与水反应生成氢氧化钙，并释放大量热。",
    tags: ["明显放热", "蒸汽特效", "碱性增强"],
    confidence: "高",
    priority: 10
  },
  {
    id: "h2o2_foam",
    name: "氧气泡沫喷发",
    type: "催化分解",
    required: { h2o2: 2, soap: 1 },
    catalysts: { ki: 1 },
    equation: "2H₂O₂ —KI→ 2H₂O + O₂↑（洗洁精形成泡沫）",
    color: "#d9ebef",
    tempDelta: 2.2,
    gas: true,
    effect: "foam",
    summary: "催化分解产生的氧气被洗洁精捕获，形成快速上升的泡沫柱。",
    tags: ["泡沫喷发", "催化", "大量气泡"],
    confidence: "高",
    priority: 13
  },
  {
    id: "h2_o2_explosion",
    name: "氢气与氧气爆鸣",
    type: "燃烧反应",
    required: { h2: 2, o2: 1 },
    condition: "ignition",
    requiresGasTight: true,
    equation: "2H₂ + O₂ —点燃→ 2H₂O",
    color: "#eef3f3",
    tempDelta: 20,
    effect: "explosion",
    severity: "danger",
    summary: "混合气体在点燃条件下发生爆鸣，形成水。爆炸特效只用于虚拟教学。",
    tags: ["爆炸特效", "需要点燃", "仅虚拟"],
    confidence: "高",
    priority: 20
  },
  {
    id: "mg_o2_flash",
    name: "镁在氧气中燃烧",
    type: "燃烧反应",
    required: { mg: 1, o2: 1 },
    condition: "ignition",
    equation: "2Mg + O₂ —点燃→ 2MgO",
    color: "#f2f2e8",
    tempDelta: 16,
    effect: "flash",
    severity: "danger",
    summary: "镁燃烧产生强烈白光，并在虚拟场景中留下白色固体。",
    tags: ["强光特效", "需要点燃", "仅虚拟"],
    confidence: "高",
    priority: 19
  },
  {
    id: "ethanol_o2_flame",
    name: "乙醇蒸气燃烧",
    type: "燃烧反应",
    required: { ethanol: 1, o2: 3 },
    condition: "ignition",
    equation: "C₂H₅OH + 3O₂ —点燃→ 2CO₂ + 3H₂O",
    color: "#f1e8d6",
    tempDelta: 12,
    effect: "flame",
    severity: "danger",
    summary: "乙醇与氧气在点燃条件下燃烧，产生蓝橙色火焰。",
    tags: ["火焰特效", "需要点燃", "仅虚拟"],
    confidence: "高",
    priority: 18
  },
  {
    id: "na_water",
    name: "钠与水剧烈反应",
    type: "危险演示",
    required: { na: 1, water: 1 },
    equation: "2Na + 2H₂O → 2NaOH + H₂↑",
    color: "#e5edec",
    gas: true,
    tempDelta: 18,
    effect: "flame",
    severity: "danger",
    summary: "金属钠与水发生剧烈反应并释放氢气，虚拟中显示火焰和危险提示。",
    tags: ["剧烈反应", "火焰", "危险物质"],
    confidence: "高",
    priority: 20
  },
  {
    id: "thermite",
    name: "铝热反应",
    type: "危险演示",
    required: { al: 2, fe2o3: 1 },
    condition: "ignition",
    equation: "2Al + Fe₂O₃ —点燃→ 2Fe + Al₂O₃",
    color: "#f0d7b9",
    tempDelta: 25,
    effect: "explosion",
    severity: "danger",
    summary: "铝粉与氧化铁在点燃条件下发生高温火花特效。页面不提供现实实验操作条件。",
    tags: ["火花特效", "需要点燃", "高危限制"],
    confidence: "高",
    priority: 22
  },
  {
    id: "bleach_ammonia",
    name: "漂白剂与氨水危险混合",
    type: "危险警告",
    required: { bleach: 1, ammonia: 1 },
    equation: "NaClO + NH₃ → NH₂Cl↑ + NaOH",
    color: "#dce7d2",
    tempDelta: 0,
    effect: "smoke",
    severity: "danger",
    summary: "混合时可产生刺激性危险蒸气。虚拟场景显示烟雾警报，并明确不建议真实操作。",
    tags: ["烟雾警报", "危险组合", "禁止现实尝试"],
    confidence: "高",
    priority: 30
  },
  {
    id: "nahco3_heat",
    name: "碳酸氢钠受热分解",
    type: "分解反应",
    required: { nahco3: 2 },
    condition: "heat",
    equation: "2NaHCO₃ —加热→ Na₂CO₃ + H₂O + CO₂↑",
    color: "#eceee8",
    gas: true,
    tempDelta: 4,
    summary: "碳酸氢钠在加热条件下分解并释放二氧化碳。",
    tags: ["需要加热", "气泡", "分解反应"],
    confidence: "高",
    priority: 12
  },
  {
    id: "citric_nahco3",
    name: "柠檬酸与小苏打",
    type: "气体生成",
    required: { citric: 1, nahco3: 1 },
    equation: "C₆H₈O₇ + 3NaHCO₃ → Na₃C₆H₅O₇ + 3H₂O + 3CO₂↑",
    color: "#deeded",
    gas: true,
    tempDelta: 0.2,
    summary: "柠檬酸与碳酸氢钠反应，产生温和而持续的二氧化碳气泡。",
    tags: ["温和气泡", "柠檬酸", "小苏打"],
    confidence: "高",
    priority: 9
  },
  {
    id: "cacl2_na2co3",
    name: "氯化钙与碳酸钠",
    type: "沉淀反应",
    required: { cacl2: 1, na2co3: 1 },
    equation: "CaCl₂ + Na₂CO₃ → CaCO₃↓ + 2NaCl",
    color: "#e6edec",
    precipitate: "#f4f1e7",
    tempDelta: 0,
    summary: "钙离子与碳酸根形成难溶的白色碳酸钙。",
    tags: ["白色沉淀", "钙离子", "变浑浊"],
    confidence: "高",
    priority: 9
  },
  {
    id: "thiosulfate_hcl",
    name: "硫代硫酸钠与盐酸",
    type: "危险演示",
    required: { thiosulfate: 1, hcl: 2 },
    equation: "Na₂S₂O₃ + 2HCl → S↓ + SO₂↑ + 2NaCl + H₂O",
    color: "#ecebdf",
    precipitate: "#d9b84a",
    gas: true,
    effect: "smoke",
    severity: "danger",
    tempDelta: 1.2,
    summary: "反应会生成硫和二氧化硫。虚拟场景显示黄色浑浊与刺激性气体警示。",
    tags: ["黄色浑浊", "刺激性气体", "危险演示"],
    confidence: "高",
    priority: 15
  },
  {
    id: "h2o2_yeast_foam",
    name: "酵母催化泡沫",
    type: "生物催化",
    required: { h2o2: 2, yeast: 1 },
    equation: "2H₂O₂ —酵母中的过氧化氢酶→ 2H₂O + O₂↑",
    color: "#e4e7de",
    gas: true,
    effect: "foam",
    tempDelta: 0.8,
    summary: "酵母中的过氧化氢酶加速过氧化氢分解，形成连续泡沫。",
    tags: ["生物催化", "泡沫", "氧气"],
    confidence: "高",
    priority: 14
  },
  {
    id: "cucl2_naoh",
    name: "蓝绿色氢氧化铜沉淀",
    type: "沉淀反应",
    required: { cucl2: 1, naoh: 2 },
    equation: "CuCl₂ + 2NaOH → Cu(OH)₂↓ + 2NaCl",
    color: "#c9e8f2",
    precipitate: "#258fd7",
    tempDelta: 0.2,
    summary: "铜离子与氢氧根形成蓝色絮状沉淀。",
    tags: ["蓝色沉淀", "变浑浊", "铜离子"],
    confidence: "高",
    priority: 9
  },
  {
    id: "fe2o3_hcl",
    name: "氧化铁溶于盐酸",
    type: "酸溶解",
    required: { fe2o3: 1, hcl: 6 },
    equation: "Fe₂O₃ + 6HCl → 2FeCl₃ + 3H₂O",
    color: "#c98c52",
    tempDelta: 0.5,
    summary: "红棕色氧化铁逐渐溶解，体系呈黄棕色铁离子颜色。",
    tags: ["红棕色溶解", "黄棕色", "酸溶解"],
    confidence: "高",
    priority: 10
  },
  {
    id: "zn_agno3",
    name: "锌置换银",
    type: "置换反应",
    required: { zn: 1, agno3: 2 },
    equation: "Zn + 2AgNO₃ → Zn(NO₃)₂ + 2Ag",
    color: "#d8e7ed",
    deposit: "#d5d5ce",
    tempDelta: 0.4,
    summary: "锌表面析出银白色金属，溶液逐渐变得清澈。",
    tags: ["银白色沉积", "置换", "金属表面变化"],
    confidence: "高",
    priority: 9
  },
  {
    id: "phenol_fecl3",
    name: "苯酚与氯化铁的紫色显色",
    type: "有机特征显色",
    required: { phenol: 1, fecl3: 1 },
    equation: "Fe³⁺ + 6C₆H₅OH ⇌ [Fe(C₆H₅O)₆]³⁻ + 6H⁺",
    color: "#714795",
    tempDelta: 0,
    summary: "苯酚与铁离子形成紫色配合物，是常用的酚类特征反应。",
    tags: ["紫色", "配合显色", "有机检验"],
    confidence: "高",
    priority: 10
  },
  {
    id: "oil_bromine",
    name: "植物油使溴水褪色",
    type: "加成反应",
    required: { vegetable_oil: 1, bromine_water: 1 },
    equation: "—CH=CH— + Br₂ → —CHBr—CHBr—",
    color: "#eee9da",
    tempDelta: 0,
    summary: "植物油中的不饱和碳碳双键与溴发生加成，溴水的橙黄色逐渐褪去。",
    tags: ["橙黄褪色", "双键加成", "油脂检验"],
    confidence: "较高",
    priority: 10
  },
  {
    id: "oil_saponification",
    name: "植物油皂化",
    type: "有机水解",
    required: { vegetable_oil: 1, naoh: 3 },
    condition: "heat",
    equation: "油脂 + 3NaOH —加热→ 甘油 + 3脂肪酸钠",
    color: "#f0e7cf",
    tempDelta: 4.5,
    effect: "foam",
    summary: "油脂在碱性条件下水解，生成甘油和脂肪酸钠，虚拟现象表现为乳白泡沫。",
    tags: ["需要加热", "皂化", "乳白泡沫"],
    confidence: "较高",
    priority: 12
  },
  {
    id: "protein_ethanol",
    name: "乙醇使蛋白质凝聚",
    type: "蛋白质变性",
    required: { egg_white: 1, ethanol: 1 },
    equation: "蛋白质 —乙醇→ 变性蛋白质",
    color: "#e9e8df",
    tempDelta: 0,
    effect: "congeal",
    summary: "乙醇改变蛋白质的空间结构，蛋清出现凝聚和浑浊。",
    tags: ["蛋白质变性", "凝聚", "结构变化"],
    confidence: "中",
    priority: 8
  },
  {
    id: "ethanol_oxidation",
    name: "乙醇氧化为乙酸",
    type: "有机氧化",
    required: { ethanol: 1, kmno4: 1 },
    condition: "heat",
    equation: "5C₂H₅OH + 4MnO₄⁻ + 12H⁺ → 5CH₃COOH + 4Mn²⁺ + 11H₂O",
    color: "#d9e8e6",
    tempDelta: 2.4,
    summary: "强氧化性的高锰酸钾在加热条件下氧化乙醇，紫色逐渐消失。",
    tags: ["需要加热", "紫色褪去", "有机氧化"],
    confidence: "中",
    priority: 11
  },
  {
    id: "esterification",
    name: "乙酸乙酯的酯化",
    type: "酯化反应",
    required: { acetic: 1, ethanol: 1 },
    catalysts: { h2so4: 1 },
    condition: "heat",
    equation: "CH₃COOH + C₂H₅OH ⇌ CH₃COOC₂H₅ + H₂O",
    color: "#e9e9dc",
    tempDelta: 2.8,
    effect: "aroma",
    summary: "乙酸与乙醇在酸性催化与加热条件下形成乙酸乙酯；页面只提供虚拟果香提示。",
    tags: ["需要加热", "酯化", "虚拟果香"],
    confidence: "较高",
    priority: 12
  },
  {
    id: "glucose_fehling",
    name: "葡萄糖与斐林试剂",
    type: "还原糖检验",
    required: { glucose: 1, fehling: 1 },
    condition: "heat",
    equation: "葡萄糖 + 2Cu(OH)₂ —加热→ 葡萄糖酸 + Cu₂O↓ + 2H₂O",
    color: "#d9e1d7",
    precipitate: "#b84b2e",
    tempDelta: 2.1,
    summary: "还原糖在加热条件下将二价铜还原，生成砖红色氧化亚铜沉淀。",
    tags: ["需要加热", "砖红色沉淀", "还原糖"],
    confidence: "较高",
    priority: 12
  },
  {
    id: "glucose_tollens",
    name: "葡萄糖银镜反应",
    type: "银镜反应",
    required: { glucose: 1, tollens: 1 },
    condition: "heat",
    equation: "葡萄糖 + 2[Ag(NH₃)₂]OH —温热→ 葡萄糖酸铵 + 2Ag↓ + 3NH₃ + H₂O",
    color: "#ecebe2",
    deposit: "#d7d8d2",
    tempDelta: 0.8,
    effect: "silver",
    summary: "醛基还原银氨离子，在玻璃表面形成光亮银镜。",
    tags: ["需要加热", "银镜", "醛基检验"],
    confidence: "较高",
    priority: 12
  },
  {
    id: "kmno4_h2o2",
    name: "高锰酸钾与过氧化氢",
    type: "氧化还原",
    required: { kmno4: 2, h2o2: 3 },
    equation: "2KMnO₄ + 3H₂O₂ → 2MnO₂↓ + 2KOH + 3O₂↑ + 2H₂O",
    color: "#806454",
    gas: true,
    precipitate: "#5a463b",
    tempDelta: 2.8,
    summary: "紫红色高锰酸钾被过氧化氢还原，紫色逐渐消退，同时产生氧气气泡和棕色二氧化锰。",
    tags: ["紫色消退", "氧气气泡", "棕色沉淀"],
    confidence: "高",
    priority: 16
  },
  {
    id: "kmno4_h2o2_acidic",
    name: "酸性高锰酸钾与过氧化氢",
    type: "氧化还原",
    required: { kmno4: 2, h2o2: 5, h2so4: 3 },
    equation: "2MnO₄⁻ + 5H₂O₂ + 6H⁺ → 2Mn²⁺ + 5O₂↑ + 8H₂O",
    color: "#e5e8e1",
    gas: true,
    tempDelta: 3.2,
    summary: "在酸性条件下，高锰酸根被过氧化氢还原为几乎无色的锰离子，并快速释放氧气。",
    tags: ["酸性条件", "紫色褪去", "快速氧气"],
    confidence: "高",
    priority: 18
  }
];

const EQUIPMENT_MAP = new Map(EQUIPMENT.map((item) => [item.id, item]));
const DENSITY_BY_ID = {
  hcl: 1.0,
  naoh: 1.0,
  cuso4: 1.02,
  na2co3: 2.54,
  nahco3: 2.2,
  phenolphthalein: 0.99,
  agno3: 1.01,
  nacl: 1.0,
  fe: 7.87,
  h2o2: 1.01,
  mno2: 5.03,
  iodine: 1.0,
  starch: 1.01,
  caoh2: 1.0,
  h2so4: 1.01,
  acetic: 1.0,
  koh: 1.0,
  ammonia: 0.98,
  fecl3: 1.01,
  bacl2: 1.01,
  na2so4: 1.01,
  ki: 1.01,
  kmno4: 1.0,
  bleach: 1.02,
  mg: 1.74,
  zn: 7.14,
  al: 2.7,
  cu: 8.96,
  na: 0.97,
  o2: 1.43,
  h2: 0.0899,
  co2: 1.977,
  fe2o3: 5.24,
  cao: 3.34,
  ethanol: 0.789,
  vitamin_c: 1.65,
  soap: 1.0,
  water: 0.997,
  universal_indicator: 0.99,
  litmus: 0.99,
  citric: 1.01,
  cacl2: 1.01,
  thiosulfate: 1.02,
  yeast: 0.65,
  cucl2: 1.03,
  phenol: 1.0,
  bromine_water: 1.02,
  vegetable_oil: 0.91,
  egg_white: 1.03,
  fehling: 1.05,
  tollens: 1,
  glucose: 1.54
};
REAGENTS.forEach((item) => {
  item.density = DENSITY_BY_ID[item.id] ?? null;
  item.densityUnit = item.phase === "solid"
    ? "g/cm³"
    : item.phase === "gas"
      ? "g/L（0°C, 101.3 kPa）"
      : "g/mL（约 20°C）";
});
const REAGENT_MAP = new Map(REAGENTS.map((item) => [item.id, item]));
const KNOWN_INERT_PAIRS = new Set([
  "hcl|nacl",
  "hcl|glucose",
  "naoh|nacl",
  "nacl|na2so4",
  "nacl|ki",
  "glucose|nacl",
  "glucose|o2",
  "litmus|nacl",
  "phenolphthalein|nacl"
]);
const ACID_IDS = new Set(["hcl", "h2so4", "acetic", "citric"]);
const BASE_IDS = new Set(["naoh", "koh", "caoh2", "ammonia"]);
const INDICATOR_IDS = new Set(["phenolphthalein", "universal_indicator", "litmus"]);

function pairKey(a, b) {
  return [a, b].sort().join("|");
}

function classifyCombination(items) {
  const combinationIds = new Set(items.map((item) => item.id));
  const key = [...combinationIds].sort().join("|");
  const completeRules = [];
  const incompleteRules = [];

  for (const rule of REACTIONS) {
    const componentIds = new Set([
      ...Object.keys(rule.required || {}),
      ...Object.keys(rule.catalysts || {})
    ]);
    if (componentIds.size < 2) continue;
    const requiredPresent = Object.keys(rule.required || {}).every((id) => combinationIds.has(id));
    const catalystsPresent = Object.keys(rule.catalysts || {}).every((id) => combinationIds.has(id));
    if (requiredPresent && catalystsPresent) {
      completeRules.push(rule);
    } else if (
      componentIds.size > items.length
      && [...combinationIds].every((id) => componentIds.has(id))
      && [...combinationIds].some((id) => Object.hasOwn(rule.required || {}, id))
    ) {
      incompleteRules.push(rule);
    }
  }

  let status = "unknown";
  let label = "数据不足";
  let detail = "当前规则库未收录该组合，不能可靠判断为“无变化”。";
  let equations = [];
  let conditions = [];

  if (completeRules.length) {
    completeRules.sort((a, b) => b.priority - a.priority);
    const primary = completeRules[0];
    const hasExplosion = completeRules.some((rule) => rule.effect === "explosion");
    const hasGas = completeRules.some((rule) => rule.gas || rule.effect === "foam");
    const hasPrecipitate = completeRules.some((rule) => rule.precipitate);
    const hasCombustion = completeRules.some((rule) => ["flash", "flame"].includes(rule.effect));

    if (hasExplosion) {
      status = "explosion";
      label = primary.condition ? "爆炸 · 需点燃" : "爆炸";
    } else if (hasCombustion) {
      status = "combustion";
      label = primary.condition === "ignition" ? "剧烈燃烧 · 需点燃" : "燃烧 / 火焰";
    } else if (hasGas && hasPrecipitate) {
      status = "gas_precipitate";
      label = "气体 + 沉淀";
    } else if (hasPrecipitate) {
      status = "precipitate";
      label = primary.condition === "heat" ? "产生沉淀 · 需加热" : "产生沉淀";
    } else if (hasGas) {
      status = "gas";
      label = primary.condition === "heat" ? "产生气体 · 需加热" : "产生气体";
    } else if (completeRules.some((rule) => rule.condition === "heat")) {
      status = "condition";
      label = "发生反应 · 需加热";
    } else {
      status = "reaction";
      label = "发生反应";
    }
    equations = completeRules.map((rule) => rule.equation).filter(Boolean);
    conditions = [...new Set(completeRules.map((rule) => conditionLabel(rule)).filter((item) => item !== "混合"))];
    detail = completeRules.map((rule) => rule.summary).join("；");
  } else {
    const hasIndicator = [...combinationIds].some((id) => INDICATOR_IDS.has(id));
    const hasAcid = [...combinationIds].some((id) => ACID_IDS.has(id));
    const hasBase = [...combinationIds].some((id) => BASE_IDS.has(id));
    const hasWater = combinationIds.has("water");
    const hasLiquidOrSolution = items.some((item) => ["liquid", "solution"].includes(item.phase));

    if (incompleteRules.length) {
      const pending = incompleteRules.sort((a, b) => b.priority - a.priority)[0];
      status = "needs_more";
      label = "需要更多组分";
      detail = `可能参与「${pending.name}」，但还需要其他试剂或催化剂。`;
    } else if (hasIndicator && (hasAcid || hasBase)) {
      status = "indicator";
      label = "指示剂响应";
      detail = "会按当前 pH 显示颜色，属于观察响应，不等同于生成新主产物。";
    } else if (hasWater && hasLiquidOrSolution) {
      status = "physical";
      label = "物理混合 / 稀释";
      detail = "在当前教学模型中按物理混合处理，没有自动生成新的化学方程式。";
    } else if (items.length === 2 && KNOWN_INERT_PAIRS.has(key)) {
      status = "no_change";
      label = "无明显变化";
      detail = "当前已收录的教学规则中未发现明显反应；测试画面仍会保留安全边界提示。";
    }
  }

  return {
    key,
    ids: [...combinationIds],
    size: items.length,
    label,
    status,
    equations,
    conditions,
    detail,
    searchText: items
      .flatMap((item) => [item.name, item.formula, ...(item.aliases || [])])
      .join(" ")
      .toLowerCase()
  };
}

function buildCombinations(size) {
  const results = [];
  const visit = (start, selected) => {
    if (selected.length === size) {
      results.push(classifyCombination(selected));
      return;
    }
    for (let index = start; index <= REAGENTS.length - (size - selected.length); index += 1) {
      selected.push(REAGENTS[index]);
      visit(index + 1, selected);
      selected.pop();
    }
  };
  visit(0, []);
  return results;
}

const COMBINATION_DATABASE_CACHE = new Map();

function getCombinationDatabase(size) {
  if (!COMBINATION_DATABASE_CACHE.has(size)) {
    COMBINATION_DATABASE_CACHE.set(size, buildCombinations(size));
  }
  return COMBINATION_DATABASE_CACHE.get(size);
}
const CATEGORY_OPTIONS = {
  equipment: ["全部", "器皿", "加热", "测量", "工具"],
  reagents: ["全部", "酸", "碱", "盐", "金属", "指示剂", "氧化剂", "反应助剂", "气体", "有机物", "溶剂", "危险演示"]
};
const SLOT_POSITIONS = [
  [50, 45],
  [29, 44],
  [71, 44],
  [38, 68],
  [62, 68],
  [17, 66],
  [83, 64]
];

const state = {
  theme: safeGet(STORAGE.theme) || "sky",
  shelfTab: "equipment",
  searchByTab: { equipment: "", reagents: "" },
  categoryByTab: { equipment: "全部", reagents: "全部" },
  reagentSettings: readJson(STORAGE.reagentSettings, {}),
  soundEnabled: safeGet(STORAGE.sound) !== "0",
  followVerified: false,
  followChecked: false,
  followCheckPromise: null,
  followPromptDismissed: false,
  authorSpaceId: null,
  authorNickname: "",
  combinationSize: 2,
  combinationFilter: "all",
  combinationQuery: "",
  combinationPage: 0,
  instruments: [],
  selectedId: null,
  history: [],
  sequence: 1,
  dragShelf: null,
  dragInstrument: null,
  suppressClickUntil: 0,
  lastResult: null,
  animationToken: 0,
  toyContainerState: null,
  toyContainerUnsubscribe: null,
  layoutResizeObserver: null
};

let el = {};
let audioContext = null;

function safeGet(key) {
  try {
    return localStorage.getItem(key);
  } catch (error) {
    return null;
  }
}

function safeSet(key, value) {
  try {
    localStorage.setItem(key, value);
    return true;
  } catch (error) {
    return false;
  }
}

function readJson(key, fallback) {
  try {
    const raw = safeGet(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (error) {
    return fallback;
  }
}

function writeJson(key, value) {
  return safeSet(key, JSON.stringify(value));
}

function readBench() {
  try {
    const raw = safeGet(STORAGE.bench);
    return raw ? JSON.parse(raw) : null;
  } catch (error) {
    return null;
  }
}

function escapeHtml(value) {
  return String(value ?? "")
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

function icon(name) {
  return `<svg aria-hidden="true"><use href="#i-${name}"></use></svg>`;
}

function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function formatNumber(value, digits = 1) {
  const number = Number(value);
  if (!Number.isFinite(number)) return "—";
  return number.toFixed(digits).replace(/\.0$/, "");
}

function clone(value) {
  return JSON.parse(JSON.stringify(value));
}

function cacheElements() {
  el = {
    gameApp: document.querySelector(".game-app"),
    labScene: document.getElementById("labScene"),
    screenCracks: document.getElementById("screenCracks"),
    workbench: document.getElementById("workbench"),
    placedLayer: document.getElementById("placedLayer"),
    emptyBench: document.getElementById("emptyBench"),
    dropPulse: document.getElementById("dropPulse"),
    inventoryTrack: document.getElementById("inventoryTrack"),
    inventoryHint: document.getElementById("inventoryHint"),
    inventorySearch: document.getElementById("inventorySearch"),
    clearInventorySearch: document.getElementById("clearInventorySearch"),
    categoryStrip: document.getElementById("categoryStrip"),
    statusText: document.getElementById("statusText"),
    experimentHint: document.getElementById("experimentHint"),
    quickReadings: document.getElementById("quickReadings"),
    stepGuide: document.getElementById("stepGuide"),
    dragGhost: document.getElementById("dragGhost"),
    resultCard: document.getElementById("resultCard"),
    resultKicker: document.getElementById("resultKicker"),
    resultSymbol: document.getElementById("resultSymbol"),
    resultTitle: document.getElementById("resultTitle"),
    resultType: document.getElementById("resultType"),
    equationBox: document.getElementById("equationBox"),
    resultEquation: document.getElementById("resultEquation"),
    resultDescription: document.getElementById("resultDescription"),
    resultMetrics: document.getElementById("resultMetrics"),
    effectTags: document.getElementById("effectTags"),
    reactionProcess: document.getElementById("reactionProcess"),
    processTitle: document.getElementById("processTitle"),
    processDetail: document.getElementById("processDetail"),
    dialogLayer: document.getElementById("dialogLayer"),
    dialogContent: document.getElementById("dialogContent"),
    toastRegion: document.getElementById("toastRegion"),
    soundButton: document.getElementById("soundButton")
  };
}

function loadBench() {
  const saved = readBench();
  if (!saved || !Array.isArray(saved.instruments)) return;
  state.instruments = saved.instruments
    .filter((item) => item && item.id && EQUIPMENT_MAP.has(item.type))
    .slice(0, MAX_EQUIPMENT)
    .map((item) => ({
      ...item,
      left: clamp(Number(item.left) || 50, 8, 92),
      top: clamp(Number(item.top) || 48, 12, 84),
      contents: Array.isArray(item.contents)
        ? item.contents.slice(0, MAX_REAGENTS_PER_VESSEL).map((entry) => {
            const reagent = REAGENT_MAP.get(entry.id);
            return {
              ...entry,
              density: entry.density ?? reagent?.density ?? null,
              densityUnit: entry.densityUnit ?? reagent?.densityUnit ?? null
            };
          })
        : [],
      temperature: Number(item.temperature) || 25,
      gasTight: Boolean(item.gasTight ?? EQUIPMENT_MAP.get(item.type)?.gasTight),
      result: item.result || null
    }));
  state.selectedId = saved.selectedId || state.instruments.find((item) => item.container)?.id || null;
  const maxSequence = state.instruments.reduce((max, item) => {
    const match = String(item.id).match(/(\d+)$/);
    return match ? Math.max(max, Number(match[1])) : max;
  }, 0);
  state.sequence = Math.max(1, maxSequence + 1);
}

function persistBench() {
  safeSet(STORAGE.bench, JSON.stringify({
    instruments: state.instruments,
    selectedId: state.selectedId,
    updatedAt: Date.now()
  }));
}

function selectInstrument(id, { render = false } = {}) {
  if (state.selectedId !== id) hideResult();
  state.selectedId = id;
  document.querySelectorAll(".instrument").forEach((node) => {
    node.classList.toggle("is-selected", node.dataset.instrumentId === id);
  });
  renderReadings();
  updateSteps();
  if (render) renderWorkspace();
}

function getInstrument(id) {
  return state.instruments.find((item) => item.id === id) || null;
}

function isEquipmentUnlocked(type) {
  return state.followVerified || FREE_EQUIPMENT.has(type);
}

function getSelected() {
  return getInstrument(state.selectedId);
}

function getSelectedContainer() {
  const item = getSelected();
  return item?.container ? item : null;
}

function getFirstContainer() {
  return state.instruments.find((item) => item.container) || null;
}

function totalVolume(container) {
  return (container?.contents || []).reduce((sum, entry) => {
    return sum + (entry.unit === "mL" && entry.phase !== "gas" ? Number(entry.amount) || 0 : 0);
  }, 0);
}

function contentMass(container) {
  return (container?.contents || []).reduce((sum, entry) => {
    const density = Number(entry.density) || 0;
    if (entry.phase === "gas" && entry.escaped) return sum;
    if (entry.phase === "gas") return sum + (Number(entry.amount) || 0) / 1000 * density;
    if (entry.unit === "mL") return sum + (Number(entry.amount) || 0) * density;
    return sum + (Number(entry.amount) || 0);
  }, 0);
}

function currentLiquidColor(container) {
  if (container?.result?.visual?.color) return container.result.visual.color;
  const colors = (container?.contents || [])
    .filter((entry) => entry.unit === "mL" && entry.phase !== "gas")
    .map((entry) => {
      const rgb = hexToRgb(entry.color);
      const spread = rgb ? Math.max(rgb.r, rgb.g, rgb.b) - Math.min(rgb.r, rgb.g, rgb.b) : 0;
      return { color: entry.color, spread };
    })
    .sort((a, b) => b.spread - a.spread);
  return colors[0]?.color
    || (container?.contents || []).find((entry) => entry.phase === "gas")?.color
    || "#c9e4ef";
}

function hasLiquidPhase(container) {
  return (container?.contents || []).some((entry) => entry.unit === "mL" && entry.phase !== "gas");
}

function hasGasPhase(container) {
  return (container?.contents || []).some((entry) => entry.phase === "gas" && !entry.escaped);
}

function hexToRgb(hex) {
  const clean = String(hex || "").replace("#", "");
  if (!/^[0-9a-f]{6}$/i.test(clean)) return null;
  return {
    r: parseInt(clean.slice(0, 2), 16),
    g: parseInt(clean.slice(2, 4), 16),
    b: parseInt(clean.slice(4, 6), 16)
  };
}

function renderAll() {
  renderShelf();
  renderWorkspace();
  renderTheme();
  renderSoundButton();
}

function renderTheme() {
  const theme = THEMES[state.theme] || THEMES.sky;
  document.documentElement.dataset.theme = state.theme;
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute("content", theme.meta);
  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    const active = button.dataset.themeChoice === state.theme;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
}

function renderSoundButton() {
  if (!el.soundButton) return;
  el.soundButton.innerHTML = icon(state.soundEnabled ? "volume" : "muted");
  el.soundButton.classList.toggle("is-muted", !state.soundEnabled);
  el.soundButton.setAttribute("aria-pressed", String(state.soundEnabled));
  el.soundButton.setAttribute("aria-label", state.soundEnabled ? "关闭实验音效" : "开启实验音效");
}

function ensureAudio() {
  if (!state.soundEnabled) return null;
  const AudioCtor = window.AudioContext || window.webkitAudioContext;
  if (!AudioCtor) return null;
  if (!audioContext) audioContext = new AudioCtor();
  if (audioContext.state === "suspended") audioContext.resume().catch(() => {});
  return audioContext;
}

function audioTone(ctx, {
  startFrequency = 440,
  endFrequency = startFrequency,
  duration = 0.18,
  gain = 0.05,
  type = "sine",
  delay = 0
} = {}) {
  const oscillator = ctx.createOscillator();
  const envelope = ctx.createGain();
  const start = ctx.currentTime + delay;
  oscillator.type = type;
  oscillator.frequency.setValueAtTime(Math.max(20, startFrequency), start);
  oscillator.frequency.exponentialRampToValueAtTime(Math.max(20, endFrequency), start + duration);
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.012);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  oscillator.connect(envelope);
  envelope.connect(ctx.destination);
  oscillator.start(start);
  oscillator.stop(start + duration + 0.02);
}

function audioNoise(ctx, {
  duration = 0.25,
  gain = 0.06,
  filter = "lowpass",
  frequency = 900,
  q = 0.8,
  delay = 0
} = {}) {
  const frameCount = Math.max(1, Math.floor(ctx.sampleRate * duration));
  const buffer = ctx.createBuffer(1, frameCount, ctx.sampleRate);
  const data = buffer.getChannelData(0);
  for (let index = 0; index < frameCount; index += 1) {
    data[index] = (Math.random() * 2 - 1) * (1 - index / frameCount);
  }
  const source = ctx.createBufferSource();
  const filterNode = ctx.createBiquadFilter();
  const envelope = ctx.createGain();
  const start = ctx.currentTime + delay;
  source.buffer = buffer;
  filterNode.type = filter;
  filterNode.frequency.setValueAtTime(frequency, start);
  filterNode.Q.value = q;
  envelope.gain.setValueAtTime(0.0001, start);
  envelope.gain.exponentialRampToValueAtTime(Math.max(0.0002, gain), start + 0.015);
  envelope.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  source.connect(filterNode);
  filterNode.connect(envelope);
  envelope.connect(ctx.destination);
  source.start(start);
  source.stop(start + duration + 0.02);
}

function playSound(cue) {
  const ctx = ensureAudio();
  if (!ctx) return;
  if (cue === "drop") {
    audioTone(ctx, { startFrequency: 330, endFrequency: 220, duration: 0.12, gain: 0.035, type: "triangle" });
  } else if (cue === "pour") {
    audioNoise(ctx, { duration: 0.48, gain: 0.035, filter: "lowpass", frequency: 700 });
    audioTone(ctx, { startFrequency: 410, endFrequency: 170, duration: 0.34, gain: 0.02, type: "sine" });
  } else if (cue === "bubbles") {
    [0, 0.07, 0.14, 0.23, 0.34].forEach((delay, index) => {
      audioTone(ctx, {
        startFrequency: 320 + index * 90,
        endFrequency: 690 + index * 70,
        duration: 0.08,
        gain: 0.018,
        type: "sine",
        delay
      });
    });
    audioNoise(ctx, { duration: 0.45, gain: 0.02, filter: "bandpass", frequency: 1600, q: 1.4 });
  } else if (cue === "explosion") {
    audioTone(ctx, { startFrequency: 145, endFrequency: 28, duration: 1.05, gain: 0.76, type: "sine" });
    audioTone(ctx, { startFrequency: 92, endFrequency: 36, duration: 0.78, gain: 0.42, type: "sawtooth" });
    audioTone(ctx, { startFrequency: 54, endFrequency: 42, duration: 0.48, gain: 0.34, type: "triangle", delay: 0.02 });
    audioNoise(ctx, { duration: 0.68, gain: 0.82, filter: "lowpass", frequency: 900 });
    audioNoise(ctx, { duration: 0.26, gain: 0.42, filter: "highpass", frequency: 1650, delay: 0.01 });
    audioNoise(ctx, { duration: 0.34, gain: 0.2, filter: "bandpass", frequency: 2600, q: 1.1, delay: 0.14 });
  } else if (cue === "flash") {
    audioTone(ctx, { startFrequency: 1800, endFrequency: 380, duration: 0.35, gain: 0.075, type: "triangle" });
    audioNoise(ctx, { duration: 0.13, gain: 0.08, filter: "highpass", frequency: 2800 });
  } else if (cue === "foam") {
    audioNoise(ctx, { duration: 0.85, gain: 0.095, filter: "highpass", frequency: 900 });
    [0, 0.1, 0.2].forEach((delay) => audioTone(ctx, {
      startFrequency: 260,
      endFrequency: 520,
      duration: 0.14,
      gain: 0.018,
      delay
    }));
  } else if (cue === "smoke") {
    audioNoise(ctx, { duration: 0.75, gain: 0.07, filter: "lowpass", frequency: 520 });
    audioTone(ctx, { startFrequency: 120, endFrequency: 74, duration: 0.6, gain: 0.055, type: "sine" });
  } else if (cue === "flame") {
    audioNoise(ctx, { duration: 0.7, gain: 0.075, filter: "bandpass", frequency: 620, q: 0.7 });
    audioTone(ctx, { startFrequency: 170, endFrequency: 92, duration: 0.45, gain: 0.035, type: "sawtooth" });
  } else if (cue === "steam") {
    audioNoise(ctx, { duration: 0.62, gain: 0.065, filter: "highpass", frequency: 1200 });
  } else if (cue === "stir") {
    audioTone(ctx, { startFrequency: 620, endFrequency: 390, duration: 0.25, gain: 0.02, type: "sine" });
    audioTone(ctx, { startFrequency: 470, endFrequency: 780, duration: 0.25, gain: 0.015, type: "sine", delay: 0.1 });
  } else if (cue === "success") {
    audioTone(ctx, { startFrequency: 520, endFrequency: 620, duration: 0.13, gain: 0.035, type: "sine" });
    audioTone(ctx, { startFrequency: 760, endFrequency: 880, duration: 0.18, gain: 0.03, type: "sine", delay: 0.09 });
  } else if (cue === "notice") {
    audioTone(ctx, { startFrequency: 520, endFrequency: 410, duration: 0.22, gain: 0.025, type: "triangle" });
  } else if (cue === "warning") {
    audioTone(ctx, { startFrequency: 260, endFrequency: 200, duration: 0.2, gain: 0.035, type: "square" });
    audioTone(ctx, { startFrequency: 220, endFrequency: 170, duration: 0.22, gain: 0.03, type: "square", delay: 0.19 });
  }
}

function applyTheme(themeId) {
  if (!THEMES[themeId]) return;
  state.theme = themeId;
  safeSet(STORAGE.theme, themeId);
  renderTheme();
}

function getReagentSettings(id) {
  const reagent = REAGENT_MAP.get(id);
  const custom = state.reagentSettings?.[id] || {};
  return {
    dose: Number(custom.dose) > 0 ? Number(custom.dose) : reagent?.dose || 1,
    concentration: Number(custom.concentration) > 0
      ? Number(custom.concentration)
      : reagent?.concentration || null
  };
}

function itemSearchText(item) {
  return [
    item.id,
    item.name,
    item.formula,
    item.category,
    item.safety,
    item.hint,
    ...(item.aliases || [])
  ].filter(Boolean).join(" ").toLowerCase().replace(/\s+/g, "");
}

function renderShelf() {
  const isEquipment = state.shelfTab === "equipment";
  document.querySelectorAll("[data-shelf-tab]").forEach((tab) => {
    const active = tab.dataset.shelfTab === state.shelfTab;
    tab.classList.toggle("is-active", active);
    tab.setAttribute("aria-selected", String(active));
  });

  const search = state.searchByTab[state.shelfTab] || "";
  const options = CATEGORY_OPTIONS[state.shelfTab];
  let category = state.categoryByTab[state.shelfTab];
  if (!options.includes(category)) category = "全部";

  el.inventoryHint.textContent = isEquipment
    ? (state.followVerified
        ? `按住器材拖到实验台 · ${state.instruments.length}/${MAX_EQUIPMENT}`
        : `未关注：仅烧杯和试管可用 · ${state.instruments.length}/${MAX_EQUIPMENT}`)
    : "拖入器皿 · 右键或长按可改剂量";
  if (el.inventorySearch.value !== search) el.inventorySearch.value = search;
  el.inventorySearch.placeholder = isEquipment ? "搜索烧杯、试管、温度…" : "搜索物质、化学式或分类…";
  el.clearInventorySearch.hidden = !search;
  el.categoryStrip.innerHTML = options.map((item) => `
    <button class="category-chip ${item === category ? "is-active" : ""}" type="button"
      data-category-choice="${escapeHtml(item)}" aria-pressed="${item === category}">
      ${escapeHtml(item)}
    </button>
  `).join("");

  const query = search.toLowerCase().replace(/\s+/g, "");
  const data = (isEquipment ? EQUIPMENT : REAGENTS).filter((item) => {
    const categoryMatch = category === "全部"
      || item.category === category
      || (category === "危险演示" && item.safety === "危险演示");
    const searchMatch = !query || itemSearchText(item).includes(query);
    return categoryMatch && searchMatch;
  });

  if (!data.length) {
    el.inventoryTrack.innerHTML = `
      <div class="shelf-empty">
        ${icon(isEquipment ? "beaker" : "bottle")}
        <strong>没有找到匹配内容</strong>
        <span>换个名称、化学式或分类试试</span>
      </div>
    `;
    return;
  }

  el.inventoryTrack.innerHTML = data.map((item) => {
    if (isEquipment) {
      const unlocked = isEquipmentUnlocked(item.id);
      return `
        <button class="shelf-card ${unlocked ? "" : "is-locked"}" type="button"
          data-shelf-kind="equipment"
          data-shelf-id="${item.id}"
          aria-label="${unlocked ? `拖入${item.name}，点击也可添加` : `${item.name}已锁定，关注作者后解锁`}"
          title="${unlocked ? escapeHtml(item.hint) : "关注作者后解锁此器材"}">
          <span class="shelf-icon">${icon(item.icon)}</span>
          <span class="shelf-name">${escapeHtml(item.name)}</span>
          <span class="shelf-sub">${escapeHtml(item.formula)}</span>
          ${unlocked ? "" : `<span class="lock-badge">${icon("lock")}</span>`}
        </button>
      `;
    }
    const settings = getReagentSettings(item.id);
    const settingsLabel = item.phase === "solution" && settings.concentration
      ? `${formatNumber(settings.dose, 1)} mL · ${formatNumber(settings.concentration, 2)} M`
      : `${formatNumber(settings.dose, item.unit === "g" ? 2 : 1)} ${item.unit}`;
    return `
      <button class="shelf-card reagent-card" type="button"
        data-shelf-kind="reagent"
        data-shelf-id="${item.id}"
        aria-label="把${item.name}拖入器皿，点击也可加入当前器皿。右键或长按可设置剂量和浓度"
        aria-haspopup="dialog"
        title="${escapeHtml(item.safety)} · ${settingsLabel} · 密度 ${formatNumber(item.density, item.phase === "solid" ? 2 : 3)} ${escapeHtml(item.densityUnit)} · 右键/长按设置">
        <span class="shelf-icon">
          <i class="bottle-graphic" style="--reagent-color:${item.color}"><span>${escapeHtml(item.formula)}</span></i>
        </span>
        <span class="shelf-name">${escapeHtml(item.name)}</span>
        <span class="shelf-sub">${escapeHtml(settingsLabel)}</span>
        <span class="shelf-density">ρ ${formatNumber(item.density, item.phase === "solid" ? 2 : 3)} ${escapeHtml(item.densityUnit)}</span>
      </button>
    `;
  }).join("");
}

function vesselShape(kind) {
  const shapes = {
    beaker: {
      outline: '<path class="glass-line" d="M28 20h64v64c0 10-8 18-18 18H46c-10 0-18-8-18-18V20Z"/><path class="glass-shine" d="M19 20h82M31 26h9"/>',
      liquid: '<path class="liquid-shape" d="M31 58h58v26c0 7-6 13-13 13H44c-7 0-13-6-13-13V58Z"',
      marks: '<path class="glass-mark" d="M42 40h13M42 48h13M42 66h8M81 56h7M81 66h7"/>'
    },
    tube: {
      outline: '<path class="glass-line" d="M45 10v85c0 9 7 16 15 16s15-7 15-16V10Z"/><path class="glass-shine" d="M39 10h42M50 16v75c0 8 4 13 10 13"/>',
      liquid: '<path class="liquid-shape" d="M48 49h24v46c0 7-4 11-12 11s-12-4-12-11V49Z"',
      marks: '<path class="glass-mark" d="M72 38h5M72 50h4M72 62h4M72 74h4"/>'
    },
    flask: {
      outline: '<path class="glass-line" d="M50 14h20v29l31 60c2 4-1 7-5 7H24c-4 0-7-3-5-7l31-60V14Z"/><path class="glass-shine" d="M45 14h30M55 20v22"/>',
      liquid: '<path class="liquid-shape" d="M37 77h46l13 25c1 2-1 3-3 3H27c-2 0-4-1-3-3l13-25Z"',
      marks: '<path class="glass-mark" d="M49 38h22M44 51h32M41 61h38"/>'
    },
    cylinder: {
      outline: '<path class="glass-line" d="M45 14h30v81c0 4-3 7-7 7H52c-4 0-7-3-7-7V14Z"/><path class="glass-shine" d="M40 14h40M49 19v72M47 102h26v7H47z"/>',
      liquid: '<path class="liquid-shape" d="M48 48h24v47c0 2-2 4-4 4H52c-2 0-4-2-4-4V48Z"',
      marks: '<path class="glass-mark" d="M70 30h7M70 40h5M70 50h5M70 60h5M70 70h5M70 80h5M70 90h7"/>'
    },
    dish: {
      outline: '<path class="glass-line" d="M15 57h90c-1 24-19 42-45 42S16 81 15 57Z"/><path class="glass-shine" d="M11 57h98M26 50c9-5 20-7 34-7s25 2 34 7"/>',
      liquid: '<path class="liquid-shape" d="M23 69c10 10 22 15 37 15s27-5 37-15c-5 14-18 23-37 23S28 83 23 69Z"',
      marks: '<path class="glass-mark" d="M32 59h56"/>'
    },
    gasjar: {
      outline: '<path class="glass-line" d="M30 25h60v69c0 8-5 13-13 13H43c-8 0-13-5-13-13V25Z"/><path class="glass-shine" d="M25 25h70M38 17h44M45 11h30"/>',
      liquid: '<path class="liquid-shape" d="M34 58h52v35c0 4-4 7-8 7H42c-4 0-8-3-8-7V58Z"',
      marks: '<path class="glass-mark" d="M45 39h12M45 47h8M76 42h5M76 52h5"/>'
    }
  };
  return shapes[kind] || shapes.beaker;
}

function bubbleMarkup(active, reagentColor) {
  if (!active) return "";
  return `
    <span class="bubble-field" aria-hidden="true">
      ${Array.from({ length: 13 }, (_, index) => {
        const left = 8 + ((index * 19) % 84);
        const size = 4 + (index % 4);
        const drift = -7 + ((index * 11) % 15);
        const duration = 1.5 + (index % 5) * 0.22;
        const delay = (index % 6) * 0.13;
        return `<i class="bubble" style="left:${left}%;--size:${size}px;--drift:${drift}px;--duration:${duration}s;--delay:${delay}s;background:${reagentColor}33"></i>`;
      }).join("")}
    </span>
  `;
}

function particleMarkup(color, active, deposit = false) {
  if (!active || !color) return "";
  return `
    <span class="precipitate-field" style="--sediment:${color}" aria-hidden="true">
      ${Array.from({ length: deposit ? 9 : 14 }, (_, index) => {
        const left = 2 + ((index * 17) % 95);
        const size = (deposit ? 4 : 3) + (index % 5);
        const delay = (index % 7) * 0.06;
        return `<i style="--left:${left}%;--size:${size}px;--delay:${delay}s;--color:${color}"></i>`;
      }).join("")}
    </span>
  `;
}

function reactionEffectMarkup(effect) {
  if (!effect) return "";
  if (effect === "explosion") {
    return `<span class="reaction-effect effect-explosion" aria-hidden="true">
      ${Array.from({ length: 10 }, (_, index) => `<i style="--angle:${index * 36}deg;--delay:${index * 22}ms"></i>`).join("")}
      <b></b>
    </span>`;
  }
  if (effect === "flash") {
    return '<span class="reaction-effect effect-flash" aria-hidden="true"><i></i><b></b></span>';
  }
  if (effect === "foam") {
    return `<span class="reaction-effect effect-foam" aria-hidden="true">
      ${Array.from({ length: 12 }, (_, index) => `<i style="--x:${6 + index * 7}%;--d:${index * 40}ms;--s:${6 + (index % 4) * 3}px"></i>`).join("")}
    </span>`;
  }
  if (effect === "smoke") {
    return `<span class="reaction-effect effect-smoke" aria-hidden="true">
      ${Array.from({ length: 7 }, (_, index) => `<i style="--x:${9 + index * 12}%;--d:${index * 90}ms"></i>`).join("")}
    </span>`;
  }
  if (effect === "flame") {
    return `<span class="reaction-effect effect-flame" aria-hidden="true">
      ${Array.from({ length: 5 }, (_, index) => `<i style="--x:${18 + index * 16}%;--d:${index * 60}ms"></i>`).join("")}
    </span>`;
  }
  if (effect === "steam") {
    return `<span class="reaction-effect effect-steam" aria-hidden="true">
      ${Array.from({ length: 6 }, (_, index) => `<i style="--x:${13 + index * 14}%;--d:${index * 70}ms"></i>`).join("")}
    </span>`;
  }
  if (effect === "leak") {
    return `<span class="reaction-effect effect-leak" aria-hidden="true">
      ${Array.from({ length: 7 }, (_, index) => `<i style="--x:${10 + index * 13}%;--d:${index * 80}ms;--r:${-12 + index * 4}deg"></i>`).join("")}
    </span>`;
  }
  if (effect === "silver") {
    return `<span class="reaction-effect effect-silver" aria-hidden="true">
      <b></b>${Array.from({ length: 8 }, (_, index) => `<i style="--x:${8 + index * 12}%;--d:${index * 80}ms"></i>`).join("")}
    </span>`;
  }
  if (effect === "congeal") {
    return `<span class="reaction-effect effect-congeal" aria-hidden="true">
      ${Array.from({ length: 9 }, (_, index) => `<i style="--x:${8 + index * 10}%;--d:${index * 70}ms;--s:${8 + (index % 4) * 4}px"></i>`).join("")}
    </span>`;
  }
  if (effect === "aroma") {
    return `<span class="reaction-effect effect-aroma" aria-hidden="true">
      ${Array.from({ length: 5 }, (_, index) => `<i style="--x:${15 + index * 17}%;--d:${index * 110}ms"></i>`).join("")}
    </span>`;
  }
  return "";
}

function renderVessel(container) {
  const shape = vesselShape(container.kind);
  const liquidPresent = hasLiquidPhase(container);
  const level = liquidPresent
    ? clamp(0.38 + totalVolume(container) / Math.max(container.capacity || 100, 1), 0.38, 0.92)
    : 0;
  const color = currentLiquidColor(container);
  const liquid = level
    ? `${shape.liquid} fill="${escapeHtml(color)}" style="transform:scaleY(${level});transform-origin:center bottom" />`
    : "";
  const result = container.result || {};
  const bubbles = bubbleMarkup(Boolean(result.visual?.gas), color);
  const precip = particleMarkup(result.visual?.precipitate || result.visual?.deposit, Boolean(result.visual?.precipitate || result.visual?.deposit), !result.visual?.precipitate);
  const effect = reactionEffectMarkup(result.visual?.effect);
  const gasCloud = hasGasPhase(container)
    ? `<span class="gas-cloud" style="--gas-color:${escapeHtml(color)}" aria-hidden="true"><i></i><i></i><i></i></span>`
    : "";

  return `
    <div class="instrument-visual">
      <span class="reaction-halo" aria-hidden="true"></span>
      ${gasCloud}
      <svg class="vessel-svg" viewBox="0 0 120 120" role="img" aria-label="${escapeHtml(container.name)}${container.contents.length ? `，含${container.contents.length}种试剂` : "，当前为空"}">
        <title>${escapeHtml(container.name)}</title>
        ${shape.outline}
        ${liquid}
        ${shape.marks}
      </svg>
      ${bubbles}
      ${precip}
      ${effect}
      <span class="pour-stream" style="--pour-color:${color}" aria-hidden="true"></span>
    </div>
  `;
}

function renderInstrument(item) {
  const definition = EQUIPMENT_MAP.get(item.type);
  const selected = item.id === state.selectedId;
  const isContainer = Boolean(definition?.container);
  const unlocked = isEquipmentUnlocked(item.type);
  const escapedGas = isContainer && item.contents.some((entry) => entry.phase === "gas" && entry.escaped);
  const contentDots = isContainer && item.contents.length
    ? `<span class="content-dots" aria-hidden="true">${item.contents.filter((entry) => !entry.escaped).slice(-5).map((entry) => `<i style="background:${entry.color}"></i>`).join("")}</span>`
    : "";
  const visual = isContainer
    ? renderVessel(item)
    : `<div class="tool-object ${item.type === "lamp" ? "lamp" : ""}">${icon(definition?.icon || "beaker")}</div>`;

  return `
    <div class="instrument ${isContainer ? "container" : "tool"} ${selected ? "is-selected" : ""} ${item.fresh ? "is-new" : ""} ${item.heating ? "is-heating" : ""} ${item.pouring ? "is-pouring" : ""} ${unlocked ? "" : "is-locked-equipment"}"
      role="button"
      tabindex="0"
      data-instrument-id="${item.id}"
      aria-label="${escapeHtml(item.name)}${isContainer ? `，${item.contents.length}种试剂` : ""}。${unlocked ? "拖动可移动，点击可选择。" : "已锁定，关注作者后解锁。"}"
      style="left:${item.left}%;top:${item.top}%">
      <div class="instrument-tools" aria-label="${escapeHtml(item.name)}工具">
        ${isContainer ? `<button type="button" data-tool="ignite" aria-label="点燃" data-tooltip="点燃">${icon("ignite")}</button><button type="button" data-tool="stir" aria-label="搅拌" data-tooltip="搅拌">${icon("stir")}</button>` : item.type === "lamp" ? `<button type="button" data-tool="heat" aria-label="${item.heating ? "熄灭酒精灯" : "点燃酒精灯"}" data-tooltip="${item.heating ? "熄灭" : "点燃"}">${icon("ignite")}</button>` : ""}
        <button type="button" data-tool="delete" aria-label="移除" data-tooltip="移除">${icon("trash")}</button>
      </div>
      ${visual}
      <span class="instrument-label">${escapeHtml(item.name)}${item.type === "lamp" && item.heating ? " · 已点燃" : ""}${isContainer && item.gasTight ? " · 密封" : ""}${isContainer ? ` · ${item.contents.length}/${MAX_REAGENTS_PER_VESSEL}` : ""}${escapedGas ? " · 气体逸散" : ""}</span>
      ${contentDots}
      ${unlocked ? "" : `<span class="instrument-lock-badge" aria-hidden="true">${icon("lock")}</span>`}
    </div>
  `;
}

function renderWorkspace() {
  el.emptyBench.hidden = state.instruments.length > 0;
  el.placedLayer.innerHTML = state.instruments.map(renderInstrument).join("");
  state.instruments.forEach((item) => { delete item.fresh; });
  renderReadings();
  updateSteps();
}

function renderReadings() {
  const selected = getSelected();
  const container = selected?.container ? selected : getFirstContainer();
  const count = container?.contents.length || 0;
  const temp = container?.result?.temperature ?? container?.temperature ?? null;
  const ph = container?.result?.ph;
  const mass = contentMass(container);
  el.quickReadings.innerHTML = `
    <span><b>${temp == null ? "—" : formatNumber(temp, 1)}</b> °C</span>
    <span><b>${Number.isFinite(ph) ? `≈${formatNumber(ph, 1)}` : "—"}</b> pH</span>
    <span><b>${container ? formatNumber(mass, mass < 0.1 ? 3 : mass < 10 ? 2 : 1) : "—"}</b> g</span>
  `;

  if (!state.instruments.length) {
    el.statusText.textContent = "等待第一件器皿";
    el.experimentHint.textContent = "把器材拖到桌面开始";
    return;
  }
  if (selected?.type === "lamp") {
    el.statusText.textContent = selected.heating ? "酒精灯已点燃，正在输出热量" : "酒精灯尚未点燃";
    el.experimentHint.textContent = selected.heating
      ? "把灯拖到器皿下方，接触后会开始加热"
      : "点击酒精灯上的火柴图标点燃";
    return;
  }
  if (!container) {
    el.statusText.textContent = "辅助器材已放好，请再拖入一个器皿";
    el.experimentHint.textContent = "从下方器材架选择烧杯或试管";
    return;
  }
  if (!container.contents.length) {
    el.statusText.textContent = `把试剂拖入${container.name}`;
    el.experimentHint.textContent = container.gasTight
      ? "密封容器：气体可以在内部保留"
      : "敞口器皿：气体加入后会逸散";
    return;
  }
  if (container.result) {
    el.statusText.textContent = container.result.statusLine || "反应完成";
    el.experimentHint.textContent = container.contents.length >= MAX_REAGENTS_PER_VESSEL
      ? `已达到 ${MAX_REAGENTS_PER_VESSEL} 次投加上限`
      : (container.result.hint || "可以继续加入其他试剂");
    return;
  }
  if (container.contents.length >= MAX_REAGENTS_PER_VESSEL) {
    el.statusText.textContent = "已达到单器皿投加上限";
    el.experimentHint.textContent = `最多 ${MAX_REAGENTS_PER_VESSEL} 次，请清空后重新实验`;
    return;
  }
  el.statusText.textContent = `已加入 ${container.contents.length} 种试剂`;
  el.experimentHint.textContent = "继续加入试剂，系统会自动判定";
}

function updateSteps() {
  const hasContainer = state.instruments.some((item) => item.container);
  const hasReagent = state.instruments.some((item) => item.container && item.contents.length);
  const hasResult = state.instruments.some((item) => item.result);
  let active = 1;
  if (hasContainer) active = 2;
  if (hasReagent) active = 3;

  el.stepGuide.querySelectorAll("[data-step]").forEach((step) => {
    const number = Number(step.dataset.step);
    step.classList.toggle("is-active", number === active && !hasResult);
    step.classList.toggle("is-done", number < active || hasResult);
  });
}

function pushHistory() {
  state.history.push(JSON.stringify({
    instruments: state.instruments,
    selectedId: state.selectedId
  }));
  if (state.history.length > 24) state.history.shift();
}

function undo() {
  if (!state.history.length) {
    toast("没有可以撤销的操作", "warning");
    return;
  }
  try {
    state.animationToken += 1;
    const snapshot = JSON.parse(state.history.pop());
    state.instruments = snapshot.instruments || [];
    state.selectedId = snapshot.selectedId || state.instruments[0]?.id || null;
    hideResult();
    el.reactionProcess.hidden = true;
    renderWorkspace();
    persistBench();
    toast("已撤销上一步");
  } catch (error) {
    toast("撤销失败", "error");
  }
}

function defaultPosition() {
  const slot = SLOT_POSITIONS[state.instruments.length % SLOT_POSITIONS.length];
  return { x: slot[0], y: slot[1] };
}

function addEquipment(type, x = null, y = null) {
  const definition = EQUIPMENT_MAP.get(type);
  if (!definition) return;
  if (!isEquipmentUnlocked(type)) {
    openFollowGate({ lockedItem: definition.name });
    return;
  }
  if (state.instruments.length >= MAX_EQUIPMENT) {
    toast(`实验台最多容纳 ${MAX_EQUIPMENT} 件器材，请先移除一件。`, "warning");
    return;
  }
  const position = defaultPosition();
  pushHistory();
  const item = {
    id: `instrument_${Date.now()}_${state.sequence++}`,
    type,
    name: definition.name,
    kind: definition.kind,
    container: Boolean(definition.container),
    capacity: definition.capacity || null,
    gasTight: Boolean(definition.gasTight),
    left: clamp(Number(x ?? position.x), 8, 92),
    top: clamp(Number(y ?? position.y), 12, 84),
    contents: [],
    temperature: 25,
    result: null,
    fresh: true
  };
  state.instruments.push(item);
  state.selectedId = item.id;
  renderWorkspace();
  persistBench();
  pulseAt(item.left, item.top);
  playSound("drop");

  const containerCount = state.instruments.filter((entry) => entry.container).length;
  if (definition.container && containerCount === 1 && state.shelfTab === "equipment") {
    state.shelfTab = "reagents";
    state.categoryByTab.reagents = "全部";
    state.searchByTab.reagents = "";
    renderShelf();
    toast(`${definition.name}已放好，现在把试剂拖进去`);
  } else if (type === "lamp") {
    toast("酒精灯已放好：先点燃，再拖到器皿下方供热");
  } else {
    toast(`已放入${definition.name}`);
  }
}

function removeInstrument(id) {
  const index = state.instruments.findIndex((item) => item.id === id);
  if (index < 0) return;
  pushHistory();
  state.animationToken += 1;
  const [removed] = state.instruments.splice(index, 1);
  if (state.selectedId === id) {
    state.selectedId = state.instruments[Math.max(0, index - 1)]?.id || null;
  }
  hideResult();
  el.reactionProcess.hidden = true;
  renderWorkspace();
  persistBench();
  toast(`已移除${removed.name}`);
}

function makeDose(reagent) {
  const settings = getReagentSettings(reagent.id);
  const dose = settings.dose;
  const concentration = settings.concentration;
  let moles = 0.001;
  if (reagent.phase === "solution" && reagent.molarMass) {
    moles = (dose / 1000) * concentration;
  } else if (reagent.phase === "solid" && reagent.molarMass) {
    moles = dose / reagent.molarMass;
  } else if (reagent.phase === "gas") {
    moles = dose / 22400;
  } else {
    moles = dose * 0.001;
  }
  return {
    id: reagent.id,
    name: reagent.name,
    formula: reagent.formula,
    color: reagent.color,
    phase: reagent.phase,
    amount: dose,
    unit: reagent.unit,
    concentration: concentration || null,
    moles,
    density: reagent.density,
    densityUnit: reagent.densityUnit,
    addedAt: Date.now()
  };
}

function pourReagent(containerId, reagentId) {
  const container = getInstrument(containerId);
  const reagent = REAGENT_MAP.get(reagentId);
  if (!container?.container || !reagent) return;
  if (!isEquipmentUnlocked(container.type)) {
    openFollowGate({ lockedItem: container.name });
    return;
  }
  if (container.contents.length >= MAX_REAGENTS_PER_VESSEL) {
    toast(`每个器皿最多加入 ${MAX_REAGENTS_PER_VESSEL} 次试剂，请先清空或更换器皿。`, "warning");
    return;
  }

  pushHistory();
  state.animationToken += 1;
  const token = state.animationToken;
  state.selectedId = container.id;
  hideResult();
  playSound("pour");
  container.result = null;
  container.contents.push(makeDose(reagent));
  container.pouring = true;
  renderWorkspace();
  persistBench();
  el.statusText.textContent = `正在把${reagent.name}加入${container.name}…`;
  el.experimentHint.textContent = "摇晃、混合，等待系统观察";

  window.setTimeout(() => {
    if (token !== state.animationToken) return;
    container.pouring = false;
    renderWorkspace();
    if (container.contents.length < 2) {
      if (reagent.phase === "gas" && !container.gasTight) {
        const gasEntry = container.contents[container.contents.length - 1];
        if (gasEntry) gasEntry.escaped = true;
        evaluateAndAnimate(container, token, "mix");
      } else {
        el.statusText.textContent = `已加入${reagent.name}`;
        el.experimentHint.textContent = "再拖入一种试剂试试";
      }
      return;
    }
    evaluateAndAnimate(container, token);
  }, 620);
}

function evaluateAndAnimate(container, token = ++state.animationToken, trigger = "mix") {
  hideResult();
  const result = evaluateContainer(container, trigger);
  showProcess(
    trigger === "ignition" ? "正在点燃并观察" : trigger === "heat" ? "正在加热观察" : "正在混合观察",
    "读取器皿中的试剂与条件…"
  );

  window.setTimeout(() => {
    if (token !== state.animationToken) return;
    el.processTitle.textContent = "正在匹配反应规则";
    el.processDetail.textContent = "检查组成、计量与指示剂…";
  }, 260);

  window.setTimeout(() => {
    if (token !== state.animationToken) return;
    container.result = result;
    if (result.kind === "gas_escape") {
      container.contents.filter((entry) => entry.phase === "gas").forEach((entry) => {
        entry.escaped = true;
      });
    }
    container.temperature = result.temperature;
    renderWorkspace();
    persistBench();
    const node = el.placedLayer.querySelector(`[data-instrument-id="${container.id}"]`);
    if (result.kind === "reaction") {
      node?.classList.add("is-reacting");
      window.setTimeout(() => node?.classList.remove("is-reacting"), 900);
    }
    el.statusText.textContent = result.statusLine;
    el.experimentHint.textContent = result.hint;
    el.reactionProcess.hidden = true;
    showResultCard(result);
    if (result.effect) playStageEffect(result.effect);
    const soundCue = result.effect === "explosion"
      ? "explosion"
      : result.effect === "flash"
        ? "flash"
        : result.effect === "foam"
          ? "foam"
          : result.effect === "smoke"
            ? "smoke"
            : result.effect === "flame"
              ? "flame"
              : result.effect === "steam"
                ? "steam"
                : result.effect === "leak"
                  ? "steam"
                  : result.effect === "silver"
                    ? "success"
                    : result.effect === "aroma"
                      ? "steam"
                      : result.effect === "congeal"
                        ? "stir"
                : result.visual?.gas
                  ? "bubbles"
                  : result.kind === "condition"
                    ? "notice"
                    : result.kind === "reaction"
                      ? "success"
                      : result.kind === "indicator"
                        ? "success"
                        : "warning";
    playSound(soundCue);
  }, 760);
}

function showProcess(title, detail) {
  el.processTitle.textContent = title;
  el.processDetail.textContent = detail;
  el.reactionProcess.hidden = false;
}

function conditionMet(rule, trigger) {
  if (!rule.condition) return true;
  if (rule.condition === "ignition") return trigger === "ignition";
  if (rule.condition === "heat") return trigger === "heat";
  return true;
}

function conditionLabel(rule) {
  if (rule.condition === "ignition") return "点燃";
  if (rule.condition === "heat") return "加热";
  return "混合";
}

function evaluateContainer(container, trigger = "mix") {
  const ids = new Set(container.contents.map((entry) => entry.id));
  const byId = new Map();
  for (const entry of container.contents) {
    const current = byId.get(entry.id);
    if (current) current.moles += entry.moles;
    else byId.set(entry.id, { ...entry });
  }

  const candidates = REACTIONS
    .filter((rule) => {
      const required = Object.keys(rule.required).every((id) => ids.has(id));
      const catalysts = Object.keys(rule.catalysts || {}).every((id) => ids.has(id));
      const gasTight = !rule.requiresGasTight || container.gasTight;
      return required && catalysts && gasTight;
    })
    .map((rule) => {
      const extents = Object.entries(rule.required).map(([id, coefficient]) => {
        return (byId.get(id)?.moles || 0) / coefficient;
      });
      return { rule, extent: Math.min(...extents) };
    })
    .filter((entry) => entry.extent > 0)
    .sort((a, b) => b.rule.priority - a.rule.priority);

  const matched = candidates.filter((entry) => conditionMet(entry.rule, trigger));
  const waitingForCondition = candidates.filter((entry) => !conditionMet(entry.rule, trigger));
  const ph = estimatePH(container, matched);
  const indicator = getIndicatorData(byId, ph);
  const currentColor = currentLiquidColor({ ...container, result: null });

  if (matched.length) {
    const primary = matched[0].rule;
    const visualColor = indicator?.color || primary.color || currentColor;
    return {
      kind: "reaction",
      title: primary.name,
      type: primary.type,
      equation: primary.equation,
      description: primary.summary,
      confidence: primary.confidence,
      temperature: clamp((Number(container.temperature) || 25) + (primary.tempDelta || 0), 0, 100),
      ph,
      statusLine: `实验观察到：${primary.name}`,
      hint: primary.severity === "danger" ? "危险反应仅作虚拟演示，请勿照搬现实" : "反应动画已生成，可继续加入其他试剂",
      tags: [...primary.tags, ...(indicator ? indicator.tags : [])],
      effect: primary.effect || null,
      severity: primary.severity || null,
      visual: {
        color: visualColor,
        gas: Boolean(primary.gas || primary.effect === "foam"),
        precipitate: primary.precipitate || null,
        deposit: primary.deposit || null,
        effect: primary.effect || null
      }
    };
  }

  if (waitingForCondition.length) {
    const pending = waitingForCondition[0].rule;
    const required = conditionLabel(pending);
    return {
      kind: "condition",
      title: `还需要：${required}`,
      type: "等待实验条件",
      equation: pending.equation,
      description: pending.condition === "heat"
        ? `已识别到「${pending.name}」所需物质。器皿不能自行加热，请放入酒精灯、点燃火焰，再把灯拖到器皿下方。`
        : `已识别到「${pending.name}」所需物质，但当前操作是${trigger === "ignition" ? "点燃" : "混合"}。请点击器皿工具栏的「${required}」按钮。`,
      confidence: pending.confidence,
      temperature: Number(container.temperature) || 25,
      ph,
      statusLine: `条件未满足：需要${required}`,
      hint: pending.condition === "heat"
        ? "用点燃的酒精灯接触器皿底部"
        : `点击器皿上方的 ${required} 按钮`,
      tags: [`需要${required}`, "暂不播放反应"],
      effect: null,
      severity: pending.severity || null,
      visual: {
        color: currentColor,
        gas: false,
        precipitate: null,
        deposit: null,
        effect: null
      }
    };
  }

  const openGasEntries = container.contents.filter((entry) => entry.phase === "gas" && !container.gasTight);
  if (openGasEntries.length) {
    const gasNames = [...new Set(openGasEntries.map((entry) => entry.name))].join("、");
    return {
      kind: "gas_escape",
      title: `${gasNames}逸散了`,
      type: "气体扩散 · 未发生爆炸",
      equation: "",
      description: `${container.name}不是密封容器，气体无法稳定保留在内部。即使先后加入可燃气体和助燃气体，也不能直接满足点燃条件。请改用带塞集气瓶。`,
      confidence: "高",
      temperature: Number(container.temperature) || 25,
      ph,
      statusLine: "气体逸散：敞口器皿无法保留",
      hint: "换用带塞集气瓶，再加入气体并点燃",
      tags: ["敞口器皿", "气体逃逸", "无法爆炸"],
      effect: "leak",
      severity: null,
      visual: {
        color: currentColor,
        gas: false,
        precipitate: null,
        deposit: null,
        effect: "leak"
      }
    };
  }

  if (indicator) {
    return {
      kind: "indicator",
      title: indicator.title,
      type: "指示剂响应",
      equation: "",
      description: indicator.description,
      confidence: "中",
      temperature: Number(container.temperature) || 25,
      ph,
      statusLine: `观察到：${indicator.phenomenon}`,
      hint: "这是指示剂的 pH 响应",
      tags: indicator.tags,
      effect: null,
      severity: null,
      visual: {
        color: indicator.color || currentColor,
        gas: false,
        precipitate: null,
        deposit: null,
        effect: null
      }
    };
  }

  return {
    kind: "insufficient",
    title: "这个组合还没有答案",
    type: "数据不足",
    equation: "",
    description: "当前教学规则库没有可靠覆盖这个组合，所以不会编造新的颜色、气泡或沉淀。",
    confidence: "未判定",
    temperature: Number(container.temperature) || 25,
    ph,
    statusLine: "未匹配到可验证反应",
    hint: "可以撤销后换一种试剂",
    tags: ["不生成假反应", "可撤销"],
    effect: null,
    severity: null,
    visual: {
      color: currentColor,
      gas: false,
      precipitate: null,
      deposit: null,
      effect: null
    }
  };
}

function playStageEffect(effect) {
  if (!["explosion", "flash", "smoke"].includes(effect)) return;
  el.labScene?.classList.add(`stage-${effect}`);
  if (effect === "explosion") {
    el.gameApp?.classList.remove("is-shaking");
    void el.gameApp?.offsetWidth;
    el.gameApp?.classList.add("is-shaking");
    el.screenCracks?.classList.remove("is-active");
    void el.screenCracks?.offsetWidth;
    el.screenCracks?.classList.add("is-active");
  }
  window.setTimeout(() => {
    el.labScene?.classList.remove(`stage-${effect}`);
    if (effect === "explosion") {
      el.gameApp?.classList.remove("is-shaking");
      el.screenCracks?.classList.remove("is-active");
    }
  }, 1500);
}

function estimatePH(container, matched) {
  const aggregate = new Map();
  for (const entry of container.contents) {
    const current = aggregate.get(entry.id);
    if (current) current.moles += entry.moles;
    else aggregate.set(entry.id, { ...entry });
  }
  const volumeL = Math.max(totalVolume(container) / 1000, 0.005);
  let acid = (aggregate.get("hcl")?.moles || 0) + 2 * (aggregate.get("h2so4")?.moles || 0);
  let base = (aggregate.get("naoh")?.moles || 0)
    + (aggregate.get("koh")?.moles || 0)
    + 2 * (aggregate.get("caoh2")?.moles || 0);

  for (const { rule, extent } of matched) {
    if (rule.required.hcl) acid = Math.max(0, acid - extent * rule.required.hcl);
    if (rule.required.h2so4) acid = Math.max(0, acid - extent * rule.required.h2so4 * 2);
    if (rule.required.naoh) base = Math.max(0, base - extent * rule.required.naoh);
    if (rule.required.koh) base = Math.max(0, base - extent * rule.required.koh);
    if (rule.required.caoh2) base = Math.max(0, base - extent * rule.required.caoh2 * 2);
  }

  const net = acid - base;
  if (net !== 0) {
    const concentration = Math.abs(net) / volumeL;
    if (net > 0) return clamp(-Math.log10(Math.max(concentration, 1e-12)), 0.4, 7);
    return clamp(14 + Math.log10(Math.max(concentration, 1e-12)), 7, 13.6);
  }
  if (aggregate.has("caoh2") && aggregate.size === 1) return 11.8;
  return 7;
}

function getIndicatorData(aggregate, ph) {
  if (aggregate.has("universal_indicator")) {
    let color = "#69ae59";
    let name = "绿色";
    if (ph < 3) {
      color = "#d84d3f";
      name = "红橙色";
    } else if (ph < 5) {
      color = "#d98a37";
      name = "橙色";
    } else if (ph < 6.5) {
      color = "#c6bf49";
      name = "黄色";
    } else if (ph < 7.5) {
      color = "#67ab60";
      name = "绿色";
    } else if (ph < 9.5) {
      color = "#3ca09c";
      name = "蓝绿色";
    } else if (ph < 11.5) {
      color = "#526bc1";
      name = "蓝色";
    } else {
      color = "#7556ae";
      name = "紫蓝色";
    }
    return {
      color,
      title: `通用指示剂变成${name}`,
      phenomenon: `通用指示剂呈${name}`,
      description: `体系的 pH 约为 ${formatNumber(ph, 1)}，通用指示剂按教学色阶显示为${name}。`,
      tags: [name, "通用指示剂", "pH 响应"]
    };
  }

  if (aggregate.has("litmus")) {
    if (ph < 5.5) {
      return {
        color: "#c85f72",
        title: "石蕊变红",
        phenomenon: "石蕊试液呈红色",
        description: `体系的 pH 约为 ${formatNumber(ph, 1)}，石蕊在酸性条件下偏红。`,
        tags: ["红色", "酸性", "石蕊"]
      };
    }
    if (ph > 8) {
      return {
        color: "#4d75bd",
        title: "石蕊变蓝",
        phenomenon: "石蕊试液呈蓝色",
        description: `体系的 pH 约为 ${formatNumber(ph, 1)}，石蕊在碱性条件下偏蓝。`,
        tags: ["蓝色", "碱性", "石蕊"]
      };
    }
    return {
      color: "#8a75b1",
      title: "石蕊接近紫色",
      phenomenon: "石蕊保持紫色",
      description: `体系的 pH 约为 ${formatNumber(ph, 1)}，石蕊处于近中性变色区。`,
      tags: ["紫色", "近中性", "石蕊"]
    };
  }

  if (aggregate.has("phenolphthalein")) {
    if (ph >= 8.2) {
      return {
        color: "#e74d94",
        title: "溶液变成粉红色",
        phenomenon: "酚酞变成粉红色",
        description: `体系的 pH 约为 ${formatNumber(ph, 1)}，酚酞在碱性条件下呈现粉红色。`,
        tags: ["粉红色", "pH 响应"]
      };
    }
    return {
      color: null,
      title: "酚酞保持无色",
      phenomenon: "酚酞保持无色",
      description: `体系的 pH 约为 ${formatNumber(ph, 1)}，没有达到酚酞的粉红色区间。`,
      tags: ["保持无色", "pH 响应"]
    };
  }

  return null;
}

function showResultCard(result) {
  state.lastResult = result;
  const isDanger = result.severity === "danger";
  const showDanger = isDanger && result.kind !== "condition";
  el.resultKicker.textContent = result.kind === "condition"
    ? "还差条件"
    : showDanger
      ? "危险反应演示"
    : result.kind === "reaction"
      ? "反应完成"
      : result.kind === "gas_escape"
        ? "气体逸散"
      : result.kind === "indicator"
        ? "观察完成"
        : "模型提示";
  const warningKind = ["indicator", "condition", "gas_escape"].includes(result.kind);
  el.resultKicker.className = `result-kicker ${showDanger ? "is-danger" : result.kind === "insufficient" ? "is-insufficient" : warningKind ? "is-warning" : ""}`;
  el.resultSymbol.textContent = showDanger
    ? "!"
    : result.kind === "reaction"
      ? "✓"
      : result.kind === "condition"
        ? "⚡"
        : result.kind === "gas_escape"
          ? "↗"
        : result.kind === "indicator"
          ? "✦"
          : "?";
  el.resultSymbol.className = `result-symbol ${showDanger ? "is-danger" : result.kind === "insufficient" ? "is-insufficient" : warningKind ? "is-warning" : ""}`;
  el.resultTitle.textContent = result.title;
  el.resultType.textContent = `${result.type} · 可信度 ${result.confidence}`;
  el.equationBox.hidden = !result.equation;
  el.resultEquation.textContent = result.equation || "";
  el.resultDescription.textContent = result.description;
  const resultContainer = state.instruments.filter((item) => item.container).find((item) => item.result === result);
  el.resultMetrics.innerHTML = `
    <span>${formatNumber(result.temperature, 1)} °C</span>
    <span>pH ≈ ${formatNumber(result.ph, 1)}</span>
    <span>≈ ${formatNumber(contentMass(resultContainer), contentMass(resultContainer) < 0.1 ? 3 : contentMass(resultContainer) < 10 ? 2 : 1)} g</span>
    <span>${resultContainer?.contents.length || 0}/${MAX_REAGENTS_PER_VESSEL} 次加入</span>
  `;
  const tags = [...(result.tags || [])];
  if (showDanger && !tags.includes("禁止现实尝试")) tags.push("禁止现实尝试");
  el.effectTags.innerHTML = tags.map((tag) => `<span>${escapeHtml(tag)}</span>`).join("");
  el.resultCard.classList.toggle("is-danger", showDanger);
  el.resultCard.dataset.effect = result.effect || "";
  el.resultCard.hidden = false;
  updateSteps();
}

function hideResult() {
  el.resultCard.hidden = true;
}

function pulseAt(left, top) {
  el.dropPulse.style.left = `${left}%`;
  el.dropPulse.style.top = `${top}%`;
  el.dropPulse.classList.remove("is-on");
  void el.dropPulse.offsetWidth;
  el.dropPulse.classList.add("is-on");
}

function lampTargetDistance(lamp, container) {
  const lampNode = el.placedLayer.querySelector(`[data-instrument-id="${lamp.id}"]`);
  const containerNode = el.placedLayer.querySelector(`[data-instrument-id="${container.id}"]`);
  if (!lampNode || !containerNode) return Infinity;
  const lampRect = lampNode.getBoundingClientRect();
  const containerRect = containerNode.getBoundingClientRect();
  const dx = (lampRect.left + lampRect.width / 2) - (containerRect.left + containerRect.width / 2);
  const dy = (lampRect.top + lampRect.height / 2) - (containerRect.top + containerRect.height / 2);
  return Math.hypot(dx, dy);
}

function findLampHeatTarget(lamp) {
  if (!lamp?.heating || lamp.type !== "lamp") return null;
  return state.instruments
    .filter((item) => item.container && item.contents.length && !item.heating)
    .map((item) => ({ item, distance: lampTargetDistance(lamp, item) }))
    .filter((entry) => entry.distance <= 145)
    .sort((a, b) => a.distance - b.distance)[0]?.item || null;
}

function tryHeatWithLamp(lamp, { announce = false } = {}) {
  if (!lamp?.heating || lamp.type !== "lamp") return false;
  const target = findLampHeatTarget(lamp);
  if (!target) {
    if (announce) {
      toast("把点燃的酒精灯拖到器皿下方，出现热区后才能加热", "warning");
    }
    return false;
  }

  pushHistory();
  target.heating = true;
  playSound("flame");
  renderWorkspace();
  el.statusText.textContent = `酒精灯正在加热${target.name}…`;
  el.experimentHint.textContent = "火焰接触器皿底部，温度正在上升";
  const token = ++state.animationToken;
  window.setTimeout(() => {
    if (token !== state.animationToken) return;
    target.heating = false;
    target.temperature = Math.min(100, (Number(target.temperature) || 25) + 10);
    renderWorkspace();
    evaluateAndAnimate(target, token, "heat");
  }, 950);
  return true;
}

function heatInstrument(id) {
  const item = getInstrument(id);
  if (item && !isEquipmentUnlocked(item.type)) {
    openFollowGate({ lockedItem: item.name });
    return;
  }
  if (item?.type === "lamp") {
    item.heating = !item.heating;
    if (item.heating) playSound("flame");
    renderWorkspace();
    if (item.heating) {
      window.setTimeout(() => tryHeatWithLamp(item, { announce: true }), 120);
    } else {
      el.statusText.textContent = "酒精灯已熄灭";
      el.experimentHint.textContent = "点击火柴图标可以再次点燃";
    }
    return;
  }
  toast("器皿不能自行加热：请放入并点燃酒精灯，再把灯拖到器皿下方", "warning");
}

function stirInstrument(id) {
  const item = getInstrument(id);
  if (item && !isEquipmentUnlocked(item.type)) {
    openFollowGate({ lockedItem: item.name });
    return;
  }
  if (!item?.container) {
    if (item?.type === "rod") toast("把玻璃棒拖进器皿，或点击器皿上的搅拌按钮");
    return;
  }
  if (!item.contents.length) {
    toast("器皿里还没有试剂", "warning");
    return;
  }
  pushHistory();
  playSound("stir");
  const node = el.placedLayer.querySelector(`[data-instrument-id="${id}"]`);
  node?.classList.add("is-stirring");
  el.statusText.textContent = "正在搅拌…";
  el.experimentHint.textContent = "让试剂充分混合";
  window.setTimeout(() => {
    node?.classList.remove("is-stirring");
    const token = ++state.animationToken;
    evaluateAndAnimate(item, token, "mix");
  }, 700);
}

function igniteInstrument(id) {
  const item = getInstrument(id);
  if (!item?.container) return;
  if (!isEquipmentUnlocked(item.type)) {
    openFollowGate({ lockedItem: item.name });
    return;
  }
  if (!item.contents.length) {
    toast("先加入试剂，再尝试点燃", "warning");
    return;
  }
  pushHistory();
  ensureAudio();
  const node = el.placedLayer.querySelector(`[data-instrument-id="${id}"]`);
  node?.classList.add("is-reacting");
  el.statusText.textContent = "正在模拟点燃…";
  el.experimentHint.textContent = "检查燃烧与爆炸条件";
  const token = ++state.animationToken;
  window.setTimeout(() => {
    node?.classList.remove("is-reacting");
    evaluateAndAnimate(item, token, "ignition");
  }, 360);
}

function resetBench() {
  if (!state.instruments.length) {
    toast("实验台已经是空的", "warning");
    return;
  }
  pushHistory();
  state.animationToken += 1;
  state.instruments = [];
  state.selectedId = null;
  state.shelfTab = "equipment";
  state.searchByTab.equipment = "";
  state.categoryByTab.equipment = "全部";
  state.lastResult = null;
  hideResult();
  el.reactionProcess.hidden = true;
  renderAll();
  persistBench();
  toast("已清空实验台，可以重新开始");
}

function makeGhostMarkup(kind, item) {
  if (kind === "equipment") {
    return `${icon(item.icon)}<strong>${escapeHtml(item.name)}</strong>`;
  }
  return `
    <i class="bottle-graphic" style="--reagent-color:${item.color}">
      <span>${escapeHtml(item.formula)}</span>
    </i>
    <strong>${escapeHtml(item.name)}</strong>
  `;
}

function beginShelfDrag(event) {
  const card = event.target.closest(".shelf-card");
  if (!card || event.button !== 0) return;
  const kind = card.dataset.shelfKind;
  const item = kind === "equipment" ? EQUIPMENT_MAP.get(card.dataset.shelfId) : REAGENT_MAP.get(card.dataset.shelfId);
  if (!item) return;
  if (kind === "equipment" && !isEquipmentUnlocked(item.id)) {
    event.preventDefault();
    openFollowGate({ lockedItem: item.name });
    return;
  }

  if (event.pointerType === "mouse") event.preventDefault();
  state.dragShelf = {
    pointerId: event.pointerId,
    source: card,
    kind,
    item,
    startX: event.clientX,
    startY: event.clientY,
    moved: false,
    cancelled: false,
    longPressTimer: null
  };
  el.dragGhost.innerHTML = makeGhostMarkup(kind, item);
  el.dragGhost.hidden = true;
  if (event.pointerType === "mouse") {
    try {
      card.setPointerCapture(event.pointerId);
    } catch (error) {
      // Pointer capture is optional.
    }
  } else if (kind === "reagent") {
    state.dragShelf.longPressTimer = window.setTimeout(() => {
      const drag = state.dragShelf;
      if (!drag || drag.pointerId !== event.pointerId || drag.moved || drag.cancelled) return;
      drag.cancelled = true;
      clearDropTargets();
      el.dragGhost.hidden = true;
      document.body.classList.remove("is-dragging");
      state.dragShelf = null;
      openReagentSettings(item.id);
    }, 560);
  }
}

function updateDragGhost(x, y) {
  el.dragGhost.style.left = `${x}px`;
  el.dragGhost.style.top = `${y}px`;
}

function pointInside(element, x, y) {
  const rect = element.getBoundingClientRect();
  return x >= rect.left && x <= rect.right && y >= rect.top && y <= rect.bottom;
}

function containerAtPoint(x, y) {
  const direct = document.elementFromPoint(x, y)?.closest(".instrument.container");
  if (direct) return getInstrument(direct.dataset.instrumentId);

  if (!pointInside(el.workbench, x, y)) return null;
  const candidates = state.instruments.filter((item) => item.container);
  if (candidates.length !== 1) return null;
  const node = el.placedLayer.querySelector(`[data-instrument-id="${candidates[0].id}"]`);
  if (!node) return null;
  const rect = node.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  return Math.hypot(x - cx, y - cy) < 115 ? candidates[0] : null;
}

function clearDropTargets() {
  el.workbench.classList.remove("is-drop-active");
  el.placedLayer.querySelectorAll(".is-drop-target").forEach((node) => node.classList.remove("is-drop-target"));
}

function benchPoint(x, y) {
  const rect = el.workbench.getBoundingClientRect();
  return {
    x: clamp(((x - rect.left) / rect.width) * 100, 9, 91),
    y: clamp(((y - rect.top) / rect.height) * 100, 12, 84)
  };
}

function moveShelfDrag(event) {
  const drag = state.dragShelf;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const distance = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
  if (!drag.moved && distance < 5) return;
  if (drag.cancelled) return;

  if (!drag.moved) {
    window.clearTimeout(drag.longPressTimer);
    drag.moved = true;
    el.dragGhost.hidden = false;
    document.body.classList.add("is-dragging");
  }
  event.preventDefault();
  updateDragGhost(event.clientX, event.clientY);
  clearDropTargets();

  if (drag.kind === "equipment") {
    if (pointInside(el.workbench, event.clientX, event.clientY)) {
      el.workbench.classList.add("is-drop-active");
    }
    return;
  }

  const target = containerAtPoint(event.clientX, event.clientY);
  if (target) {
    const node = el.placedLayer.querySelector(`[data-instrument-id="${target.id}"]`);
    node?.classList.add("is-drop-target");
  }
}

function finishShelfDrag(event, cancelled = false) {
  const drag = state.dragShelf;
  if (!drag || drag.pointerId !== event.pointerId) return;
  window.clearTimeout(drag.longPressTimer);
  state.dragShelf = null;
  el.dragGhost.hidden = true;
  document.body.classList.remove("is-dragging");
  clearDropTargets();
  if (event.pointerType === "mouse") {
    try {
      drag.source.releasePointerCapture(event.pointerId);
    } catch (error) {
      // Pointer capture is optional.
    }
  }
  state.suppressClickUntil = Date.now() + 220;
  if (cancelled || drag.cancelled) return;

  if (!drag.moved) {
    activateShelfItem(drag.kind, drag.item);
    return;
  }

  if (drag.kind === "equipment") {
    if (!pointInside(el.workbench, event.clientX, event.clientY)) {
      toast("把器材放到实验台上", "warning");
      return;
    }
    const point = benchPoint(event.clientX, event.clientY);
    addEquipment(drag.item.id, point.x, point.y);
    return;
  }

  const target = containerAtPoint(event.clientX, event.clientY);
  if (!target) {
    toast("把试剂拖到器皿里面", "warning");
    return;
  }
  pourReagent(target.id, drag.item.id);
}

function activateShelfItem(kind, item) {
  if (kind === "equipment") {
    if (!isEquipmentUnlocked(item.id)) {
      openFollowGate({ lockedItem: item.name });
      return;
    }
    addEquipment(item.id);
    return;
  }
  let target = getSelectedContainer();
  if (!target) target = getFirstContainer();
  if (!target) {
    toast("先拖一个烧杯或试管到实验台", "warning");
    state.shelfTab = "equipment";
    renderShelf();
    return;
  }
  pourReagent(target.id, item.id);
}

function beginInstrumentDrag(event) {
  if (event.button !== 0 || event.target.closest("[data-tool]")) return;
  const node = event.target.closest(".instrument");
  if (!node) return;
  const item = getInstrument(node.dataset.instrumentId);
  if (!item) return;
  if (!isEquipmentUnlocked(item.type)) {
    event.preventDefault();
    openFollowGate({ lockedItem: item.name });
    return;
  }
  event.preventDefault();
  selectInstrument(item.id);
  state.dragInstrument = {
    pointerId: event.pointerId,
    node,
    item,
    startX: event.clientX,
    startY: event.clientY,
    originalLeft: item.left,
    originalTop: item.top,
    moved: false,
    historyPushed: false
  };
  try {
    node.setPointerCapture(event.pointerId);
  } catch (error) {
    // Pointer capture is optional.
  }
}

function moveInstrumentDrag(event) {
  const drag = state.dragInstrument;
  if (!drag || drag.pointerId !== event.pointerId) return;
  const dx = event.clientX - drag.startX;
  const dy = event.clientY - drag.startY;
  if (!drag.moved && Math.hypot(dx, dy) < 4) return;

  if (!drag.moved) {
    drag.moved = true;
    pushHistory();
    drag.historyPushed = true;
    drag.node.classList.add("is-dragging");
    document.body.classList.add("is-dragging");
  }
  event.preventDefault();
  const rect = el.workbench.getBoundingClientRect();
  drag.item.left = clamp(drag.originalLeft + (dx / rect.width) * 100, 8, 92);
  drag.item.top = clamp(drag.originalTop + (dy / rect.height) * 100, 12, 84);
  drag.node.style.left = `${drag.item.left}%`;
  drag.node.style.top = `${drag.item.top}%`;
}

function finishInstrumentDrag(event, cancelled = false) {
  const drag = state.dragInstrument;
  if (!drag || drag.pointerId !== event.pointerId) return;
  drag.node.classList.remove("is-dragging");
  document.body.classList.remove("is-dragging");
  try {
    drag.node.releasePointerCapture(event.pointerId);
  } catch (error) {
    // Pointer capture is optional.
  }
  state.dragInstrument = null;
  if (drag.moved && !cancelled) {
    persistBench();
    state.suppressClickUntil = Date.now() + 220;
    if (drag.item.type === "lamp" && drag.item.heating) {
      tryHeatWithLamp(drag.item, { announce: true });
    } else if (drag.item.container) {
      const litLamp = state.instruments.find((item) => item.type === "lamp" && item.heating);
      if (litLamp) tryHeatWithLamp(litLamp);
    }
  }
}

function handleInstrumentClick(event) {
  const node = event.target.closest(".instrument");
  if (!node) return;
  const item = getInstrument(node.dataset.instrumentId);
  if (!item) return;
  const tool = event.target.closest("[data-tool]");
  if (!isEquipmentUnlocked(item.type) && tool?.dataset.tool !== "delete") {
    openFollowGate({ lockedItem: item.name });
    return;
  }
  if (tool) {
    event.stopPropagation();
    if (tool.dataset.tool === "delete") removeInstrument(item.id);
    if (tool.dataset.tool === "heat") heatInstrument(item.id);
    if (tool.dataset.tool === "ignite") igniteInstrument(item.id);
    if (tool.dataset.tool === "stir") stirInstrument(item.id);
    return;
  }
  if (Date.now() < state.suppressClickUntil) return;
  selectInstrument(item.id);
}

function handleInstrumentKeydown(event) {
  const node = event.target.closest(".instrument");
  if (!node) return;
  const item = getInstrument(node.dataset.instrumentId);
  if (!item) return;
  if (!isEquipmentUnlocked(item.type)) {
    openFollowGate({ lockedItem: item.name });
    return;
  }
  if (event.key === "Enter" || event.key === " ") {
    event.preventDefault();
    selectInstrument(item.id);
    return;
  }
  if (event.key === "Delete" || event.key === "Backspace") {
    event.preventDefault();
    removeInstrument(item.id);
    return;
  }
  const directions = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1]
  };
  if (directions[event.key]) {
    event.preventDefault();
    pushHistory();
    item.left = clamp(item.left + directions[event.key][0], 8, 92);
    item.top = clamp(item.top + directions[event.key][1], 12, 84);
    renderWorkspace();
    persistBench();
  }
}

function openReagentSettings(id) {
  const reagent = REAGENT_MAP.get(id);
  if (!reagent) return;
  const settings = getReagentSettings(id);
  const isSolution = reagent.phase === "solution";
  const unit = reagent.unit;
  showDialog(`
    <div class="dialog-heading">
      <span class="dialog-heading-icon reagent-dialog-icon">
        <i class="bottle-graphic" style="--reagent-color:${reagent.color}"><span>${escapeHtml(reagent.formula)}</span></i>
      </span>
      <div>
        <h2 id="dialogTitle">${escapeHtml(reagent.name)}设置</h2>
        <p>${escapeHtml(reagent.formula)} · ${escapeHtml(reagent.category)} · ${escapeHtml(reagent.safety)}</p>
      </div>
    </div>
    <p class="dialog-copy">右键或长按试剂图标可再次打开。设置仅影响之后的投放量，不改变现实实验建议。</p>
    <form class="reagent-settings-form" id="reagentSettingsForm" data-reagent-id="${reagent.id}">
      <div class="settings-grid">
        <label class="settings-field">
          <span>每次加入量</span>
          <div class="settings-input">
            <input id="settingsDose" name="dose" type="number" min="0.01" max="1000" step="any" value="${settings.dose}" required>
            <b>${escapeHtml(unit)}</b>
          </div>
        </label>
        ${isSolution ? `
          <label class="settings-field">
            <span>教学浓度</span>
            <div class="settings-input">
              <input name="concentration" type="number" min="0.0001" max="20" step="any" value="${settings.concentration || 0.1}" required>
              <b>mol/L</b>
            </div>
          </label>
        ` : `
          <label class="settings-field">
            <span>物态</span>
            <div class="settings-input static-value"><b>${reagent.phase === "gas" ? "气态" : reagent.phase === "solid" ? "固态" : "液态"}</b></div>
          </label>
        `}
      </div>
      <div class="settings-density">
        <span>参考密度</span>
        <strong>${formatNumber(reagent.density, reagent.phase === "solid" ? 2 : 3)} <small>${escapeHtml(reagent.densityUnit)}</small></strong>
      </div>
      <div class="settings-presets">
        <span>快速剂量</span>
        ${[1, 5, 20, 50].filter((value) => value <= (unit === "g" ? 50 : 1000)).map((value) => `
          <button type="button" data-dose-preset="${value}">${value} ${unit}</button>
        `).join("")}
      </div>
      <div class="settings-safety">
        <svg aria-hidden="true"><use href="#i-info"></use></svg>
        <span>虚拟教学设置，不提供现实配制或操作指导。危险试剂仍会显示安全边界。</span>
      </div>
      <div class="dialog-actions">
        <button class="dialog-secondary" type="button" id="resetReagentSetting">恢复默认</button>
        <button class="dialog-primary" type="submit">${icon("check")} 保存设置</button>
      </div>
    </form>
  `);

  const form = document.getElementById("reagentSettingsForm");
  form?.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(form);
    const dose = Number(formData.get("dose"));
    const concentration = Number(formData.get("concentration") || reagent.concentration || 0);
    if (!Number.isFinite(dose) || dose <= 0) {
      toast("请输入有效的加入量", "warning");
      return;
    }
    if (isSolution && (!Number.isFinite(concentration) || concentration <= 0)) {
      toast("请输入有效的浓度", "warning");
      return;
    }
    state.reagentSettings[reagent.id] = {
      dose,
      ...(isSolution ? { concentration } : {})
    };
    writeJson(STORAGE.reagentSettings, state.reagentSettings);
    closeDialog();
    renderShelf();
    toast(`${reagent.name}的投放设置已保存`);
  });

  form?.querySelectorAll("[data-dose-preset]").forEach((button) => {
    button.addEventListener("click", () => {
      const input = document.getElementById("settingsDose");
      if (input) input.value = button.dataset.dosePreset;
    });
  });

  document.getElementById("resetReagentSetting")?.addEventListener("click", () => {
    delete state.reagentSettings[reagent.id];
    writeJson(STORAGE.reagentSettings, state.reagentSettings);
    closeDialog();
    renderShelf();
    toast(`已恢复${reagent.name}的默认剂量`);
  });
}

function showDialog(content, kind = "default") {
  el.dialogContent.innerHTML = content;
  el.dialogLayer.hidden = false;
  el.dialogLayer.dataset.dialogKind = kind;
  el.dialogLayer.querySelector(".dialog-card")?.classList.toggle("combination-modal", kind === "combination-database");
  window.setTimeout(() => document.getElementById("dialogClose")?.focus(), 30);
}

function closeDialog() {
  if (el.dialogLayer.dataset.dialogKind === "follow") {
    state.followPromptDismissed = true;
  }
  el.dialogLayer.hidden = true;
  el.dialogContent.innerHTML = "";
  delete el.dialogLayer.dataset.dialogKind;
}

function openTips() {
  showDialog(`
    <div class="dialog-heading">
      <span class="dialog-heading-icon">${icon("hand")}</span>
      <div>
        <h2 id="dialogTitle">三步完成实验</h2>
        <p>像玩化学实验室游戏一样，直接把图标拖进场景。</p>
      </div>
    </div>
    <div class="tip-list">
      <div class="tip-row"><b>1</b><span>从下方器材架拖一个烧杯、试管或锥形瓶到桌面。</span></div>
      <div class="tip-row"><b>2</b><span>切到“试剂”，把试剂瓶图标拖进器皿。点击图标也可以加入当前器皿。</span></div>
      <div class="tip-row"><b>3</b><span>系统自动混合并检查教学规则，气泡、沉淀、颜色和结果会依次出现。</span></div>
    </div>
    <div class="dialog-copy">
      未收录的组合会明确显示“数据不足”，不会随机生成反应。所有动画都绑定到已校验的规则。
    </div>
    <div class="dialog-actions">
      <button class="dialog-primary" type="button" id="tipGotIt">开始拖拽</button>
    </div>
  `);
  document.getElementById("tipGotIt")?.addEventListener("click", closeDialog);
}

function combinationMatchesFilter(item, filterId) {
  if (filterId === "all") return true;
  if (filterId === "gas") return item.status === "gas" || item.status === "gas_precipitate";
  if (filterId === "precipitate") return item.status === "precipitate" || item.status === "gas_precipitate";
  if (filterId === "condition") return item.status === "condition" || item.status === "needs_more";
  return item.status === filterId;
}

function combinationNames(item) {
  return item.ids.map((id) => {
    const reagent = REAGENT_MAP.get(id);
    return reagent ? `${reagent.name}（${reagent.formula}）` : id;
  });
}

function refreshCombinationDatabase() {
  const root = document.getElementById("combinationDatabaseRoot");
  if (!root) return;
  const size = state.combinationSize;
  const data = getCombinationDatabase(size);
  const query = state.combinationQuery.toLowerCase().replace(/\s+/g, "");
  const filtered = data.filter((item) => {
    return combinationMatchesFilter(item, state.combinationFilter)
      && (!query || item.searchText.replace(/\s+/g, "").includes(query));
  });
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAIR_PAGE_SIZE));
  state.combinationPage = clamp(state.combinationPage, 0, pageCount - 1);
  const pageItems = filtered.slice(
    state.combinationPage * PAIR_PAGE_SIZE,
    (state.combinationPage + 1) * PAIR_PAGE_SIZE
  );

  root.querySelectorAll("[data-combination-size]").forEach((button) => {
    const active = Number(button.dataset.combinationSize) === size;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  root.querySelectorAll("[data-combination-filter]").forEach((button) => {
    const active = button.dataset.combinationFilter === state.combinationFilter;
    button.classList.toggle("is-active", active);
    button.setAttribute("aria-pressed", String(active));
  });
  const countLabel = root.querySelector("#combinationCount");
  if (countLabel) countLabel.textContent = `${filtered.length} / ${data.length}`;
  const resultRoot = root.querySelector("#combinationResults");
  if (resultRoot) {
    resultRoot.innerHTML = pageItems.length ? pageItems.map((item) => `
      <article class="combination-row status-${item.status}">
        <div class="combination-materials">
          ${combinationNames(item).map((name) => `<span>${escapeHtml(name)}</span>`).join('<i>+</i>')}
        </div>
        <span class="combination-status">${escapeHtml(item.label)}</span>
        <p>${escapeHtml(item.detail)}</p>
        ${item.equations.length ? `<code>${escapeHtml(item.equations[0])}</code>` : ""}
        ${item.conditions.length ? `<small>条件：${escapeHtml(item.conditions.join("、"))}</small>` : ""}
      </article>
    `).join("") : '<div class="combination-empty">没有符合当前筛选的组合</div>';
  }
  const pager = root.querySelector("#combinationPager");
  if (pager) {
    pager.innerHTML = `
      <button type="button" data-combination-page="${state.combinationPage - 1}" ${state.combinationPage <= 0 ? "disabled" : ""}>上一页</button>
      <span>${state.combinationPage + 1} / ${pageCount}</span>
      <button type="button" data-combination-page="${state.combinationPage + 1}" ${state.combinationPage >= pageCount - 1 ? "disabled" : ""}>下一页</button>
    `;
  }
}

function openCombinationDatabase({ reset = true } = {}) {
  if (reset) {
    state.combinationSize = 2;
    state.combinationFilter = "all";
    state.combinationQuery = "";
    state.combinationPage = 0;
  }
  showDialog(`
    <div class="combination-database" id="combinationDatabaseRoot">
      <div class="dialog-heading">
        <span class="dialog-heading-icon">${icon("table")}</span>
        <div>
          <h2 id="dialogTitle">试剂混合数据库</h2>
          <p>穷举当前全部试剂的两两与三元组合，并匹配教学规则。</p>
        </div>
      </div>
      <div class="combination-size-tabs" role="group" aria-label="组合规模">
        <button type="button" data-combination-size="2" aria-pressed="true">二元组合 · ${getCombinationDatabase(2).length}</button>
        <button type="button" data-combination-size="3" aria-pressed="false">三元组合 · ${REAGENTS.length * (REAGENTS.length - 1) * (REAGENTS.length - 2) / 6}</button>
      </div>
      <div class="combination-search">
        <label>
          ${icon("search")}
          <input type="search" id="combinationSearch" placeholder="搜索任意试剂、化学式或别名">
        </label>
        <span id="combinationCount"></span>
      </div>
      <div class="combination-filters" aria-label="结果类型">
        ${COMBINATION_FILTERS.map((filter) => `
          <button type="button" data-combination-filter="${filter.id}" aria-pressed="${filter.id === state.combinationFilter}">${filter.label}</button>
        `).join("")}
      </div>
      <div class="combination-legend">
        <span>已收录反应</span><span>物理变化</span><span>无明显变化</span><span>数据不足</span>
      </div>
      <div class="combination-results" id="combinationResults"></div>
      <div class="combination-pager" id="combinationPager"></div>
      <footer class="dialog-actions combination-footer">
        <button class="dialog-secondary" type="button" data-combination-export>导出当前规模完整 CSV</button>
        <button class="dialog-primary" type="button" data-close-modal>关闭</button>
      </footer>
    </div>
  `, "combination-database");

  const root = document.getElementById("combinationDatabaseRoot");
  root?.addEventListener("click", (event) => {
    const sizeButton = event.target.closest("[data-combination-size]");
    if (sizeButton) {
      state.combinationSize = Number(sizeButton.dataset.combinationSize);
      state.combinationFilter = "all";
      state.combinationQuery = "";
      state.combinationPage = 0;
      const search = document.getElementById("combinationSearch");
      if (search) search.value = "";
      refreshCombinationDatabase();
      return;
    }
    const filterButton = event.target.closest("[data-combination-filter]");
    if (filterButton) {
      state.combinationFilter = filterButton.dataset.combinationFilter;
      state.combinationPage = 0;
      refreshCombinationDatabase();
      return;
    }
    const pageButton = event.target.closest("[data-combination-page]");
    if (pageButton && !pageButton.disabled) {
      state.combinationPage = Math.max(0, Number(pageButton.dataset.combinationPage));
      refreshCombinationDatabase();
      return;
    }
    if (event.target.closest("[data-combination-export]")) {
      exportCombinationDatabase();
    }
  });
  root?.addEventListener("input", (event) => {
    if (event.target.id !== "combinationSearch") return;
    state.combinationQuery = event.target.value;
    state.combinationPage = 0;
    refreshCombinationDatabase();
  });
  refreshCombinationDatabase();
}

function csvCell(value) {
  return `"${String(value ?? "").replaceAll('"', '""')}"`;
}

function exportCombinationDatabase() {
  const data = getCombinationDatabase(state.combinationSize);
  const rows = [
    ["组合数量", "试剂组合", "匹配结果", "条件", "方程式", "说明"],
    ...data.map((item) => [
      String(item.size),
      combinationNames(item).join(" + "),
      item.label,
      item.conditions.join("、"),
      item.equations.join(" | "),
      item.detail
    ])
  ];
  const csv = "\ufeff" + rows.map((row) => row.map(csvCell).join(",")).join("\r\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = `化学实验室-${state.combinationSize === 2 ? "二元" : "三元"}组合数据库.csv`;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function extractFollowedFlag(response) {
  const sources = [
    response,
    response?.data,
    response?.relation,
    response?.data?.relation,
    response?.data?.relationData,
    response?.data?.data
  ].filter((item) => item && typeof item === "object");
  const keys = [
    "isFollowing",
    "following",
    "followed",
    "isFollowed",
    "isFollow",
    "is_following",
    "is_followed",
    "follow_status",
    "followStatus",
    "attention",
    "hasFollowed"
  ];
  const authorKeys = [
    "isAuthor",
    "is_author",
    "isCreator",
    "is_creator",
    "isSelfAuthor",
    "is_self_author",
    "isOwner",
    "is_owner"
  ];
  for (const source of sources) {
    for (const key of authorKeys) {
      const value = source[key];
      if (value === true || value === 1 || value === "1" || value === "true") return true;
    }
    for (const key of keys) {
      const value = source[key];
      if (typeof value === "boolean") return value;
      if (typeof value === "number") return value > 0;
      if (typeof value === "string") return ["1", "true", "yes", "followed", "following"].includes(value.toLowerCase());
    }
    if (typeof source.status === "string" && ["following", "followed"].includes(source.status.toLowerCase())) {
      return true;
    }
    if (typeof source.role === "string" && ["author", "creator", "owner"].includes(source.role.toLowerCase())) {
      return true;
    }
  }
  return false;
}

async function resolveAuthorProfile() {
  if (state.authorSpaceId) return state.authorSpaceId;
  if (!window.toy) return null;
  try {
    const response = await Promise.race([
      window.toy.getAuthorProfile(),
      new Promise((_, reject) => window.setTimeout(() => reject(new Error("author-profile-timeout")), 4200))
    ]);
    const data = response?.status === "ok" ? response.data : (response?.data || response);
    const profile = data?.author || data?.creator || data?.user || data?.profile || data;
    state.authorNickname = profile?.nickname || profile?.uname || data?.nickname || data?.uname || "化学实验室作者";
    state.authorSpaceId = String(
      profile?.mid
      || profile?.uid
      || profile?.userId
      || profile?.user_id
      || profile?.spaceId
      || profile?.space_id
      || profile?.authorId
      || profile?.author_id
      || ""
    ).trim() || null;
    return state.authorSpaceId;
  } catch (error) {
    return null;
  }
}

function refreshFollowLocks() {
  renderShelf();
  renderWorkspace();
}

async function checkFollowStatus({ showGate = false } = {}) {
  if (state.followCheckPromise) return state.followCheckPromise;
  state.followCheckPromise = (async () => {
    let followed = false;
    if (window.toy) {
      try {
        const response = await Promise.race([
          window.toy.getAuthorRelation(),
          new Promise((_, reject) => window.setTimeout(() => reject(new Error("author-relation-timeout")), 4200))
        ]);
        followed = extractFollowedFlag(response);
      } catch (error) {
        followed = false;
      }
    }
    state.followChecked = true;
    state.followVerified = followed;
    refreshFollowLocks();
    if (followed) {
      if (el.dialogLayer.dataset.dialogKind === "follow") closeDialog();
      if (state.followPromptDismissed) toast("已检测到关注，完整器材已解锁");
    } else if (showGate && !state.followPromptDismissed) {
      openFollowGate();
    }
    return followed;
  })().finally(() => {
    state.followCheckPromise = null;
  });
  return state.followCheckPromise;
}

async function navigateToAuthorSpace(statusNode = null) {
  const status = statusNode || document.getElementById("followGateStatus");
  if (!window.toy) {
    if (status) status.textContent = "本地预览无法打开 B站 作者主页，请发布后在 App 内测试。";
    return;
  }
  if (status) status.textContent = "正在打开作者主页…";
  const spaceId = await resolveAuthorProfile();
  if (!spaceId) {
    if (status) status.textContent = "暂时没有读取到作者空间标识，请稍后重试。";
    return;
  }
  try {
    await window.toy.navigate({ type: "space", id: spaceId, extra: { from: "toy_follow_gate" } });
    if (status) status.textContent = "已打开作者主页，关注后返回即可解锁。";
  } catch (error) {
    if (status) status.textContent = "无法打开作者空间，请稍后再试。";
  }
}

function openFollowGate({ lockedItem = "" } = {}) {
  if (state.followVerified) return;
  if (el.dialogLayer.dataset.dialogKind === "follow") return;
  const contextLine = lockedItem
    ? `要使用「${escapeHtml(lockedItem)}」，需要先关注作者。`
    : "关注作者后，解锁完整实验器材。";
  showDialog(`
    <div class="follow-gate">
      <div class="follow-gate-icon">${icon("lock")}</div>
      <p class="eyebrow">UNLOCK CHEM LAB</p>
      <h2 id="dialogTitle">关注作者</h2>
      <p class="follow-gate-lead">${contextLine}</p>
      <div class="follow-benefits">
        <span>✓ 烧杯与试管始终可用</span>
        <span>${icon("flask")} 关注后解锁全部器材</span>
        <span>${icon("spark")} 体验更完整的反应</span>
      </div>
      <p class="follow-gate-status" id="followGateStatus">状态会通过官方 Toy SDK 检查，不会伪造关注状态。</p>
      <div class="dialog-actions follow-actions">
        <button class="dialog-secondary" type="button" id="followLater">下次一定</button>
        <button class="dialog-primary" type="button" id="followOk">好的</button>
      </div>
    </div>
  `, "follow");
  document.getElementById("followLater")?.addEventListener("click", closeDialog);
  document.getElementById("followOk")?.addEventListener("click", () => {
    navigateToAuthorSpace(document.getElementById("followGateStatus"));
  });
  resolveAuthorProfile().then((spaceId) => {
    const status = document.getElementById("followGateStatus");
    if (!status) return;
    status.textContent = spaceId
      ? `作者：${state.authorNickname || "化学实验室作者"}。关注后返回，系统会自动重新检测。`
      : "暂时无法读取作者主页，请稍后重试。";
  });
}

async function openAuthorDialog() {
  showDialog(`
    <div class="dialog-heading">
      <span class="dialog-heading-icon">${icon("arrow")}</span>
      <div>
        <h2 id="dialogTitle">关注作者</h2>
        <p id="authorStatus">正在读取当前作品的公开作者资料…</p>
      </div>
    </div>
    <p class="dialog-copy" id="authorCopy">CHEM LAB 使用 B站 Toy 官方 SDK 打开作者主页，不伪造关注状态。</p>
    <div class="dialog-actions">
      <button class="dialog-primary" type="button" id="closeAuthor">知道了</button>
    </div>
  `);
  document.getElementById("closeAuthor")?.addEventListener("click", closeDialog);

  const status = document.getElementById("authorStatus");
  const copy = document.getElementById("authorCopy");
  const localPreview = ["localhost", "127.0.0.1"].includes(location.hostname) || location.protocol === "file:";
  if (!window.toy || localPreview) {
    status.textContent = localPreview ? "本地预览模式" : "当前不在 B站 Toy 环境";
    copy.textContent = "发布到 B站 Toy 后，这里会读取公开作者信息并显示“打开作者空间”。";
    return;
  }

  try {
    const response = await Promise.race([
      window.toy.getAuthorProfile(),
      new Promise((_, reject) => window.setTimeout(() => reject(new Error("timeout")), 4500))
    ]);
    const data = response?.status === "ok" ? response.data : (response?.data || response);
    const nickname = data?.nickname || data?.uname || "当前 Toy 作者";
    const spaceId = String(data?.mid || data?.uid || data?.userId || "").trim();
    status.textContent = nickname;
    copy.textContent = "关注状态由 B站 管理，页面只提供作者主页入口。";
    if (spaceId) {
      const actions = el.dialogContent.querySelector(".dialog-actions");
      const follow = document.createElement("button");
      follow.className = "dialog-primary";
      follow.type = "button";
      follow.textContent = "打开作者空间";
      follow.addEventListener("click", async () => {
        try {
          await window.toy.navigate({ type: "space", id: spaceId, extra: { from: "toy" } });
        } catch (error) {
          toast("暂时无法打开作者空间", "warning");
        }
      });
      actions.prepend(follow);
    }
  } catch (error) {
    status.textContent = "作者信息暂时不可用";
    copy.textContent = "请确认作品已在支持官方 Toy SDK 的 B站客户端中打开。";
  }
}

function toast(message, type = "info", duration = 2400) {
  const node = document.createElement("div");
  node.className = `toast ${type}`;
  node.textContent = message;
  el.toastRegion.append(node);
  window.setTimeout(() => {
    node.classList.add("is-leaving");
    window.setTimeout(() => node.remove(), 180);
  }, duration);
}

function bindEvents() {
  el.inventoryTrack.addEventListener("pointerdown", beginShelfDrag);
  el.inventoryTrack.addEventListener("click", (event) => {
    if (event.detail !== 0) return;
    const card = event.target.closest(".shelf-card");
    if (!card) return;
    const item = card.dataset.shelfKind === "equipment"
      ? EQUIPMENT_MAP.get(card.dataset.shelfId)
      : REAGENT_MAP.get(card.dataset.shelfId);
    if (item) activateShelfItem(card.dataset.shelfKind, item);
  });

  el.placedLayer.addEventListener("pointerdown", beginInstrumentDrag);
  el.placedLayer.addEventListener("click", handleInstrumentClick);
  el.placedLayer.addEventListener("keydown", handleInstrumentKeydown);

  window.addEventListener("pointermove", (event) => {
    moveShelfDrag(event);
    moveInstrumentDrag(event);
  });
  window.addEventListener("pointerup", (event) => {
    finishShelfDrag(event);
    finishInstrumentDrag(event);
  });
  window.addEventListener("pointercancel", (event) => {
    finishShelfDrag(event, true);
    finishInstrumentDrag(event, true);
  });

  document.querySelectorAll("[data-shelf-tab]").forEach((tab) => {
    tab.addEventListener("click", () => {
      state.shelfTab = tab.dataset.shelfTab;
      renderShelf();
    });
  });

  el.inventorySearch.addEventListener("input", (event) => {
    state.searchByTab[state.shelfTab] = event.target.value;
    renderShelf();
  });
  el.clearInventorySearch.addEventListener("click", () => {
    state.searchByTab[state.shelfTab] = "";
    renderShelf();
    el.inventorySearch.focus();
  });
  el.categoryStrip.addEventListener("click", (event) => {
    const chip = event.target.closest("[data-category-choice]");
    if (!chip) return;
    state.categoryByTab[state.shelfTab] = chip.dataset.categoryChoice;
    renderShelf();
  });

  el.inventoryTrack.addEventListener("contextmenu", (event) => {
    const card = event.target.closest(".shelf-card");
    if (!card || card.dataset.shelfKind !== "reagent") return;
    event.preventDefault();
    if (state.dragShelf) {
      window.clearTimeout(state.dragShelf.longPressTimer);
      state.dragShelf.cancelled = true;
      state.dragShelf = null;
      el.dragGhost.hidden = true;
      document.body.classList.remove("is-dragging");
      clearDropTargets();
    }
    openReagentSettings(card.dataset.shelfId);
  });

  document.querySelectorAll("[data-theme-choice]").forEach((button) => {
    button.addEventListener("click", () => applyTheme(button.dataset.themeChoice));
  });

  document.getElementById("undoButton").addEventListener("click", undo);
  document.getElementById("resetButton").addEventListener("click", resetBench);
  document.getElementById("closeResultButton").addEventListener("click", hideResult);
  document.getElementById("tipButton").addEventListener("click", openTips);
  document.getElementById("authorButton").addEventListener("click", openAuthorDialog);
  document.getElementById("reactionDbButton").addEventListener("click", () => openCombinationDatabase());
  el.soundButton.addEventListener("click", () => {
    state.soundEnabled = !state.soundEnabled;
    safeSet(STORAGE.sound, state.soundEnabled ? "1" : "0");
    renderSoundButton();
    if (state.soundEnabled) playSound("success");
    else toast("实验音效已关闭", "info", 1600);
  });
  document.getElementById("dialogClose").addEventListener("click", closeDialog);
  el.dialogLayer.addEventListener("click", (event) => {
    if (event.target === el.dialogLayer) closeDialog();
  });

  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape") {
      if (!el.dialogLayer.hidden) closeDialog();
      else if (!el.resultCard.hidden) hideResult();
    }
  });

  window.addEventListener("beforeunload", persistBench);
  document.addEventListener("visibilitychange", () => {
    if (document.visibilityState === "hidden") {
      persistBench();
    } else if (state.followChecked && !state.followVerified) {
      checkFollowStatus({ showGate: false });
    }
  });
}

function positiveNumber(...values) {
  return values
    .map((value) => Number(value))
    .find((value) => Number.isFinite(value) && value > 0) || 0;
}

function resolveLayoutViewport(containerState = null) {
  const root = document.documentElement;
  const sdkWidth = positiveNumber(containerState?.viewport?.width);
  const sdkHeight = positiveNumber(containerState?.viewport?.height);
  const documentWidth = positiveNumber(root.clientWidth, document.body?.clientWidth);
  const documentHeight = positiveNumber(root.clientHeight, document.body?.clientHeight);
  const windowWidth = positiveNumber(window.innerWidth);
  const windowHeight = positiveNumber(window.innerHeight);

  // The SDK is authoritative when present. Fall back to the smallest available
  // host measurement so mobile URL bars or an embedding page cannot create an
  // invisible outer scroll area.
  const width = sdkWidth || Math.min(...[documentWidth, windowWidth].filter(Boolean));
  const height = sdkHeight || Math.min(...[documentHeight, windowHeight].filter(Boolean));
  return {
    width: Math.max(1, Math.round(width)),
    height: Math.max(1, Math.round(height))
  };
}

function detectDeviceProfile(containerState = state.toyContainerState) {
  if (containerState?.viewport) state.toyContainerState = containerState;
  const layoutViewport = resolveLayoutViewport(containerState);
  const viewportWidth = layoutViewport.width;
  const viewportHeight = layoutViewport.height;
  const minSide = Math.min(viewportWidth, viewportHeight);
  const maxSide = Math.max(viewportWidth, viewportHeight);
  const coarsePointer = window.matchMedia?.("(pointer: coarse)").matches || navigator.maxTouchPoints > 1;
  const sdkDevice = containerState?.deviceType;
  const heightMode = viewportHeight <= 620 ? "short" : viewportHeight <= 840 ? "compact" : "regular";
  let device;

  if (sdkDevice === "phone") {
    device = "mobile";
  } else if (sdkDevice === "tablet") {
    device = "tablet";
  } else if (sdkDevice === "desktop") {
    device = "desktop";
  } else if (viewportWidth <= 767 || (viewportHeight <= 540 && viewportWidth < 1050) || (coarsePointer && minSide <= 520)) {
    device = "mobile";
  } else if (viewportWidth <= 1180 || (coarsePointer && maxSide <= 1366 && minSide <= 900)) {
    device = "tablet";
  } else {
    device = "desktop";
  }

  const orientation = containerState?.orientation === "portrait" || containerState?.orientation === "landscape"
    ? containerState.orientation
    : viewportHeight >= viewportWidth ? "portrait" : "landscape";

  const previousDevice = document.documentElement.dataset.device;
  const previousOrientation = document.documentElement.dataset.orientation;
  document.documentElement.dataset.device = device;
  document.documentElement.dataset.orientation = orientation;
  document.documentElement.dataset.height = heightMode;
  document.body.dataset.device = device;
  document.body.dataset.orientation = orientation;
  document.body.dataset.height = heightMode;
  document.documentElement.style.setProperty("--app-height", `${Math.round(viewportHeight)}px`);
  document.documentElement.style.setProperty("--app-width", `${Math.round(viewportWidth)}px`);
  const safeArea = containerState?.safeArea || {};
  document.documentElement.style.setProperty("--safe-top", `${positiveNumber(safeArea.top)}px`);
  document.documentElement.style.setProperty("--safe-right", `${positiveNumber(safeArea.right)}px`);
  document.documentElement.style.setProperty("--safe-bottom", `${positiveNumber(safeArea.bottom)}px`);
  document.documentElement.style.setProperty("--safe-left", `${positiveNumber(safeArea.left)}px`);
  state.deviceProfile = { device, orientation, width: viewportWidth, height: viewportHeight, heightMode };

  if ((previousDevice && previousDevice !== device) || (previousOrientation && previousOrientation !== orientation)) {
    window.requestAnimationFrame(() => {
      renderWorkspace();
      renderReadings();
    });
  }
  return state.deviceProfile;
}

function setupResponsiveLayout() {
  detectDeviceProfile();
  let resizeFrame = 0;
  const scheduleUpdate = () => {
    window.cancelAnimationFrame(resizeFrame);
    resizeFrame = window.requestAnimationFrame(() => detectDeviceProfile(state.toyContainerState));
  };
  const refreshToyContainerState = async () => {
    if (typeof window.toy?.getContainerState !== "function") return;
    try {
      const containerState = await window.toy.getContainerState();
      if (containerState?.viewport) detectDeviceProfile(containerState);
    } catch (error) {
      // Local preview and desktop web use viewport CSS without a host container.
    }
  };
  window.addEventListener("resize", scheduleUpdate, { passive: true });
  window.addEventListener("orientationchange", scheduleUpdate, { passive: true });
  window.visualViewport?.addEventListener("resize", scheduleUpdate, { passive: true });
  window.screen?.orientation?.addEventListener?.("change", scheduleUpdate);
  window.addEventListener("pageshow", scheduleUpdate, { passive: true });

  if (typeof ResizeObserver === "function") {
    state.layoutResizeObserver?.disconnect?.();
    state.layoutResizeObserver = new ResizeObserver(scheduleUpdate);
    state.layoutResizeObserver.observe(document.documentElement);
    if (document.body) state.layoutResizeObserver.observe(document.body);
  }

  if (window.toy?.onContainerChange) {
    try {
      const unsubscribe = window.toy.onContainerChange((containerState) => {
        if (containerState) detectDeviceProfile(containerState);
      });
      state.toyContainerUnsubscribe = typeof unsubscribe === "function" ? unsubscribe : null;
    } catch (error) {
      // Outside the B站 App, CSS viewport detection remains active.
    }
  }
  refreshToyContainerState();
  window.setTimeout(refreshToyContainerState, 350);
  document.fonts?.ready?.then(scheduleUpdate).catch(() => {});
}

function init() {
  cacheElements();
  detectDeviceProfile();
  if (!THEMES[state.theme]) state.theme = "sky";
  if (!state.reagentSettings || typeof state.reagentSettings !== "object" || Array.isArray(state.reagentSettings)) {
    state.reagentSettings = {};
  }
  loadBench();
  if (!state.selectedId || !state.instruments.some((item) => item.id === state.selectedId)) {
    state.selectedId = state.instruments.find((item) => item.container)?.id || state.instruments[0]?.id || null;
  }
  bindEvents();
  setupResponsiveLayout();
  renderTheme();
  renderSoundButton();
  renderShelf();
  renderWorkspace();
  window.setTimeout(() => checkFollowStatus({ showGate: true }), 600);
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", init, { once: true });
} else {
  init();
}
