/* ===========================================================
   macOS 应用 · 翻译
   侧栏：翻译 / 对话 / 收藏 + 最近；工具栏：源语言、交换、目标语言
   离线翻译：7 种语言的短语表整句命中 → 否则逐词词典（以英语为中转）；中英另有更大的词表（来自 iOS 版）
   点译文里的词弹出词典释义；朗读用 window.speechSynthesis（不可用时按钮禁用）
   最近、收藏、对话记录、语言选择都持久化
   =========================================================== */
(function () {
  'use strict';
  const OSSim = window.OSSim;
  const NS = OSSim.ns.macos;
  const { esc } = OSSim.u;

  const LANGS = ['zh', 'en', 'ja', 'ko', 'fr', 'de', 'es'];
  const LN = { zh: '中文（普通话）', en: '英语', ja: '日语', ko: '韩语', fr: '法语', de: '德语', es: '西班牙语', auto: '检测语言' };
  const VOICE = { zh: 'zh-CN', en: 'en-US', ja: 'ja-JP', ko: 'ko-KR', fr: 'fr-FR', de: 'de-DE', es: 'es-ES' };
  const COL = { zh: 0, en: 1, ja: 2, ko: 3, fr: 4, de: 5, es: 6 };

  /* ---------- 整句短语（zh | en | ja | ko | fr | de | es） ---------- */
  const PH = `你好|Hello|こんにちは|안녕하세요|Bonjour|Hallo|Hola
谢谢|Thank you|ありがとう|감사합니다|Merci|Danke|Gracias
非常感谢|Thank you very much|どうもありがとうございます|정말 감사합니다|Merci beaucoup|Vielen Dank|Muchas gracias
不客气|You're welcome|どういたしまして|천만에요|De rien|Gern geschehen|De nada
早上好|Good morning|おはようございます|좋은 아침입니다|Bonjour|Guten Morgen|Buenos días
晚上好|Good evening|こんばんは|좋은 저녁입니다|Bonsoir|Guten Abend|Buenas tardes
晚安|Good night|おやすみなさい|안녕히 주무세요|Bonne nuit|Gute Nacht|Buenas noches
再见|Goodbye|さようなら|안녕히 가세요|Au revoir|Auf Wiedersehen|Adiós
对不起|I'm sorry|ごめんなさい|죄송합니다|Je suis désolé|Es tut mir leid|Lo siento
没关系|It's okay|大丈夫です|괜찮아요|Ce n'est pas grave|Schon gut|No pasa nada
请问洗手间在哪里|Excuse me, where is the restroom?|すみません、お手洗いはどこですか？|실례지만 화장실이 어디예요?|Excusez-moi, où sont les toilettes ?|Entschuldigung, wo ist die Toilette?|Disculpe, ¿dónde está el baño?
多少钱|How much is it?|いくらですか？|얼마예요?|C'est combien ?|Wie viel kostet das?|¿Cuánto cuesta?
我想要一杯咖啡|I'd like a cup of coffee|コーヒーを一杯ください|커피 한 잔 주세요|Je voudrais un café|Ich hätte gern einen Kaffee|Quisiera un café
请给我一杯水|Could I have a glass of water, please?|お水を一杯ください|물 한 잔 주세요|Un verre d'eau, s'il vous plaît|Ein Glas Wasser, bitte|Un vaso de agua, por favor
今天天气很好|The weather is nice today|今日はいい天気ですね|오늘 날씨가 좋네요|Il fait beau aujourd'hui|Heute ist schönes Wetter|Hoy hace buen tiempo
今天天气怎么样|How's the weather today?|今日の天気はどうですか？|오늘 날씨 어때요?|Quel temps fait-il aujourd'hui ?|Wie ist das Wetter heute?|¿Qué tiempo hace hoy?
我听不懂|I don't understand|わかりません|이해가 안 돼요|Je ne comprends pas|Ich verstehe nicht|No entiendo
你会说英语吗|Do you speak English?|英語を話せますか？|영어 할 줄 아세요?|Parlez-vous anglais ?|Sprechen Sie Englisch?|¿Habla inglés?
你会说中文吗|Do you speak Chinese?|中国語を話せますか？|중국어 할 줄 아세요?|Parlez-vous chinois ?|Sprechen Sie Chinesisch?|¿Habla chino?
请再说一遍|Could you say that again?|もう一度言ってください|다시 한번 말씀해 주세요|Pouvez-vous répéter ?|Können Sie das wiederholen?|¿Puede repetirlo?
请说慢一点|Please speak more slowly|もう少しゆっくり話してください|좀 천천히 말씀해 주세요|Parlez plus lentement, s'il vous plaît|Bitte sprechen Sie langsamer|Hable más despacio, por favor
我迷路了|I'm lost|道に迷いました|길을 잃었어요|Je suis perdu|Ich habe mich verlaufen|Estoy perdido
最近的地铁站在哪里|Where is the nearest subway station?|一番近い地下鉄の駅はどこですか？|가장 가까운 지하철역이 어디예요?|Où est la station de métro la plus proche ?|Wo ist die nächste U-Bahn-Station?|¿Dónde está la estación de metro más cercana?
请问附近有地铁站吗|Excuse me, is there a subway station nearby?|すみません、近くに地下鉄の駅はありますか？|실례지만 근처에 지하철역이 있나요?|Excusez-moi, y a-t-il une station de métro près d'ici ?|Entschuldigung, gibt es hier in der Nähe eine U-Bahn-Station?|Disculpe, ¿hay una estación de metro cerca?
有的，步行大约五分钟|Yes, it's about a five-minute walk|はい、歩いて五分くらいです|네, 걸어서 5분 정도예요|Oui, c'est à environ cinq minutes à pied|Ja, etwa fünf Minuten zu Fuß|Sí, está a unos cinco minutos a pie
往前走，然后左转|Go straight ahead, then turn left|まっすぐ行って、左に曲がってください|앞으로 가다가 왼쪽으로 도세요|Allez tout droit, puis tournez à gauche|Gehen Sie geradeaus und dann links|Siga recto y luego gire a la izquierda
我对花生过敏|I'm allergic to peanuts|ピーナッツアレルギーがあります|저는 땅콩 알레르기가 있어요|Je suis allergique aux cacahuètes|Ich bin allergisch gegen Erdnüsse|Soy alérgico a los cacahuetes
请结账|Check, please|お会計をお願いします|계산서 주세요|L'addition, s'il vous plaît|Die Rechnung, bitte|La cuenta, por favor
很高兴认识你|Nice to meet you|はじめまして|만나서 반갑습니다|Enchanté|Freut mich|Mucho gusto
我来自中国|I'm from China|中国から来ました|저는 중국에서 왔어요|Je viens de Chine|Ich komme aus China|Soy de China
生日快乐|Happy birthday|お誕生日おめでとう|생일 축하해요|Joyeux anniversaire|Alles Gute zum Geburtstag|Feliz cumpleaños
新年快乐|Happy New Year|明けましておめでとう|새해 복 많이 받으세요|Bonne année|Frohes neues Jahr|Feliz año nuevo
好久不见|Long time no see|お久しぶりです|오랜만이에요|Ça fait longtemps|Lange nicht gesehen|Cuánto tiempo sin verte
现在几点了|What time is it now?|今何時ですか？|지금 몇 시예요?|Quelle heure est-il ?|Wie spät ist es?|¿Qué hora es?
附近有餐厅吗|Is there a restaurant nearby?|近くにレストランはありますか？|근처에 식당이 있나요?|Y a-t-il un restaurant près d'ici ?|Gibt es hier in der Nähe ein Restaurant?|¿Hay un restaurante cerca?
我需要帮助|I need help|助けが必要です|도움이 필요해요|J'ai besoin d'aide|Ich brauche Hilfe|Necesito ayuda
请叫救护车|Please call an ambulance|救急車を呼んでください|구급차를 불러 주세요|Appelez une ambulance, s'il vous plaît|Bitte rufen Sie einen Krankenwagen|Llame a una ambulancia, por favor
我要去机场|I need to go to the airport|空港に行きたいです|공항에 가야 해요|Je dois aller à l'aéroport|Ich muss zum Flughafen|Tengo que ir al aeropuerto
可以刷卡吗|Can I pay by card?|カードで払えますか？|카드로 결제할 수 있나요?|Je peux payer par carte ?|Kann ich mit Karte zahlen?|¿Puedo pagar con tarjeta?
有无线网络吗|Is there Wi-Fi here?|Wi-Fiはありますか？|와이파이 있나요?|Il y a du Wi-Fi ici ?|Gibt es hier WLAN?|¿Hay wifi aquí?
太贵了|It's too expensive|高すぎます|너무 비싸요|C'est trop cher|Das ist zu teuer|Es demasiado caro
很好吃|It's delicious|とてもおいしいです|정말 맛있어요|C'est délicieux|Das ist lecker|Está delicioso
我爱你|I love you|愛してる|사랑해요|Je t'aime|Ich liebe dich|Te quiero
你叫什么名字|What's your name?|お名前は何ですか？|이름이 뭐예요?|Comment vous appelez-vous ?|Wie heißen Sie?|¿Cómo se llama?
你好吗|How are you?|お元気ですか？|잘 지내세요?|Comment allez-vous ?|Wie geht es Ihnen?|¿Cómo está?
我很好|I'm fine|元気です|잘 지내요|Je vais bien|Mir geht es gut|Estoy bien
祝你好运|Good luck|頑張ってください|행운을 빌어요|Bonne chance|Viel Glück|Buena suerte
周末愉快|Have a nice weekend|よい週末を|좋은 주말 보내세요|Bon week-end|Schönes Wochenende|Buen fin de semana
一路平安|Have a safe trip|気をつけて|안전한 여행 되세요|Bon voyage|Gute Reise|Buen viaje
欢迎|Welcome|ようこそ|환영합니다|Bienvenue|Willkommen|Bienvenido
非常感谢你的帮助|Thank you so much for your help|助けてくれて本当にありがとう|도와주셔서 정말 감사합니다|Merci beaucoup pour votre aide|Vielen Dank für Ihre Hilfe|Muchas gracias por su ayuda
我们一起吃午饭吧|Let's have lunch together|一緒にお昼ご飯を食べましょう|같이 점심 먹어요|Déjeunons ensemble|Lass uns zusammen zu Mittag essen|Comamos juntos
祝你玩得开心|Have fun|楽しんでね|즐거운 시간 보내세요|Amuse-toi bien|Viel Spaß|Que te diviertas`.split('\n').map(l => l.split('|'));

  /* ---------- 多语词典（en | zh | ja | ko | fr | de | es），英语作为中转概念 ---------- */
  const WD = `I|我|私|나|je|ich|yo
you|你|あなた|당신|tu|du|tú
he|他|彼|그|il|er|él
she|她|彼女|그녀|elle|sie|ella
we|我们|私たち|우리|nous|wir|nosotros
they|他们|彼ら|그들|ils|sie|ellos
is|是|です|이다|est|ist|es
not|不|ない|안|pas|nicht|no
have|有|ある|있다|avoir|haben|tener
like|喜欢|好き|좋아하다|aimer|mögen|gustar
love|爱|愛|사랑|amour|Liebe|amor
want|想要|欲しい|원하다|vouloir|wollen|querer
go|去|行く|가다|aller|gehen|ir
come|来|来る|오다|venir|kommen|venir
eat|吃|食べる|먹다|manger|essen|comer
drink|喝|飲む|마시다|boire|trinken|beber
see|看|見る|보다|voir|sehen|ver
speak|说|話す|말하다|parler|sprechen|hablar
buy|买|買う|사다|acheter|kaufen|comprar
study|学习|勉強|공부|étudier|lernen|estudiar
work|工作|仕事|일|travail|Arbeit|trabajo
sleep|睡觉|寝る|자다|dormir|schlafen|dormir
today|今天|今日|오늘|aujourd'hui|heute|hoy
tomorrow|明天|明日|내일|demain|morgen|mañana
yesterday|昨天|昨日|어제|hier|gestern|ayer
now|现在|今|지금|maintenant|jetzt|ahora
morning|早上|朝|아침|matin|Morgen|mañana
evening|晚上|夜|저녁|soir|Abend|noche
weekend|周末|週末|주말|week-end|Wochenende|fin de semana
time|时间|時間|시간|temps|Zeit|tiempo
weather|天气|天気|날씨|météo|Wetter|clima
friend|朋友|友達|친구|ami|Freund|amigo
home|家|家|집|maison|Zuhause|casa
family|家人|家族|가족|famille|Familie|familia
mom|妈妈|お母さん|엄마|maman|Mama|mamá
dad|爸爸|お父さん|아빠|papa|Papa|papá
school|学校|学校|학교|école|Schule|escuela
company|公司|会社|회사|entreprise|Firma|empresa
hospital|医院|病院|병원|hôpital|Krankenhaus|hospital
store|商店|店|가게|magasin|Geschäft|tienda
park|公园|公園|공원|parc|Park|parque
airport|机场|空港|공항|aéroport|Flughafen|aeropuerto
hotel|酒店|ホテル|호텔|hôtel|Hotel|hotel
restaurant|餐厅|レストラン|식당|restaurant|Restaurant|restaurante
coffee|咖啡|コーヒー|커피|café|Kaffee|café
tea|茶|お茶|차|thé|Tee|té
water|水|水|물|eau|Wasser|agua
rice|米饭|ご飯|밥|riz|Reis|arroz
apple|苹果|りんご|사과|pomme|Apfel|manzana
book|书|本|책|livre|Buch|libro
movie|电影|映画|영화|film|Film|película
music|音乐|音楽|음악|musique|Musik|música
phone|手机|携帯|휴대폰|téléphone|Handy|teléfono
computer|电脑|パソコン|컴퓨터|ordinateur|Computer|ordenador
photo|照片|写真|사진|photo|Foto|foto
cat|猫|猫|고양이|chat|Katze|gato
dog|狗|犬|개|chien|Hund|perro
car|车|車|자동차|voiture|Auto|coche
subway|地铁|地下鉄|지하철|métro|U-Bahn|metro
ticket|票|切符|표|billet|Fahrkarte|billete
money|钱|お金|돈|argent|Geld|dinero
big|大|大きい|큰|grand|groß|grande
small|小|小さい|작은|petit|klein|pequeño
new|新|新しい|새로운|nouveau|neu|nuevo
old|旧|古い|오래된|vieux|alt|viejo
hot|热|暑い|더운|chaud|heiß|caliente
cold|冷|寒い|추운|froid|kalt|frío
good|好|いい|좋은|bon|gut|bueno
beautiful|漂亮|きれい|아름다운|beau|schön|bonito
happy|开心|嬉しい|행복한|heureux|glücklich|feliz
tired|累|疲れた|피곤한|fatigué|müde|cansado
hungry|饿|お腹が空いた|배고픈|affamé|hungrig|hambriento
expensive|贵|高い|비싼|cher|teuer|caro
cheap|便宜|安い|싼|bon marché|billig|barato
delicious|好吃|おいしい|맛있는|délicieux|lecker|delicioso
very|很|とても|아주|très|sehr|muy
and|和|と|그리고|et|und|y
where|哪里|どこ|어디|où|wo|dónde
what|什么|何|무엇|quoi|was|qué
who|谁|誰|누구|qui|wer|quién
why|为什么|なぜ|왜|pourquoi|warum|por qué
how|怎么|どう|어떻게|comment|wie|cómo
please|请|ください|주세요|s'il vous plaît|bitte|por favor
thanks|谢谢|ありがとう|고마워요|merci|danke|gracias
hello|你好|こんにちは|안녕|bonjour|hallo|hola
yes|是的|はい|네|oui|ja|sí
no|不是|いいえ|아니요|non|nein|no
one|一|一|하나|un|eins|uno
two|二|二|둘|deux|zwei|dos
three|三|三|셋|trois|drei|tres
day|天|日|날|jour|Tag|día
year|年|年|년|an|Jahr|año
city|城市|都市|도시|ville|Stadt|ciudad
train|火车|電車|기차|train|Zug|tren
room|房间|部屋|방|chambre|Zimmer|habitación
travel|旅行|旅行|여행|voyage|Reise|viaje
sun|太阳|太陽|태양|soleil|Sonne|sol
rain|雨|雨|비|pluie|Regen|lluvia
snow|雪|雪|눈|neige|Schnee|nieve
flower|花|花|꽃|fleur|Blume|flor
tree|树|木|나무|arbre|Baum|árbol
sea|海|海|바다|mer|Meer|mar
mountain|山|山|산|montagne|Berg|montaña
China|中国|中国|중국|Chine|China|China
Chinese|中文|中国語|중국어|chinois|Chinesisch|chino
English|英语|英語|영어|anglais|Englisch|inglés
lunch|午饭|昼ご飯|점심|déjeuner|Mittagessen|almuerzo
dinner|晚饭|晩ご飯|저녁 식사|dîner|Abendessen|cena
cake|蛋糕|ケーキ|케이크|gâteau|Kuchen|pastel
together|一起|一緒に|같이|ensemble|zusammen|juntos
also|也|も|도|aussi|auch|también
this|这个|これ|이것|ce|dies|esto
that|那个|それ|그것|cela|das|eso
can|可以|できる|할 수 있다|pouvoir|können|poder`.split('\n').map(l => l.split('|'));

  /* ---------- 中英大词表（来自 iOS 版） ---------- */
  const WZ = ('我 I|你 you|您 you|他 he|她 she|它 it|我们 we|你们 you|他们 they|是 is|不 not|没有 don\'t have|有 have|的 |很 very|非常 very|好 good|喜欢 like|爱 love|想 want to|要 want|去 go to|来 come|' +
    '吃 eat|喝 drink|看 look at|听 listen to|说 speak|买 buy|卖 sell|做 do|学习 study|工作 work|睡觉 sleep|跑步 run|走 walk|玩 play|写 write|读 read|知道 know|认识 know|觉得 think|帮助 help|等 wait|' +
    '今天 today|明天 tomorrow|昨天 yesterday|现在 now|早上 morning|晚上 evening|周末 weekend|时间 time|天气 weather|朋友 friend|家 home|家人 family|妈妈 mom|爸爸 dad|学校 school|公司 company|' +
    '医院 hospital|商店 store|超市 supermarket|公园 park|机场 airport|酒店 hotel|餐厅 restaurant|咖啡 coffee|茶 tea|水 water|米饭 rice|面条 noodles|苹果 apple|书 book|电影 movie|音乐 music|' +
    '手机 phone|电脑 computer|照片 photo|猫 cat|狗 dog|车 car|地铁 subway|票 ticket|钱 money|大 big|小 small|多 many|少 few|新 new|旧 old|热 hot|冷 cold|快 fast|慢 slow|漂亮 beautiful|' +
    '开心 happy|累 tired|饿 hungry|贵 expensive|便宜 cheap|一起 together|和 and|在 at|哪里 where|什么 what|谁 who|为什么 why|怎么 how|吗 |了 |呢 |吧 |个 |一 one|二 two|两 two|三 three|四 four|' +
    '五 five|六 six|七 seven|八 eight|九 nine|十 ten|杯 cup of|天 day|年 year|月 month|中国 China|中文 Chinese|英语 English|上海 Shanghai|北京 Beijing|成都 Chengdu|下雨 rain|雨 rain|雪 snow|' +
    '太阳 sun|山 mountain|海 sea|花 flower|树 tree|这 this|那 that|这个 this|那个 that|也 also|还 still|都 all|已经 already|可以 can|会 can|能 can|应该 should|请 please|再 again|最 most|真 really|太 too|' +
    '城市 city|路 road|火车 train|房间 room|午饭 lunch|晚饭 dinner|早饭 breakfast|蛋糕 cake|好吃 delicious|聊天 chat|旅行 travel|散步 take a walk|下午 afternoon|上班 go to work|回家 go home').split('|');
  const WE = ('i 我|you 你|he 他|she 她|it 它|we 我们|they 他们|am 是|is 是|are 是|was 是|were 是|be 是|not 不|have 有|has 有|like 喜欢|love 爱|want 想要|go 去|going 去|went 去了|come 来|eat 吃|' +
    'drink 喝|see 看见|look 看|watch 看|listen 听|speak 说|say 说|buy 买|do 做|study 学习|learn 学习|work 工作|sleep 睡觉|run 跑步|walk 散步|play 玩|read 读|write 写|know 知道|think 认为|help 帮助|need 需要|' +
    'today 今天|tomorrow 明天|yesterday 昨天|now 现在|morning 早上|evening 晚上|night 夜晚|weekend 周末|time 时间|weather 天气|friend 朋友|friends 朋友们|home 家|family 家人|school 学校|company 公司|' +
    'hospital 医院|store 商店|shop 商店|park 公园|airport 机场|hotel 酒店|restaurant 餐厅|coffee 咖啡|tea 茶|water 水|rice 米饭|apple 苹果|book 书|books 书|movie 电影|music 音乐|phone 手机|' +
    'computer 电脑|photo 照片|cat 猫|dog 狗|car 汽车|subway 地铁|ticket 票|money 钱|big 大|small 小|new 新|old 旧|hot 热|cold 冷|fast 快|slow 慢|beautiful 美丽|happy 开心|tired 累|hungry 饿|' +
    'good 好|great 很棒|nice 不错|bad 坏|very 很|and 和|with 和|in 在|at 在|on 在|to 到|from 从|of 的|the |a 一个|an 一个|this 这个|that 那个|where 哪里|what 什么|who 谁|why 为什么|how 怎么|' +
    'please 请|thank 谢谢|thanks 谢谢|yes 是的|no 不|can 可以|will 会|my 我的|your 你的|me 我|us 我们|our 我们的|sun 太阳|rain 雨|snow 雪|mountain 山|sea 大海|flower 花|tree 树|city 城市|' +
    'street 街道|train 火车|bus 公交车|station 车站|room 房间|day 天|year 年|one 一|two 二|three 三|hello 你好|hi 嗨|bye 再见|sorry 对不起|welcome 欢迎|china 中国|chinese 中文|english 英语|' +
    "it's 这是|i'm 我是|don't 不|food 食物|delicious 好吃|cheap 便宜|expensive 贵|open 开|close 关|lost 迷路|much 多|many 许多|all 所有|together 一起|also 也|again 再|here 这里|there 那里|" +
    'lunch 午饭|dinner 晚饭|breakfast 早饭|cake 蛋糕|travel 旅行|today\'s 今天的|let\'s 我们一起|let 让|nearby 附近|near 附近|walk 步行|minutes 分钟|left 左|right 右|straight 直').split('|');

  /* ---------- 索引 ---------- */
  const norm = s => String(s).toLowerCase().replace(/[\s，。！？、,.!?；;：:“”"'‘’¿¡]/g, '');
  const PIDX = {};
  LANGS.forEach(l => { PIDX[l] = {}; PH.forEach((r, i) => { const k = norm(r[COL[l]]); if (!(k in PIDX[l])) PIDX[l][k] = i; }); });
  const WCOL = { en: 0, zh: 1, ja: 2, ko: 3, fr: 4, de: 5, es: 6 };
  const CONCEPT = {}, W = {};
  LANGS.forEach(l => { W[l] = {}; });
  WD.forEach(r => { const c = r[0].toLowerCase(); CONCEPT[c] = r; LANGS.forEach(l => { const w = r[WCOL[l]].toLowerCase(); if (!(w in W[l])) W[l][w] = c; }); });
  const ZH2EN = {}, EN2ZH = {};
  WZ.forEach(w => { const i = w.indexOf(' '); ZH2EN[w.slice(0, i)] = w.slice(i + 1); });
  WE.forEach(w => { const i = w.indexOf(' '); EN2ZH[w.slice(0, i)] = w.slice(i + 1); });
  const JA_PART = ['から', 'まで', 'ます', 'は', 'が', 'を', 'に', 'で', 'の', 'も', 'と', 'か', 'ね', 'よ', 'へ'];
  const ARTS = { fr: ['le', 'la', 'les', 'un', 'une', 'des', 'de', 'du'], de: ['der', 'die', 'das', 'ein', 'eine', 'den', 'dem', 'einen'], es: ['el', 'la', 'los', 'las', 'un', 'una', 'de', 'del'], en: ['the', 'a', 'an'], ko: [] };
  const PUNCT = /^[，。！？、；：,.!?;:¿¡\n]+$/;

  function detect(t) {
    if (/[぀-ヿ]/.test(t)) return 'ja';
    if (/[가-힯]/.test(t)) return 'ko';
    if (/[一-鿿]/.test(t)) return 'zh';
    for (const l of ['en', 'fr', 'de', 'es']) if (PIDX[l][norm(t)] != null) return l;
    const s = t.toLowerCase();
    if (/[ñ¿¡]/.test(s)) return 'es';
    if (/[äöüß]/.test(s)) return 'de';
    if (/[çàèùâêîôûœ]/.test(s)) return 'fr';
    const words = s.match(/[a-zà-ÿ']+/g) || [];
    let best = 'en', bs = 0;
    ['en', 'fr', 'de', 'es'].forEach(l => { let n = 0; words.forEach(w => { if (W[l][w] != null || ARTS[l].includes(w) || (l === 'en' && EN2ZH[w] != null)) n++; }); if (n > bs) { bs = n; best = l; } });
    return best;
  }
  /* 切词：中日文按词典最长匹配；其余按空格（含最多 3 个词的多词词条） */
  function tokens(text, l) {
    const out = [];
    if (l === 'zh' || l === 'ja') {
      const maxL = l === 'zh' ? 4 : 6;
      for (let i = 0; i < text.length;) {
        const ch = text[i];
        if (/\s/.test(ch)) { i++; continue; }
        if (PUNCT.test(ch)) { out.push({ s: ch, p: true }); i++; continue; }
        if (/[A-Za-z0-9]/.test(ch)) { let j = i; while (j < text.length && /[A-Za-zÀ-ÿ0-9.'\- ]/.test(text[j])) j++; out.push({ s: text.slice(i, j).trim(), num: true }); i = j; continue; }
        let hit = null;
        for (let L = maxL; L >= 1 && !hit; L--) {
          const w = text.substr(i, L); if (w.length < L) continue;
          if (l === 'zh' && ZH2EN[w] != null) hit = { s: w, en: ZH2EN[w], c: W.zh[w] || (CONCEPT[ZH2EN[w].toLowerCase()] ? ZH2EN[w].toLowerCase() : null) };
          else if (W[l][w] != null) hit = { s: w, c: W[l][w] };
          else if (l === 'ja' && JA_PART.includes(w)) hit = { s: w, skip: true };
        }
        if (hit) { out.push(hit); i += hit.s.length; continue; }
        const last = out[out.length - 1];
        if (last && last.unk) last.s += ch; else out.push({ s: ch, unk: true });
        i++;
      }
      return out;
    }
    const parts = text.match(/[^\s,.!?;:¿¡，。！？]+|[,.!?;:¿¡，。！？]+/g) || [];
    for (let i = 0; i < parts.length;) {
      const p = parts[i];
      if (PUNCT.test(p)) { out.push({ s: p, p: true }); i++; continue; }
      if (/^\d/.test(p)) { out.push({ s: p, num: true }); i++; continue; }
      let hit = null;
      for (let n = Math.min(3, parts.length - i); n >= 1 && !hit; n--) {
        const raw = parts.slice(i, i + n).join(' ');
        let w = raw.toLowerCase();
        if (n === 1 && (l === 'fr' || l === 'es')) w = w.replace(/^[ldjmnst]'/, '');
        if (l === 'en') {
          if (n === 1 && ARTS.en.includes(w)) hit = { s: raw, skip: true, en: w };
          else if (CONCEPT[w] || EN2ZH[w] != null) hit = { s: raw, c: CONCEPT[w] ? w : null, en: w };
          else if (n === 1 && CONCEPT[w.replace(/s$/, '')]) hit = { s: raw, c: w.replace(/s$/, ''), en: w };
        } else if (l === 'ko') {
          let c = W.ko[w] != null ? W.ko[w] : null;
          if (c == null && n === 1) for (let L = w.length - 1; L >= 1 && c == null; L--) if (W.ko[w.slice(0, L)] != null) c = W.ko[w.slice(0, L)];
          if (c != null) hit = { s: raw, c };
        } else {
          if (W[l][w] != null) hit = { s: raw, c: W[l][w] };
          else if (n === 1 && W[l][w.replace(/s$/, '')] != null) hit = { s: raw, c: W[l][w.replace(/s$/, '')] };
          else if (n === 1 && ARTS[l].includes(w)) hit = { s: raw, skip: true };
        }
        if (hit) i += n;
      }
      if (hit) { out.push(hit); continue; }
      out.push({ s: p, unk: true }); i++;
    }
    return out;
  }
  const P2CJK = { ',': '，', '.': '。', '!': '！', '?': '？', ';': '；', ':': '：', '¿': '', '¡': '' };
  const P2LAT = { '，': ',', '。': '.', '！': '!', '？': '?', '、': ',', '；': ';', '：': ':' };
  const punctFor = (p, to) => (to === 'zh' || to === 'ja') ? p.split('').map(c => P2CJK[c] != null ? P2CJK[c] : c).join('') : p.split('').map(c => P2LAT[c] || c).join('');
  function wordFor(c, to) {
    if (!c) return null;
    const r = CONCEPT[c];
    if (to === 'zh') return r ? r[1] : (EN2ZH[c] != null ? EN2ZH[c] : null);
    if (to === 'en') return r ? r[0] : c;
    return r ? r[WCOL[to]] : null;
  }
  function phraseSegs(str, to) {
    return tokens(str, to).map(t => t.p ? { w: t.s, p: true } : { w: t.s, c: t.c || null });
  }
  /* 翻译 → { segs:[{w, c, p, unk}], out, partial, from } */
  function translate(text, from, to) {
    const t = String(text || '').trim();
    if (!t) return { out: '', segs: [], partial: false, from: from === 'auto' ? null : from };
    if (from === 'auto') from = detect(t);
    if (from === to) return { out: t, segs: phraseSegs(t, to), partial: false, from };
    const pi = PIDX[from][norm(t)];
    if (pi != null) { const s = phraseSegs(PH[pi][COL[to]], to); return { out: PH[pi][COL[to]], segs: s, partial: false, from }; }
    const segs = []; let partial = false;
    t.split(/([，。！？、；：,.!?;:\n]+)/).forEach(pc => {
      if (!pc || !pc.trim()) return;
      if (PUNCT.test(pc)) { segs.push({ w: punctFor(pc, to), p: true }); return; }
      const pj = PIDX[from][norm(pc)];
      if (pj != null) { phraseSegs(PH[pj][COL[to]].replace(/[.?!。？！]$/, ''), to).forEach(x => segs.push(x)); return; }
      tokens(pc, from).forEach(tok => {
        if (tok.p) { segs.push({ w: punctFor(tok.s, to), p: true }); return; }
        if (tok.skip || tok.en === '') return;
        if (tok.num) { segs.push({ w: tok.s }); return; }
        if (tok.unk) { segs.push({ w: tok.s, unk: true }); partial = true; return; }
        let w = null;
        if (from === 'zh' && to === 'en' && tok.en) w = tok.en;
        else if (from === 'en' && to === 'zh' && tok.en && EN2ZH[tok.en] != null) w = EN2ZH[tok.en];
        else w = wordFor(tok.c || (tok.en ? tok.en.toLowerCase() : null), to);
        if (w === '') return;
        if (w == null) { segs.push({ w: tok.s, unk: true }); partial = true; return; }
        segs.push({ w, c: tok.c || null });
      });
    });
    return { out: layout(segs, to).map(x => x.pre + x.w).join(''), segs, partial, from };
  }
  /* 排版：中日文不加空格；其余词间加空格、句首大写 */
  function layout(segs, to) {
    const cjk = to === 'zh' || to === 'ja';
    let start = true, prev = null;
    return segs.map(x => {
      let pre = '', w = x.w;
      if (x.p) { start = /[.!?。！？]/.test(w); prev = x; return { pre, w: cjk ? w : w.trim(), c: null, p: true }; }
      if (!cjk && prev) pre = ' ';
      if (!cjk && start && /^[a-zà-ÿ]/.test(w)) w = w[0].toUpperCase() + w.slice(1);
      start = false; prev = x;
      return { pre, w, c: x.c, unk: x.unk };
    });
  }
  const conceptRow = c => CONCEPT[c] || null;

  /* ---------- 图标 ---------- */
  const Lp = (d, w) => '<path d="' + d + '" fill="none" stroke="currentColor" stroke-width="' + (w || 1.7) + '" stroke-linecap="round" stroke-linejoin="round"/>';
  const GL = {
    swap: Lp('M4 8h15M15 4l4 4-4 4M20 16H5M9 12l-4 4 4 4', 1.8),
    speaker: Lp('M4 9.6h3.2L12 5.6v12.8l-4.8-4H4ZM15.4 9a4 4 0 0 1 0 6M18 6.6a7.4 7.4 0 0 1 0 10.8', 1.7),
    copy: '<rect x="8" y="8" width="12" height="12.4" rx="2.4" fill="none" stroke="currentColor" stroke-width="1.7"/>' + Lp('M16 5.6V5a1.6 1.6 0 0 0-1.6-1.6H5.6A1.6 1.6 0 0 0 4 5v8.8A1.6 1.6 0 0 0 5.6 15.4H6', 1.7),
    star: Lp('M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z', 1.6),
    starf: '<path d="M12 3.2l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 17l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8Z" fill="currentColor" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round"/>',
    xmark: Lp('M7 7l10 10M17 7 7 17', 1.9),
    translate: Lp('M3.6 5.4h9.4M8.3 3.4v2M11 5.4c-.8 3.6-3.4 6.6-6.8 8.2M6.4 8.6c1.2 2 2.8 3.4 4.8 4.4M13.4 20.6l3.6-8.8 3.6 8.8M14.6 17.8h4.8', 1.6),
    bubbles: Lp('M4 5.4h10a2 2 0 0 1 2 2v5a2 2 0 0 1-2 2H9l-3.4 2.8V14.4H4a2 2 0 0 1-2-2v-5a2 2 0 0 1 2-2ZM18.2 9.6H20a2 2 0 0 1 2 2v4.6a2 2 0 0 1-2 2h-1v2.4l-3-2.4h-3.4', 1.6),
    clock: '<circle cx="12" cy="12" r="8.4" fill="none" stroke="currentColor" stroke-width="1.6"/>' + Lp('M12 7.6V12l3 1.8', 1.6),
    send: '<path d="M12 4.4 5.6 11h4v8.6h4.8V11h4Z" fill="currentColor"/>',
    book: Lp('M12 6.6c-2-1.6-4.8-2-8-1.6v13c3.2-.4 6 0 8 1.6 2-1.6 4.8-2 8-1.6V5c-3.2-.4-6 0-8 1.6ZM12 6.6v13', 1.6)
  };
  const g = (n, s) => '<svg width="' + (s || 16) + '" height="' + (s || 16) + '" viewBox="0 0 24 24">' + (GL[n] || '') + '</svg>';
  const CAN_SPEAK = typeof window.speechSynthesis !== 'undefined' && typeof window.SpeechSynthesisUtterance !== 'undefined';
  function editMenu(S, extra) {
    const m = S.stdEditMenu(extra);
    m.items = m.items.filter(it => !(it && ['自动填充', '开始听写…', '表情与符号'].includes(it.label)));
    while (m.items.length && m.items[m.items.length - 1] === '-') m.items.pop();
    return m;
  }
  const langOpts = auto => (auto ? [{ v: 'auto', label: LN.auto }] : []).concat(LANGS.map(l => ({ v: l, label: LN[l] })));
  const VIEWS = [['tr', '翻译', 'translate'], ['conv', '对话', 'bubbles'], ['fav', '收藏', 'star']];

  NS.defineApp({
    id: 'translate', name: '翻译', icon: 'translate', bundle: '翻译.app', procName: 'Translate', keywords: 'translate 翻译 词典 英语 日语 韩语 法语 德语 西班牙语 对话',
    titlebar: 'toolbar', sidebar: 210, w: 960, h: 620, minW: 720, minH: 440, single: true, cls: 'tr-win',
    about: { version: '2.0', build: '182.4' },
    menus(api, S) {
      const T = api.tr, has = !!(T && api.win), st = has ? T.st : null;
      return [
        { title: '文件', items: [{ label: '新建翻译', key: '⌘N', disabled: !has, action: () => T.newTr() }, '-', { label: '关闭', key: '⌘W', disabled: !has, action: () => api.close() }] },
        editMenu(S, ['-',
          { label: '拷贝译文', key: '⇧⌘C', disabled: !has || !T.cur, action: () => T.copy() },
          { label: has && T.isFav() ? '取消收藏' : '收藏译文', key: '⌘D', disabled: !has || !T.cur, action: () => T.toggleFav() }]),
        { title: '显示', items: VIEWS.map((v, i) => ({ label: v[1], key: '⌘' + (i + 1), checked: has && st.view === v[0], disabled: !has, action: () => T.go(v[0]) })) },
        { title: '语言', items: [
          { label: '源语言', disabled: !has, sub: () => langOpts(true).map(o => ({ label: o.label, checked: st.src === o.v, action: () => T.setLang('src', o.v) })) },
          { label: '目标语言', disabled: !has, sub: () => langOpts(false).map(o => ({ label: o.label, checked: st.dst === o.v, action: () => T.setLang('dst', o.v) })) },
          { label: '交换语言', key: '⌥⌘S', disabled: !has, action: () => T.swap() }, '-',
          { label: '朗读原文', disabled: !has || !CAN_SPEAK || !T.cur, action: () => T.speak('src') },
          { label: '朗读译文', key: '⌘R', disabled: !has || !CAN_SPEAK || !T.cur, action: () => T.speak('dst') }] }
      ];
    },
    render(body, api) {
      const S = api.shell, store = api.store, ui = NS.ui, h = OSSim.u.h;
      const st = Object.assign({ view: 'tr', src: 'auto', dst: 'en', text: '', recent: [{ s: '请问洗手间在哪里？', t: 'Excuse me, where is the restroom?', f: 'zh', to: 'en' }, { s: 'Have a nice weekend', t: '周末愉快', f: 'en', to: 'zh' }, { s: '我想要一杯咖啡', t: 'コーヒーを一杯ください', f: 'zh', to: 'ja' }],
        favs: [{ s: '很高兴认识你', t: 'Nice to meet you', f: 'zh', to: 'en' }], conv: [], autoSpeak: false }, store.get('st', {}) || {});
      const T = api.tr = { st, cur: null };
      const save = OSSim.u.debounce(() => store.set('st', st), 200);
      api.cleanup(() => save.flush());

      api.toolbar.innerHTML = '<div class="tr-langbar" data-wm-nodrag>' + ui.popupHtml(langOpts(true), st.src, 'data-k="src"') + '<button class="mx-tbtn tr-swap" data-a="swap" title="交换语言">' + g('swap', 16) + '</button>' + ui.popupHtml(langOpts(false), st.dst, 'data-k="dst"') + '</div><span class="mx-spacer"></span>';
      body.innerHTML = '<div class="mx-sidebar tr-sb"></div><div class="mx-main tr-main"><div class="tr-view"></div></div>';
      const sb = body.querySelector('.tr-sb'), view = body.querySelector('.tr-view'), main = body.querySelector('.tr-main');

      /* ---------- 朗读 ---------- */
      function speak(text, lang, btn) {
        if (!CAN_SPEAK || !text) return;
        try {
          speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(text); u.lang = VOICE[lang] || 'en-US';
          if (btn) { btn.classList.add('tr-playing'); u.onend = u.onerror = () => btn.classList.remove('tr-playing'); setTimeout(() => btn.classList.remove('tr-playing'), 8000); }
          speechSynthesis.speak(u);
        } catch (e) { if (btn) btn.classList.remove('tr-playing'); }
      }
      const spkBtn = (a, t) => '<button class="tr-ib" data-a="' + a + '"' + (CAN_SPEAK ? ' title="' + t + '"' : ' disabled title="此浏览器不支持朗读"') + '>' + g('speaker', 16) + '</button>';
      const dstOf = () => st.dst, srcOf = () => st.src;
      const key = r => r.f + '|' + r.to + '|' + r.s;
      T.isFav = () => !!T.cur && st.favs.some(f => key(f) === key(T.cur));
      let hud = null;
      function toast(t) {
        if (!hud) { hud = h('<div class="tr-toast"></div>'); main.appendChild(hud); }
        hud.textContent = t; hud.classList.remove('on'); void hud.offsetWidth; hud.classList.add('on');
        clearTimeout(hud._t); hud._t = setTimeout(() => hud.classList.remove('on'), 1400);
      }
      function copyText(t) {
        if (S.setTextClip) S.setTextClip(t);
        else { try { navigator.clipboard.writeText(t).catch(() => {}); } catch (e) { /* 剪贴板不可用也提示 */ } }
        toast('已拷贝');
      }

      /* ---------- 侧栏 ---------- */
      function renderSb() {
        sb.innerHTML = VIEWS.map(v => '<div class="mx-sb-item' + (st.view === v[0] ? ' mx-sel' : '') + '" data-v="' + v[0] + '"><span class="mx-sym">' + g(v[2], 16) + '</span><span class="mx-sb-label">' + v[1] + '</span>' + (v[0] === 'fav' && st.favs.length ? '<span class="mx-sb-count">' + st.favs.length + '</span>' : '') + '</div>').join('') +
          (st.recent.length ? '<div class="mx-sb-head">最近</div>' + st.recent.slice(0, 10).map((r, i) => '<div class="mx-sb-item tr-rec" data-r="' + i + '" title="' + esc(r.s + ' → ' + r.t) + '"><span class="mx-sym">' + g('clock', 14) + '</span><span class="mx-sb-label">' + esc(r.s) + '</span></div>').join('') +
            '<button class="tr-clrrec" data-a="clrrec">清除最近</button>' : '');
      }

      /* ---------- 翻译页 ---------- */
      let ta = null, outEl = null, dt = 0;
      const wordsHtml = (res, to) => layout(res.segs, to).map(x => esc(x.pre) + (x.c ? '<span class="tr-w" data-c="' + esc(x.c) + '">' + esc(x.w) + '</span>' : x.unk ? '<span class="tr-unk">' + esc(x.w) + '</span>' : esc(x.w))).join('');
      function renderTr() {
        view.innerHTML = '<div class="tr-wrap"><div class="tr-card tr-src"><div class="tr-lbl"><b class="tr-sl"></b><span class="tr-det"></span></div><textarea class="tr-in" placeholder="输入文本" maxlength="1000" spellcheck="false"></textarea>' +
          '<div class="tr-bar"><span class="tr-cnt"></span><span class="mx-spacer"></span>' + spkBtn('speak-src', '朗读原文') + '<button class="tr-ib" data-a="clear" title="清除">' + g('xmark', 15) + '</button></div></div>' +
          '<div class="tr-card tr-dst"><div class="tr-lbl"><b class="tr-dl"></b></div><div class="tr-out"></div><div class="tr-note"></div>' +
          '<div class="tr-bar"><span class="tr-hint"></span><span class="mx-spacer"></span><button class="tr-ib" data-a="fav" title="收藏"></button>' + spkBtn('speak', '朗读译文') + '<button class="tr-ib" data-a="copy" title="拷贝译文">' + g('copy', 16) + '</button></div></div></div>';
        ta = view.querySelector('.tr-in'); outEl = view.querySelector('.tr-out');
        ta.value = st.text || '';
        ta.addEventListener('input', () => { clearTimeout(dt); st.text = ta.value; save(); paintCount(); dt = setTimeout(() => run(false), 200); });
        ta.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); run(true); } });
        ta.addEventListener('blur', () => { if (T.cur) addRecent(); });
        run(false);
      }
      function paintCount() { const c = view.querySelector('.tr-cnt'); if (c) c.textContent = ta.value.length + ' / 1000'; }
      function run(commit) {
        if (!ta) return;
        paintCount();
        const v = ta.value;
        const res = translate(v, srcOf(), dstOf());
        const from = res.from || (st.src === 'auto' ? null : st.src);
        view.querySelector('.tr-sl').textContent = st.src === 'auto' ? (from ? LN[from] : LN.auto) : LN[st.src];
        view.querySelector('.tr-det').textContent = st.src === 'auto' && from ? '已检测到' : '';
        view.querySelector('.tr-dl').textContent = LN[st.dst];
        view.querySelector('.tr-dst').classList.toggle('empty', !v.trim());
        if (!v.trim()) {
          T.cur = null; outEl.innerHTML = '<span class="tr-ph">译文</span>';
          view.querySelector('.tr-note').textContent = '';
        } else {
          T.cur = { s: v.trim(), t: res.out, f: from || 'en', to: st.dst };
          outEl.innerHTML = wordsHtml(res, st.dst);
          view.querySelector('.tr-note').textContent = from === st.dst ? '原文已经是' + LN[st.dst] + '。' : res.partial ? '离线词典没有收录部分词语，结果为逐词翻译，仅供参考。' : '';
          if (commit) addRecent();
        }
        view.querySelector('.tr-hint').textContent = T.cur && outEl.querySelector('.tr-w') ? '点按译文中的词查看释义' : '';
        paintFav(); api.refreshMenus();
      }
      function paintFav() { const b = view.querySelector('[data-a=fav]'); if (b) { b.innerHTML = g(T.isFav() ? 'starf' : 'star', 16); b.classList.toggle('on', T.isFav()); b.disabled = !T.cur; } view.querySelectorAll('[data-a=copy],[data-a=speak]').forEach(x => { if (x.dataset.a === 'copy' || CAN_SPEAK) x.disabled = !T.cur; }); }
      function addRecent() {
        if (!T.cur || !T.cur.t) return;
        st.recent = [Object.assign({}, T.cur)].concat(st.recent.filter(r => key(r) !== key(T.cur))).slice(0, 20); save(); renderSb();
      }

      /* ---------- 对话页 ---------- */
      function renderConv() {
        const a = st.src === 'auto' ? 'zh' : st.src, b = st.dst;
        view.innerHTML = '<div class="tr-conv"><div class="tr-cl"></div><div class="tr-cfoot"><div class="tr-cin tr-cin-a"><span>' + LN[a] + '</span><input data-side="a" placeholder="用' + LN[a].replace(/（.*）/, '') + '输入，按 Return 发送" spellcheck="false"><button class="tr-send" data-send="a" title="发送">' + g('send', 14) + '</button></div>' +
          '<div class="tr-cin tr-cin-b"><span>' + LN[b] + '</span><input data-side="b" placeholder="用' + LN[b] + '输入，按 Return 发送" spellcheck="false"><button class="tr-send" data-send="b" title="发送">' + g('send', 14) + '</button></div></div>' +
          '<div class="tr-copt"><div class="mx-check' + (st.autoSpeak ? ' mx-on' : '') + (CAN_SPEAK ? '' : ' tr-dis') + '" data-k="autoSpeak"><span class="mx-box"></span><span>自动朗读译文</span></div><span class="mx-spacer"></span><button class="mx-btn mx-small" data-a="clrconv"' + (st.conv.length ? '' : ' disabled') + '>清除对话</button></div></div>';
        paintConv();
        view.querySelectorAll('.tr-cin input').forEach(i => i.addEventListener('keydown', e => { e.stopPropagation(); if (e.key === 'Enter') send(i.dataset.side); }));
      }
      function paintConv() {
        const cl = view.querySelector('.tr-cl'); if (!cl) return;
        cl.innerHTML = st.conv.length ? st.conv.map((m, i) => '<div class="tr-bub tr-bub-' + m.side + '"><span class="tr-bo">' + esc(m.s) + '</span><b>' + esc(m.t) + '</b><button class="tr-ib tr-bsp" data-spk="' + i + '"' + (CAN_SPEAK ? ' title="朗读"' : ' disabled') + '>' + g('speaker', 14) + '</button></div>').join('') :
          '<div class="tr-cempty">' + g('bubbles', 46) + '<b>开始对话</b><span>在下方用两种语言分别输入，对方的话会被翻译成你的语言，并显示在对话两侧。</span></div>';
        cl.scrollTop = cl.scrollHeight;
        const c = view.querySelector('[data-a=clrconv]'); if (c) c.disabled = !st.conv.length;
      }
      function send(side) {
        const inp = view.querySelector('[data-side="' + side + '"]'), v = inp.value.trim(); if (!v) return;
        const a = st.src === 'auto' ? 'zh' : st.src, b = st.dst;
        const res = side === 'a' ? translate(v, a, b) : translate(v, b, a);
        st.conv.push({ side, s: v, t: res.out, to: side === 'a' ? b : a }); st.conv = st.conv.slice(-60); save();
        inp.value = ''; paintConv();
        if (st.autoSpeak) speak(res.out, side === 'a' ? b : a);
      }

      /* ---------- 收藏页 ---------- */
      function card(r, i, kind) {
        return '<div class="tr-fc" data-' + kind + '="' + i + '"><div class="tr-fc-t"><span>' + LN[r.f] + ' → ' + LN[r.to] + '</span><p>' + esc(r.s) + '</p><b>' + esc(r.t) + '</b></div>' +
          '<div class="tr-fc-b">' + (CAN_SPEAK ? '<button class="tr-ib" data-fspk="' + kind + ':' + i + '" title="朗读">' + g('speaker', 15) + '</button>' : '') + '<button class="tr-ib" data-fcopy="' + kind + ':' + i + '" title="拷贝译文">' + g('copy', 15) + '</button>' +
          (kind === 'fav' ? '<button class="tr-ib on" data-unfav="' + i + '" title="取消收藏">' + g('starf', 15) + '</button>' : (st.favs.some(f => key(f) === key(r)) ? '<button class="tr-ib on" data-addfav="' + i + '" title="取消收藏">' + g('starf', 15) : '<button class="tr-ib" data-addfav="' + i + '" title="收藏">' + g('star', 15)) + '</button>') + '</div></div>';
      }
      function renderFav() {
        view.innerHTML = '<div class="tr-favs"><h1>收藏</h1>' + (st.favs.length ? st.favs.map((r, i) => card(r, i, 'fav')).join('') : '<div class="tr-fempty">' + g('star', 40) + '<b>没有收藏</b><span>点按译文下方的星形，即可把常用翻译保存在这里。</span></div>') +
          (st.recent.length ? '<div class="tr-fh"><h2>最近</h2><button class="mx-btn mx-small" data-a="clrrec">清除</button></div>' + st.recent.map((r, i) => card(r, i, 'rec')).join('') : '') + '</div>';
      }

      /* ---------- 词典弹层 ---------- */
      let dict = null;
      function closeDict() { if (dict) { dict.remove(); dict = null; } }
      function openDict(span) {
        closeDict();
        const c = span.dataset.c, r = conceptRow(c); if (!r) return;
        const to = st.dst, word = span.textContent;
        const wl = word.toLowerCase(), cjk = to === 'zh' || to === 'ja';
        const re = cjk ? null : new RegExp('(^|[^a-zà-ÿ\'])' + wl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + '([^a-zà-ÿ\']|$)');
        const ex = PH.find(p => { const s = p[COL[to]].toLowerCase(); return s.length < 40 && s !== wl && (cjk ? s.includes(wl) : re.test(s)); });
        dict = h('<div class="tr-dict"><div class="tr-dict-h"><b>' + esc(word) + '</b>' + (CAN_SPEAK ? '<button class="tr-ib" data-dspk title="朗读">' + g('speaker', 15) + '</button>' : '') + '</div><div class="tr-dict-sub">' + g('book', 12) + ' 词典 · ' + LN[to] + '</div>' +
          '<table>' + LANGS.filter(l => l !== to).map(l => '<tr><th>' + LN[l].replace(/（.*）/, '') + '</th><td>' + esc(r[WCOL[l]]) + '</td></tr>').join('') + '</table>' +
          (ex ? '<div class="tr-dict-ex"><span>例句</span><p>' + esc(ex[COL[to]]) + '</p><p class="tr-dict-exz">' + esc(to === 'zh' ? ex[1] : ex[0]) + '</p></div>' : '') + '</div>');
        main.appendChild(dict);
        const a = ui.localRect(span, main);
        dict.style.left = Math.max(10, Math.min(a.x, main.clientWidth - dict.offsetWidth - 10)) + 'px';
        dict.style.top = (a.y + a.h + 6 + dict.offsetHeight > main.clientHeight ? Math.max(8, a.y - dict.offsetHeight - 6) : a.y + a.h + 6) + 'px';
        dict.addEventListener('click', e => { if (e.target.closest('[data-dspk]')) speak(word, to, e.target.closest('[data-dspk]')); });
      }

      /* ---------- 导航与动作 ---------- */
      function render() {
        closeDict(); renderSb();
        if (st.view === 'conv') renderConv(); else if (st.view === 'fav') renderFav(); else renderTr();
        if (st.view !== 'tr') { ta = null; T.cur = null; }
        api.refreshMenus();
      }
      T.go = v => { st.view = v; save(); render(); if (v === 'tr' && ta) ta.focus(); };
      T.newTr = () => { st.text = ''; save(); T.go('tr'); };
      T.copy = () => { if (T.cur) copyText(T.cur.t); };
      T.toggleFav = () => {
        if (!T.cur) return;
        if (T.isFav()) st.favs = st.favs.filter(f => key(f) !== key(T.cur));
        else { st.favs.unshift(Object.assign({}, T.cur)); addRecent(); toast('已添加到收藏'); }
        save(); paintFav(); renderSb(); api.refreshMenus();
      };
      T.speak = which => { if (T.cur) speak(which === 'src' ? T.cur.s : T.cur.t, which === 'src' ? T.cur.f : T.cur.to); };
      function syncPopups() {
        api.toolbar.querySelectorAll('.mx-popup').forEach(p => { const sel = p.querySelector('select'); sel.value = st[p.dataset.k]; p.querySelector('.mx-pv').textContent = sel.options[sel.selectedIndex].text; });
      }
      T.setLang = (k, v) => {
        if (k === 'dst' && v === st.src) st.src = st.dst;
        else if (k === 'src' && v === st.dst) st.dst = st.src === 'auto' ? (v === 'en' ? 'zh' : 'en') : st.src;
        st[k] = v; save(); syncPopups();
        if (st.view === 'tr') run(false); else if (st.view === 'conv') renderConv();
        api.refreshMenus();
      };
      T.swap = () => {
        const from = T.cur ? T.cur.f : (st.src === 'auto' ? null : st.src);
        const newSrc = st.dst, newDst = from || (st.dst === 'zh' ? 'en' : 'zh');
        const text = T.cur ? T.cur.t : '';
        st.src = newSrc; st.dst = newDst === newSrc ? (newSrc === 'zh' ? 'en' : 'zh') : newDst;
        if (text) st.text = text;
        save(); syncPopups();
        const b = api.toolbar.querySelector('.tr-swap'); b.classList.remove('tr-spin'); void b.offsetWidth; b.classList.add('tr-spin');
        if (st.view === 'tr') { ta.value = st.text; run(true); } else if (st.view === 'conv') renderConv();
      };
      function loadRec(r) {
        st.view = 'tr'; st.src = r.f; st.dst = r.to; st.text = r.s; save(); syncPopups(); render();
      }

      /* ---------- 事件 ---------- */
      ui.bindControls(api.toolbar, (k, v) => { if (k === 'src' || k === 'dst') T.setLang(k, v); });
      api.toolbar.addEventListener('click', e => { if (e.target.closest('[data-a=swap]')) T.swap(); });
      sb.addEventListener('click', e => {
        const v = e.target.closest('[data-v]'); if (v) { T.go(v.dataset.v); return; }
        const r = e.target.closest('[data-r]'); if (r) { loadRec(st.recent[+r.dataset.r]); return; }
        if (e.target.closest('[data-a=clrrec]')) { st.recent = []; save(); render(); }
      });
      sb.addEventListener('contextmenu', e => {
        const r = e.target.closest('[data-r]'); if (!r) return; e.preventDefault();
        const i = +r.dataset.r, rec = st.recent[i];
        api.menu([{ label: '打开', action: () => loadRec(rec) }, { label: '拷贝译文', action: () => copyText(rec.t) }, '-', { label: '从“最近”中移除', action: () => { st.recent.splice(i, 1); save(); renderSb(); } }], S.evPos(e));
      });
      view.addEventListener('click', e => {
        const t = e.target;
        const w = t.closest('.tr-w'); if (w) { openDict(w); return; }
        if (dict && !t.closest('.tr-dict')) closeDict();
        const ck = t.closest('.mx-check[data-k=autoSpeak]'); if (ck && CAN_SPEAK) { st.autoSpeak = !st.autoSpeak; ck.classList.toggle('mx-on', st.autoSpeak); save(); return; }
        const sd = t.closest('[data-send]'); if (sd) { send(sd.dataset.send); return; }
        const sp = t.closest('[data-spk]'); if (sp) { const m = st.conv[+sp.dataset.spk]; speak(m.t, m.to, sp); return; }
        const fs = t.closest('[data-fspk],[data-fcopy]');
        if (fs) { const p = (fs.dataset.fspk || fs.dataset.fcopy).split(':'), r = (p[0] === 'fav' ? st.favs : st.recent)[+p[1]]; if (fs.dataset.fspk) speak(r.t, r.to, fs); else copyText(r.t); return; }
        const uf = t.closest('[data-unfav]'); if (uf) { st.favs.splice(+uf.dataset.unfav, 1); save(); render(); return; }
        const af = t.closest('[data-addfav]'); if (af) { const r = st.recent[+af.dataset.addfav]; if (st.favs.some(f => key(f) === key(r))) st.favs = st.favs.filter(f => key(f) !== key(r)); else st.favs.unshift(Object.assign({}, r)); save(); render(); return; }
        const fc = t.closest('.tr-fc'); if (fc && !t.closest('button')) { loadRec(fc.dataset.fav != null ? st.favs[+fc.dataset.fav] : st.recent[+fc.dataset.rec]); return; }
        const b = t.closest('[data-a]'); if (!b || b.disabled) return;
        const a = b.dataset.a;
        if (a === 'clear') { ta.value = ''; st.text = ''; save(); run(false); ta.focus(); }
        else if (a === 'copy') T.copy();
        else if (a === 'fav') T.toggleFav();
        else if (a === 'speak') { if (T.cur) speak(T.cur.t, T.cur.to, b); }
        else if (a === 'speak-src') { if (T.cur) speak(T.cur.s, T.cur.f, b); }
        else if (a === 'clrconv') { st.conv = []; save(); paintConv(); }
        else if (a === 'clrrec') { st.recent = []; save(); render(); }
      });
      view.addEventListener('contextmenu', e => {
        const fc = e.target.closest('.tr-fc'); if (!fc) return; e.preventDefault();
        const isF = fc.dataset.fav != null, i = +(isF ? fc.dataset.fav : fc.dataset.rec), r = (isF ? st.favs : st.recent)[i];
        api.menu([{ label: '打开', action: () => loadRec(r) }, { label: '拷贝译文', action: () => copyText(r.t) }, { label: '拷贝原文', action: () => copyText(r.s) }, '-',
          isF ? { label: '取消收藏', action: () => { st.favs.splice(i, 1); save(); render(); } } : { label: '从“最近”中移除', action: () => { st.recent.splice(i, 1); save(); render(); } }], S.evPos(e));
      });
      api.listen(document, 'keydown', e => { if (api.isActive() && e.key === 'Escape' && dict) closeDict(); });
      api.cleanup(() => { try { if (CAN_SPEAK) speechSynthesis.cancel(); } catch (e) { /* 忽略 */ } });

      render();
      if (ta) setTimeout(() => ta.focus(), 100);
    }
  });
})();

