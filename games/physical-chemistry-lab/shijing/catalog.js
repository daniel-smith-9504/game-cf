(()=>{
  const chem='https://edu.dg.gov.cn/attachment/0/404/404583/4522042.pdf#page=';
  const physics='https://edu.dg.gov.cn/attachment/0/404/404582/4522042.pdf#page=';
  const city='东莞市教育局 · 2026 年实验操作指引';
  const hunan=['湖南省教育厅 · 初中实验操作规范指南（2023版）','https://jyt.hunan.gov.cn/jyt/sjyt/jyzbc/zbczcwj/jszb/202506/t20250605_33692365.html'];
  window.labCatalog={
    filter:{type:'化学实验',name:'粗盐水过滤',factory:'makeFilter',basis:'东莞化学试题 6 涵盖溶解与过滤。练习重点是折叠滤纸、装配漏斗、用玻璃棒引流及处置滤渣。',links:[[city+'（第 3 页）',chem+'3']]},
    solution:{type:'化学实验',name:'配制盐溶液并测其密度',factory:'makeSolution',basis:'本台将盐溶液配制与密度测量合并练习，浓度和配制量为本台设定。东莞原题为 10% 氯化钠溶液。网页中的秤示数为模拟测量值。',links:[[city+'（第 4 页）',chem+'4']]},
    metals:{type:'化学实验',name:'金属与硫酸铜溶液',factory:'makeMetals',basis:'本对照实验根据义务教育化学课标中的常见金属实验设计。用锌、铁、铜分别与硫酸铜溶液对照是本网页的选材。湖南省操作指南提供的另一方案使用铁、铜、银。',links:[['教育部 · 义务教育化学课程标准','https://www.moe.gov.cn/srcsite/A26/s8001/202204/W020230605524875861384.pdf'],['湖南省教育厅 · 初中实验操作规范指南','https://jyt.hunan.gov.cn/jyt/sjyt/jyzbc/zbczcwj/jszb/202506/t20250605_33692365.html']]},
    heat:{type:'物理实验',name:'观察水沸腾',factory:'makeHeat',basis:'八年级上册物理第 59 页，图 3.3-2、3.3-3。接近 90 ℃ 后，每隔 0.5 分钟读数并绘制温度曲线。模型采用标准大气压并加快实验时间。',links:[['国家中小学智慧教育平台 · 教材原页','https://r3-ndr.ykt.cbern.com.cn/edu_product/esp/assets_document/e5618f17-c06e-4c4c-944e-0ee8ced25391.pkg/pdf.pdf']]},
    density:{type:'物理实验',name:'测量金属块的密度',factory:'makeDensity',basis:'东莞物理试题 3。用托盘天平称出金属块质量，再平视量筒，读取浸没前、后的液面，利用体积差计算密度。计算是网页拓展练习。',links:[[city+'（第 1 页）',physics+'1']]},
    reflection:{type:'物理实验',name:'探究光的反射规律',factory:'makeReflection',basis:'东莞物理试题 7 要求光屏与平面镜垂直，让光束斜射到镜面，改变入射方向，记录三组角度后归纳关系。折转光屏为网页拓展。',links:[[city+'（第 3 页）',physics+'3']]},
    ph:{type:'化学实验',name:'用试纸测定溶液的 pH',factory:'makePh',links:[['东莞市教育局 · 2025 年化学实验规范操作指引','https://edu.dg.gov.cn/attachment/0/326/326649/4359397.pdf#page=6']]},
    lever:{type:'物理实验',name:'探究杠杆的平衡条件',factory:'makeLever',links:[hunan]},
    lens:{type:'物理实验',name:'探究凸透镜成像的规律',factory:'makeLens',links:[hunan]}
  };
})();
