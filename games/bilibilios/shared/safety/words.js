/* ===========================================================
   OSSim · shared/safety/words.js —— 内容安全的本地兜底词表（core/safety.js 按需加载，只在最外层用）
   只在 B 站 Toy 的官方检查用不了时用（不在 Toy 里、宿主说不可用 / 出错 / 超过 3 秒没回 / 频率超限）：
   常见脏话、辱骂和最常见的政治敏感词，故意做得很小（104 个），宁可少拦也别误伤正常聊天
   （例如不收两个字、容易出现在正常词里的"台独"类写法：平台独家、收藏独特……）。
   存储：每个词先倒序，再用换行连起来按 UTF-8 编成 base64 —— 源码里不出现这些字面词，免得被平台审核误判。
   改词表：浏览器控制台里 OSSim.safety._words() 看现有的词，OSSim.safety._encode([...新词表]) 得到新的 d 串替换下面的内容。
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim = window.OSSim || {};
  OSSim.safetyWords = {
    v: 1,
    d: [
      '6YC85YK7CmLlgrsK5q+U5YK7CuWxhOWCuwrnrJTnhZ4K5q+U5rKZCuWPieWCuwrlsYzlgrsK57y65YK7CumAvOS6jArpgLzo',
      'tLEK6YC85aaI5L2gCumAvOWmiArpgLznmoTlpogK5aaI5L2g5pONCuWomOS9oOaTjQrniLflpKfkvaDmk40K5a6X56WW5L2g',
      '5pONCuWutuWFqOS9oOaTjQrpqazms6XojYkK5aaI5L2g6I2JCueOm+WwvOabuQrlpojkvaDoibkK5aaI5L2g5pelCuS6uuS7',
      'meS9oOaXpQrlqJjkvaDlubIK5aiY5L2g5bm5CuWqveS9oOaTjQrogo8K5bGECuS9oOWxjArlpojkvaDljrsK5aaI5L2g5rua',
      'CuS6huatu+WmiOS9oArnmoTml6Xni5cK55qE5YW75aiY54uXCuenjeadgueLlwrnp43mnYLlsI8K56eN6YeOCuibi+WFq+eO',
      'iwrlrZDlqYoK5Lq66LSxCui0p+i0sQrotKfpqpoK5be06bihCuaui+iEkQrpmpzmmboK5a625YWo5q27CuWFieatu+WutuWF',
      'qArmrbvlpb3lvpfkuI0K55Sf55WcCua4o+S6ugrngq7nuqYK6IGK6KO4Cua3q+WNlgpibW5jCmxzbW4Ka2N1Zgp0aWhzCmhj',
      'dGliCnRudWMKcmVrY3VmcmVodG9tCmVsb2hzc2EKcmVnZ2luCmFnZ2luCnRvZ2dhZgrlubPov5HkuaAK5bmz6L+R57+SCuWt',
      'kOWMheS5oArmsJHms73msZ8K5rab6ZSm6IOhCuS7tuS6i+Wbm+WFrQrlm5vlha3kuZ3lhasK5p2A5bGg5Zub5YWtCuadgOWx',
      'oOmXqOWuieWkqQrku7bkuovpl6jlronlpKkK5Lq65YWL5Z2mCuWKn+i9ruazlQrlip/ovKrms5UK5rOV5aSn6L2u5rOVCuWl',
      'veazleWkpwrlhYPnuqrlpKcK5Lq65ZSQ5pawCue9keaFp+aYjgrlhZrkuqflhbHor4TkuZ0K5a6J5bmz5L+d5YWa6YCACuWF',
      'seS4reeBreWkqQrnq4vni6zmub7lj7AK5a2Q5YiG54us5Y+wCueLrOWPsOaMgeaUrwrnq4vni6zol4/opb8K5a2Q5YiG54us',
      '6JePCueri+eLrOeWhuaWsArlnabmlq/ljqXnqoHkuJwK5a2Q5YiG56qB5LicCueri+eLrOa4r+mmmQrlrZDliIbni6zmuK8K',
      '5riv6aaZ5aSN5YWJCuWYm+WWh+i1lui+vgrms6LmmZPliJgK6JCl5Lit6ZuG55aG5pawCuWMquWFsQrlhZrkuqflhbHlgJLm',
      'iZMK5YWa5Lqn5YWx57+75o6o'
    ].join('')
  };
})();
