"use strict";
// Notes are relative to middle C. One digit = one beat, - extends,
// [..] fits a run into one beat, . rests. a..g = upper octave.
// The backing is deliberately missing the melody, which only ice can play.
const Library = (() => {
  const pitch = {
    1:0, 2:2, 3:4, 4:5, 5:7, 6:9, 7:11,
    a:12, b:14, c:16, d:17, e:19, f:21, g:23,
    X:15, Y:8, J:6, L:3, U:-12, R:-10, Q:-8, P:-7, V:-5, W:-3, Z:-1
  };
  const tracks = [
    {
      name:"铃儿响叮当", bpm:112, level:1, transpose:0,
      melody:"333- 333- 3512 3--- 4444 433[33] 3223 2-5- "+
             "333- 333- 3512 3--- 4444 433[33] 355[42] 1---",
      chords:"C C C C F C G G C C C C F C G C"
    },
    {
      name:"小星星", bpm:96, level:1, transpose:2,
      melody:"1155 665- 4433 221- 5544 332- 5544 332- 1155 665- 4433 221-",
      chords:"C F F C C G C G C F F C"
    },
    {
      name:"欢乐颂", bpm:128, level:2, transpose:2,artist:"贝多芬",
      melody:"3345 5432 1123 3[-2]2- 3345 5432 1123 2[-1]1- "+
             "2231 23[43]1 23[43]2 12V- 3345 5432 1123 2[-1]1-",
      chords:"C G C G C G C C G C G G C G C C"
    },
    {
      name:"两只老虎", bpm:130, level:2, transpose:0,
      melody:"1231 1231 345- 345- [56][54]31 [56][54]31 1V1- 1V1- "+
             "1231 1231 345- 345- [56][54]31 [56][54]31 1V1- 1V1-",
      chords:"C C C G F F C C C C C G F F C C"
    },
    {
      name:"致爱丽丝", bpm:102, level:3, meter:3, transpose:0,artist:"贝多芬",
      melody:"[cX][cX][c7] [ba]6- [13]7- [3Y]a- [3c][Xc][Xc] [7b][a6]- [13]7- [a7]6- "+
             "[cX][cX][c7] [ba]6- [13]7- [3Y]a- [3c][Xc][Xc] [7b][a6]- [13][7a]7 6--",
      chords:"E Am E Am E Am E Am E Am E Am E Am E Am"
    },
    {
      name:"茉莉花", bpm:95, level:2, transpose:-2,
      melody:"[33][56]aa [65][56]5- [33][56]aa [65][56]5- "+
             "55[53][56] 6[55]3- [23]5[32]1 1[21]2- "+
             "[33][56]aa [65][56]5- [23]5[32]1 2[32]1-",
      chords:"C F C C C Am C G C F G C"
    },
    {
      name:"生日快乐", bpm:94, level:1, meter:3,transpose:0,
      melody:"[VV]WV 1Z- [VV]WV 21- [VV]53 1ZW [44]31 21- "+
             "[VV]WV 1Z- [VV]WV 21- [VV]53 1ZW [44]31 21-",
      chords:"C G G C C F G C C G G C C F G C"
    },
    {
      name:"新年好", bpm:118, level:1,transpose:2,
      melody:"111V 3331 1355 432- 2344 3213 2V12 321- "+
             "111V 3331 1355 432- 2344 3213 2V12 321-",
      chords:"C C C G Dm C G C C C C G Dm C G C"
    },
    {
      name:"送别",bpm:86,level:1,transpose:0,artist:"李叔同",
      melody:"5[35]a- 6[a6]5- 5[12]3[21] 2--- "+
             "5[35]a- 7[6a]5- 5[23]4Z 1--- "+
             "6[a6]7- 6[56]5- 5[12]3[21] 2--- "+
             "5[35]a- 7[6a]5- 5[23]4Z 1---",
      chords:"C F C G C G G C F Am C G C G G C"
    },
    {
      name:"伦敦桥",bpm:112,level:2,transpose:0,
      melody:"5[-6]54 345- 234- 345- 5[-6]54 345- 2-5- 31-- "+
             "5[-6]54 345- 234- 345- 5[-6]54 345- 2-5- 31--",
      chords:"C C G C C C G C C C G C C C G C"
    },
    {
      name:"玛丽的小羊羔",bpm:110,level:1,transpose:3,
      melody:"3212 333- 222- 355- 3212 3333 2232 1--- "+
             "3212 333- 222- 355- 3212 3333 2232 1---",
      chords:"C C G C C C G C C C G C C C G C"
    },
    {
      name:"小蜜蜂",bpm:122,level:1,transpose:0,
      melody:"543- 432- 1234 555- 543- 432- 1355 1--- "+
             "2222 234- 3333 345- 543- 432- 1355 1---",
      chords:"C G C C C G C C G G C C C G C C"
    },
    {
      name:"卡农",bpm:91,level:2,transpose:2,iceOrder:22,artist:"帕赫贝尔",
      melody:"[a7][a3][5b][76] [a5][6a][7b][5a] [46][a7][65][35] [4a][76][57][ba] c-b- a-7- 6-5- 6-7- a-7- 6-5- 4-3- 4-2- c-b- a-7- 6-5- 6[75]a-",
      chords:"C G Am Em F C F G C G Am Em F C F G C G Am Em F C F G C G Am Em F C F G",
      chordBeats:2
    },
    {
      name:"土耳其进行曲", bpm:102,level:3,transpose:0,artist:"莫扎特",
      melody:"[76][Y6]a- [ba][7a]c- [dc][Xc][76][Y6] [76][Y6]a7 "+
             "[76][Y6]a- [ba][7a]c- [dc][Xc][76][Y6] [ab][a7]6- "+
             "[76][Y6]a- [ba][7a]c- [dc][Xc][76][Y6] [ab][a7]6-",
      chords:"Am C C E Am C C Am Am C E Am"
    },
    {
      name:"祝你圣诞快乐",bpm:114,level:3,meter:3,transpose:-2,
      melody:"5a[ab] [a7]66 6b[bc] [ba]7- 7c[cd] [cb]aa [56]b7 a-- "+
             "5aa a-7 7a7 65- 5c[cd] [cb]aa [56]b7 a--",
      chords:"C F Dm G E Am G C C C G C E Am G C"
    },
    // Keep the first 15 storage IDs and their high scores intact.
    // iceOrder preserves the playlist sequence independently of the save IDs.
    {
      name:"千本樱",bpm:134,level:3,transpose:-3,iceOrder:1,artist:"黑うさP",
      melody:"[6a][bb]c[-c] [56][ba]c[6a] [bb]cc[cc] dcba [6a][bb]c[-c] [56][ba]c[6a] [bb]c[cc][cc] dcba [ba][35]6- [65][56]6-",
      chords:"Dm Am F C Dm Am F C E Am"
    },
    {
      name:"恭喜发财",bpm:112,level:2,transpose:0,iceOrder:2,artist:"刘德华",
      melody:"[66]5[65]3 3--6 65[65]6 6--3 2[32]16 2[32]12 [11][23]56 6--- [23][53]2[32] 1W[23][53] 2[32]W1 65[65]3 3--6 65[65]6 6---",
      chords:"Am Em Am Am Dm Dm Am Am C Am Dm Am Em Am Am"
    },
    {
      name:"大东北我的家乡",bpm:96,level:2,transpose:3,iceOrder:3,artist:"何玉",
      melody:"33[33]- [32][ZW]W- [1W][1W]1W 5[25]3- [36][56]6[63] 3[13]2- 5[53][53]5 3[2Z]W- 33[23]3 [22]ZW- [1W][1W]1W 5[25]3-",
      chords:"Am Am F C Am Dm G Am Am G F C"
    },
    {
      name:"孤勇者",bpm:132,level:3,transpose:-3,iceOrder:4,artist:"陈奕迅",
      melody:"[67][ab][7a]a [a7][ab][7a]a [ab][cb][cb]c [cb][ce]c[67] [ab][7a]a[a7] [ab][7a]a[ab] [cb][cb]c[cb] [ce]ce- c[-e]c[-e] [ce][fc]e[55] [cb][ba][aa][cb] [ba]a6-",
      chords:"F G Em Am F G Em Am F G Em Am"
    },
    {
      name:"奢香夫人",bpm:98,level:2,transpose:0,iceOrder:5,artist:"凤凰传奇",
      melody:"[66][63]65 [23]32Z [55]66- [66][63]65 [23][55]32 [12]5[23]- [66]3[35]5 [23]1--",
      chords:"Am C G Am C Dm E Am"
    },
    {
      name:"群青",bpm:122,level:3,transpose:-1,iceOrder:6,artist:"YOASOBI",
      melody:"3-[23][56] 7-.[76] [54]3-[23] [54]3-1 [23]4-[23] [56]6-5 6[45]3[33] [23][4J]5[54] 3-3[12] 32[ab]a [66][65]J- [35]6[55]3 231- 3---",
      chords:"F E Am C F E Am C F G E Am F C"
    },
    {
      name:"最后一页",bpm:86,level:2,transpose:0,iceOrder:7,artist:"江语晨",
      melody:"[V1]5[53][55] 6[-3]22 [53][55]6[21] 1[53][55]6 [12][33][35]3 3-[V1]5 [53][55]6[32] 2[53][55]6 [21]1[54]3 3[15][43][3a] [V1]5[53][55] 6[32]2- [53][21]1-",
      chords:"F G Em Am Dm G F G Em Am F G C"
    },
    {
      name:"枫",bpm:88,level:3,transpose:-3,iceOrder:8,artist:"周杰伦",
      melody:"[5a][7a][bc]a b[e5][ba]7 [aa][7a][bc]d c-[3c][e5] [6a]a[76]- [65][54]4c [45][ed][dc]c [bc][ed][dc]c [bc][ba]a- [5a][7a][bc]a b[e5][ba]7 [aa][7a][bc]d c---",
      chords:"F G Em Am F G F G C F G Em C"
    },
    {
      name:"花海",bpm:94,level:3,transpose:2,iceOrder:9,artist:"周杰伦",
      melody:"[12][35]5- [32][12]3- [12][3a]a[7a] a[76][55][66] 6[65][12][35] 5.[32][12] 1-[12][35] [54][43]a[33] 2-.. [12][35]5- [32][12]3- [12][3a]a[7a] a[76][55][66] 65[12][35] 5-[32][12] 1---",
      chords:"F G C Am F G Em Am Dm F G C Am F G C"
    },
    {
      name:"冬の花",bpm:91,level:3,transpose:2,iceOrder:10,artist:"宫本浩次",
      melody:"[12]36[53] [54][54][32][31] V-[PV][WP] Q[WZ]12 [L3]6Y- [12]36[55] [7ab][a7][Y3][53] [32]W[Z1]3 [77]7[ab][a7] 6---",
      chords:"F G Em Am E F G Dm E Am"
    },
    {
      name:"Never Gonna Give You Up",bpm:111,level:2,transpose:-2,iceOrder:11,artist:"Rick Astley",
      melody:"[56][a6]cc b-[56][a6] bb[a7]6 [56][a6]ab 7[65]66 ba-- [56][a6]cc b-[56][a6] e7[a7]6 [56][a6]ab 7[65]56 ba--",
      chords:"F G Em Am G C F G Em Am G C"
    },
    {
      name:"蜜雪冰城",bpm:111,level:1,transpose:2,iceOrder:12,
      melody:"355[-6] 531[12] 3321 2--- 355[-6] 531[12] 3322 1--- 44[46]5 33[35]4 22[24]3 12-- 355[-6] 531[12] 3322 1---",
      chords:"C C G G C C G C F C G G C C G C"
    },
    {
      name:"热爱105°C的你",bpm:122,level:3,transpose:-3,iceOrder:13,alias:"热爱105度的你",artist:"阿肆",
      melody:"[cc][dc][bc]6 [ba]6a- b[bb][cb][ab] c[a6]6a 6[cc][dc][ba] [cb]c[66]a a[77]73 a--- [cc][dc][bc]6 [ba]6a- b[bb][cb][ab] c[a6]6a 6[cc][dc][ba] [cb]c[66]a a[77]73 a---",
      chords:"F F G Em Am F G C F F G Em Am F G C"
    },
    {
      name:"明天会更好",bpm:98,level:2,transpose:-1,iceOrder:14,artist:"群星",
      melody:"[66][67][a76][77] ab[7a][76] 55[51][23] -[37][77]3 b[ba][76]6 -[66][67][a76] [77]ab[77] c[-b]a[a7] [66]6[55][23] 1--[34] [66][65]52 3[21]1-",
      chords:"F G C Am Em F G Am G C G C"
    },
    {
      name:"神女劈观",bpm:84,level:2,transpose:-1,iceOrder:15,artist:"杨扬",
      melody:"[ab]c[bc]b [bc][ba]65 36-[ab] c[b5]3- [ba]6-3 6-[12][35] 6-6[76] 576- 3-2J 3--- 36-a 6[76]5- 3-2W 2---",
      chords:"C G Am Em F Am Am Em Dm E Am Am Dm G"
    },
    {
      name:"强军战歌",bpm:124,level:2,transpose:-2,iceOrder:16,artist:"阎维文",
      melody:"cba- c[-c]ba .c[bc]b b[-a]65 6-7[a6] .533 [cb]c[b5]b a-a. cba. c[-c]ba .c[bc]b b[-a]65 6-7[a6] .533 [cb]c[b5]b [ac]cbc a-a-",
      chords:"C F C G Am C G C C F C G Am C G G C"
    },
    {
      name:"漠河舞厅",bpm:97,level:3,transpose:-5,iceOrder:17,artist:"柳爽",
      melody:"[55][56][77][c7] [ba][a7][aa][aa] [be][be][bb][bd] [dc][cX][bc][cc] [bb][bc][dd][de] [aa][ab]c[cc] [cb][bc][cc][6c] [ba][7a]6- [67]a6- 6-[c6][65] 4[34]4- 3---",
      chords:"E Am G F Dm Am E Am Am Am Dm Am"
    },
    {
      name:"我期待的不是雪",bpm:91,level:3,transpose:-3,iceOrder:18,artist:"张妙格",
      melody:"[cc][cb]a7 6[6a][76][57] [7a][cc][cb][a7] 6[6a][ba][be] e[cc][ce][ec] f[fe]b[ba] [bc][ba]6[cb] [66][6c][ba][76] 6--. a6[7a][75] [65]6-- a6[7a][75] [bc]c-- [fe]6[ba][b6] 6---",
      chords:"C F G Am C F G Am Am F C G Am G Am"
    },
    {
      name:"青花瓷",bpm:88,level:3,transpose:0,iceOrder:19,artist:"周杰伦",
      melody:"[55]3[23]6 [23][53]2- [55]3[23]5 [23][52]1- [12]3[56][54] [53][32]2- [12]1[12][12] [23]53- [55]3[23]6 [23][53]2- [55]3[23]5 [23][52]1- [12]3[56][54] [53][32]2[-5] [32]2[21]- 1---",
      chords:"F G Em Am Dm G C C F G Em Am Dm G C C"
    },
    {
      name:"菊次郎的夏天",bpm:98,level:3,transpose:-3,iceOrder:20,artist:"久石让",
      melody:"[5a][bc]b[aa] a-[5a][bc] b[ab]cc -[5a][bc]b [aa]a-[5a] [bc]b[ab]e c-[cd]e [ee]e[ec]a -[cd]e[ee] e[ec]a[ab] c[cc]cc [cf]fc- [cb]b[5a][bc] b[aa]a-",
      chords:"Am F G C Am F G C F C Em Am G C"
    },
    {
      name:"冰块入阵曲",bpm:123,level:2,transpose:0,iceOrder:21,alias:"Y.M.C.A.",artist:"Village People",
      melody:"3[53][53]5 6-5[65] 3[53][53]5 6-5[65] [53]-.[32] [12][35][-3]5 [53]-.[32] [12][35][-3]5 [64]-.[43] [23][46][6a]6 7[66][55]4 32-- [56][55][35]6 5--.",
      chords:"G C G C C C Am Am F F G G F C"
    },
    {
      name:"雨爱",bpm:84,level:2,transpose:-5,iceOrder:23,artist:"杨丞琳",
      melody:"[cba]bc[.c] [ba]bc[.c] c[cc][cc]e [ec][bc]b[aa] a.[abc][dc] [de][ec].5 5-[a7][aa] 65-[a7] [ab]c[c6][6a] a[7a]a- [cba]bc[.c] [ba]bc-",
      chords:"F G Em Am F G C G F G F C"
    },
    {
      name:"我怀念的",bpm:74,level:3,transpose:-2,iceOrder:24,artist:"孙燕姿",
      melody:"[ab][b5]5[53] [23][ab][b5]5 [53][ba][ab][b5] 5[53][53][ba] [ba]b[bc][a6] [56]5[46][a6] c[cb][ba][6a] 6[cc][cb][ab] b--.",
      chords:"C Am Em F Dm F Em Dm G"
    },
    {
      name:"开始懂了",bpm:96,level:2,transpose:0,iceOrder:25,artist:"孙燕姿",
      melody:"[55][43]4[56] 5[53][56]5 2-[1a]7 [65]35[32] 1[23]6[63] 2[21]4[34] 5[65]3[56] 55[1a]7 [65]35a [75]323 -[23]1-",
      chords:"F G Em Am Dm G F G Em Am C"
    },
    {
      name:"绿光",bpm:114,level:3,transpose:2,iceOrder:26,artist:"孙燕姿",
      melody:"[33]5[53]3 [33][43]1[12] [21][21]23 [23][35][53]3 [33][43]1[12] [21][21]23 5.3[23] [43][31]1- [31]1-- 3[11]1- 3[23][43][31] 1---",
      chords:"C C F G C C F G C C G C"
    },
    {
      name:"水手",bpm:114,level:2,transpose:3,iceOrder:27,artist:"郑智化",
      melody:"[35]653 [21][23][21]Z W[WZ]1[12] 3L[ZV][WZ] [12]3-[35] 653[21] [23][21]ZW [WZ]1[12]3 L[1Z]W- [WZ][12]3[35] 653[21] [23][21]ZW [ZW]--.",
      chords:"Am Em F E Am Am Em F E Am Am E Am"
    },
    {
      name:"天真的橡皮",bpm:90,level:3,transpose:-3,iceOrder:28,artist:"王小帅",
      melody:"[aa][aa]a[cb] a[77]a7 [65][35]6[66] 6[76]65 [55]5[ab]a [5a][bcb]b[ba] [ab]a66 5b[bc]5 7a[bc]b cb7a a---",
      chords:"F G Em Am F G Em Am Dm G C"
    },
    {
      name:"好运来",bpm:115,level:2,transpose:-2,iceOrder:29,artist:"祖海",
      melody:"6c[-b]b [a6]5[a6]6 -6[bc]b [a6]3[56][53] 3-3[65] 6[65]6[ba] b-.a [-b][cc][cc][ba] [53][a6]6- 6c[-b]b [a6]5[a6]6 -6[bc]b [a6]3[56][53] 3-3[65] 6[65]6[ba] b-a[bc] [cc][ba][53][a6] 6---",
      chords:"Am Am Dm Em Em F G C Am Am Am Dm Em Em F G C Am"
    },
    {
      name:"春节序曲",bpm:120,level:3,transpose:-3,iceOrder:30,artist:"李焕之",
      melody:"[55]6[55]6 [aa]6[aa]b [cc]b[cc]b [cc]b[aa]6 [55]6[aa]b [cc]b[aa]6 [55]6[aa]b [cc]b[a5]6 c-c- c-ca [6a][65][35][23] [56][cc]ba [cc]ba- a---",
      chords:"C F C F Am F Am F C F C G C C"
    },
    {
      name:"世界赠予我的",bpm:87,level:2,transpose:-2,iceOrder:31,artist:"王菲",
      melody:"[35]b[aaa][53] 3.[33]b [aaa]7a- [55][ccc]a5 5.[33][45] [66][12]2- [53]5[23]1 [a7]a[35]b [aaa]53- [33]b[aaa]7 a.[55][ccc] a5--",
      chords:"F G C Am Dm G C F G C Am C"
    },
    {
      name:"上春山",bpm:123,level:2,transpose:2,iceOrder:32,artist:"魏晨 · 魏大勋 · 白敬亭",
      melody:"65[6a]- [35]3[23]5 -65[32] [1W]W[65][23] -65[6a] -[35]3[23] 5-65 [32]11[W1] 21-- [VW][13]5[55] [65][a6]52 [VW][13]5[55] [65][53][25][25] 11W1 3---",
      chords:"C Em Am C F C Em Am G C F G Dm G C"
    },
    {
      name:"难忘今宵",bpm:80,level:2,transpose:2,iceOrder:33,artist:"李谷一",
      melody:"2[32]1- 2[35]5- 55[25][43] 2--- [Z1][23]1- [Z1][23]5- 54[34][32] 1--- 5[65]4a [34][65]5- 26[56][46] 5--- [34][32]5[34] [32]1-5 4[34][32]1 1---",
      chords:"C G Dm G Em Am G C F C Dm G C F G C"
    },
    // New entries start at storage ID 47. Each chart is an independent short arrangement.
    {
      name:"坏女孩",bpm:109,level:3,transpose:3,artist:"徐良 · 小凌",
      melody:"[33]3[65]5 [32][12]2- [22][25][54]3 [32][22]1- [33][36][65]5 [32][12]2. [22][12]3[34] [43][34]3-",
      chords:"F G Em Am F G C C"
    },
    {
      name:"客官不可以",bpm:95,level:2,transpose:-3,artist:"徐良 · 小凌",
      melody:"[56]7[7a][.a] [7a][ba][7a][.a] [7a][ba][7a][.a] [ba][7a]b7 -.[56]7 [7a][.a][7a][ba] [7a][.a][7a][ba] [7a][.a][ba][7a] b7.a [7a]a--",
      chords:"C Em F G G C Em F G C"
    },
    {
      name:"后会无期",bpm:84,level:2,transpose:-3,artist:"徐良 · 汪苏泷",
      melody:"[a7]a[-b][bc] c.7[.5] 6[-a][a7]a [a7]a[-b][bc] c-7[.5] 6[-a][ad]c [a7]a[-b][bc] c-7[.5] 6[-a][a7]a [a7]a[-b][bc] e[dc]a-",
      chords:"C Em Am F G Am F Em Dm G C"
    },
    {
      name:"晴天",bpm:93,level:2,transpose:1,artist:"周杰伦",
      melody:"[32][43][-1][57] a[75]a[aa] 6[66]6[65] 5[.5][43]- [23][43]3- [3J]5[33][45] 7[ba]a- [a5][56][54]J [67][ab]c[ba] a---",
      chords:"C G Am F C Em Am F G C"
    },
    {
      name:"稻香",bpm:91,level:3,transpose:5,artist:"周杰伦",
      melody:"[34]5[55][55] [55][55][55][232] 1[12][33][33] [33][33]1W [WZ][11][11][12] [22][12]3- -[34][55][55] [23][21]1-",
      chords:"F G Em Am F G C C"
    },
    {
      name:"起风了",bpm:90,level:3,transpose:-5,artist:"买辣椒也用券",
      melody:"[ab][cf][ef][ef] [eb]c[cf][ef] [ef][eb][cb]a [6a]a[ba][6a] c[cdc][bcb][ab] [cf][ef][ef][eb] c[cf][ef][ef] [eb][cb]a6 a---",
      chords:"F G Em Am F G Em Am C"
    },
    {
      name:"最炫民族风",bpm:120,level:3,transpose:-1,artist:"凤凰传奇",
      melody:"6[65]6[6a] [bc]b[ab]c -[66][65][bc] b[ab]c- [a6][6a]b[55] [35][32]1- [a6][bc][ba][53] 6---",
      chords:"F C G Am F C G Am"
    },
    {
      name:"甜蜜蜜",bpm:96,level:2,transpose:1,artist:"邓丽君",
      melody:"3[56]3[-1] [2-1][235]3- [22][223][211][WVV] 1[-2][3-2][325] 2--- 3[56]3[-1] [2-1][235]3- 2[21]1-",
      chords:"C C G Em G C C C"
    },
    {
      name:"后来",bpm:78,level:2,transpose:2,artist:"刘若英",
      melody:"2-1[-1] [12][34]3[-3] [42][12][2Z][Z1] [1WW]Z1[12] [3ZZ]Z-[1Z] W[-W][54][34] 5[-Z]1[43] 4[44][32][1Z2] 1---",
      chords:"G C G Am Em F C G C"
    },
    {
      name:"月亮代表我的心",bpm:81,level:1,transpose:0,artist:"邓丽君",
      melody:"V1[35]a -7[35]5 [67]a6- 5-[32]1 1[13]21 1[12]3[26] 7[ab]a- [76]5a.",
      chords:"C Em F C F C G C"
    },
    {
      name:"沧海一声笑",bpm:96,level:1,transpose:-2,artist:"许冠杰",
      melody:"a-65 3-2- 6-53 2-1- 1[12]3[56] a--[a6] 5[32]1- 2--- a65[32] 1---",
      chords:"C G Am Em C Am F G G C"
    },
    {
      name:"天空之城",bpm:88,level:2,transpose:-2,artist:"久石让",alias:"伴随着你 君をのせて",meter:4,
      melody:"[67]a[-7]a c7-- 3[66][-5]6 a5-- [33]4[-3]4 a3-- [aa][77]J7 7--[67] a[-7]ac b---",
      chords:"Am Em F C Dm Am Dm E Am G"
    },
    {
      name:"虫儿飞",bpm:96,level:1,transpose:2,artist:"郑伊健",
      melody:"3[33]45 3[-2]2- 1[11]23 3[-Z]Z- W32- W32- W32[-1] 1---",
      chords:"C G Am Em F C G C"
    },
    {
      name:"世上只有妈妈好",bpm:89,level:1,transpose:-1,
      melody:"6[-5]35 a6[56]5 3[56]5[32] 1--- 2[23]2[12] 3[56]5- 3[21]2- 1---",
      chords:"Am F C C Dm Am G C"
    },
    {
      name:"我和我的祖国",bpm:125,level:2,transpose:1,artist:"李谷一",meter:3,
      melody:"565 432 1-- 5-- 13a 76[63] 5-- --- 676 543 2-- 6-- ZWV 51[-2] 3-- ---",
      chords:"C G C C C G C C F C Dm Dm G G C C"
    },
    {
      name:"成都",bpm:88,level:2,transpose:2,artist:"赵雷",
      melody:"3[55]5[35] 6[63][21]1 [12]53[-3] 3[55][35]6 [63]3[21]1 [V2]3[21][VW] 1[12]2[2W] 3.3-",
      chords:"C Am F C G Am Dm C"
    },
    {
      name:"东方红",bpm:96,level:1,transpose:-3,
      melody:"5[56]b- a[a6]b- 55[66][65] a[a6]b- 5ba[76] 55b[cb] a[a6][bc][ba] [ba][76]5- 5---",
      chords:"G C F G G G F G C"
    },
    {
      name:"大鱼",bpm:85,level:2,transpose:1,artist:"周深",
      melody:"[35]a[-7]3 [32]1[12]3 [32]1[6a][76] [52]3-[35] a[-7]3[32] 1[12]3- [23]W[23][WV] W-3-",
      chords:"F G Em Am F G Em Am"
    },
    {
      name:"小燕子",bpm:90,level:1,transpose:1,
      melody:"[35][a6]5- [35][65]3- [32][13]2[12] [ba][6a]5- 3[-5]6[56] a[b5]6- [32]12- 2[23]55 a[bc]5- [35][a6]5-",
      chords:"C C Dm C C Am G G C C"
    },
    {
      name:"小毛驴",bpm:116,level:1,transpose:0,
      melody:"[11][13][55][55] [66][66]5- [44][43][33][32] [22][22]1- [11][13][55][55] [66][66]5- [44][43][33][32] [22][22]1-",
      chords:"C F G C C F G C"
    },
    {
      name:"粉刷匠",bpm:124,level:2,transpose:2,
      melody:"5353 535- 4242 432- 5353 535- 4242 1--- 2234 5543 2421 2--- 5353 535- 4242 1---",
      chords:"C C G G C C G C G C G G C C G C"
    },
    {
      name:"找朋友",bpm:128,level:1,transpose:3,
      melody:"5656 565- 5a76 553- 5534 553- 5534 553- 2432 121-",
      chords:"F C G C F C F C G C"
    },
    {
      name:"那些年",bpm:92,level:2,transpose:-1,artist:"胡夏",
      melody:"[55][7a]a[55] -[55][ab]b [b5]5-[bc] b[aa]-[a7] [a7][56]b- [22][34][34][65] [43][45][52][71] [a7][54][34]5 [6c][ba][ab]-",
      chords:"C G Am Em F G Am F G"
    },
    {
      name:"雪绒花",bpm:114,level:1,transpose:2,alias:"Edelweiss",meter:3,
      melody:"3-5 b-- a-5 4-- 4-4 5-a 7-- 5-- 3-5 b-- a-5 4-- 4-6 65[43] 1-- ---",
      chords:"C G C F F C G G C G C F F G C C"
    },
    {
      name:"哆来咪",bpm:115,level:2,transpose:0,alias:"Do Re Mi 音乐之声",meter:4,
      melody:"1[-2]3[-1] [13]3-- 2[-3][44][32] 4--- 3[-4]5[-3] [35]5-- 4[-5][66][54] 6--- 5[12][34]5 6[23][45]6 7[34][56]7 a-75",
      chords:"C C G G C C F F C Dm G C"
    },
    {
      name:"友谊地久天长",bpm:94,level:1,transpose:0,alias:"Auld Lang Syne",meter:4,
      melody:"V11[-1] 32[12]3 1-3[35] 6--6 53[31]2 1-1[6a] a-65 3-31 2[12]31 W-WV 1---",
      chords:"C C C F C C F C G F C"
    },
    {
      name:"绿袖子",bpm:112,level:2,transpose:-2,alias:"Greensleeves",meter:3,
      melody:"6a- b-c [dc]b7 5-6 7-a 6-6 [Y6]7Y 3-- 6a- b-c [dc]b7 5-6 7-a [76]Y7 6--",
      chords:"Am C G Em G Am E E Am C G Em G E Am"
    },
    {
      name:"斯卡布罗集市",bpm:107,level:1,transpose:0,alias:"Scarborough Fair",meter:3,
      melody:"2-2 6-- 6-3 454 3-- 2-- 6-a b-- a-6 7-5 6-- --- b-b b-a 6-6 543 2-- ---",
      chords:"Dm Dm Am Dm Am Dm Am Dm Am G Am Am Dm C Dm C Dm Dm"
    },
    {
      name:"喀秋莎",bpm:112,level:2,transpose:-3,alias:"Katyusha",meter:4,
      melody:"6[-7]a[-6] [aa][76]7- 3[-7]b[-7] [bb][a7]6- c-[ed][ec] [dc][76]a- 3d[7c]6 [77][a7]6-",
      chords:"Am E E Am Am Dm E Am"
    },
    {
      name:"啊朋友再见",bpm:107,level:2,transpose:-1,alias:"Bella Ciao",meter:4,
      melody:"[36][7a]6- [36][7a]6- [36][7a]76 [a7][6c][cc]c [cb][cd]d- [dc][ba]cb [ba][76]7- [7a][7Y]6-",
      chords:"Am Am Am Am Dm Am E Am"
    },
    {
      name:"莫斯科郊外的晚上",bpm:88,level:2,transpose:2,
      melody:"[W1]3[1Z]W 5[43]Z[12] [25]5[21]4 3--- [Z3]6[53]4 3[21]3[21] [W1]3[1Z]W Z---",
      chords:"Am C Dm E Am Dm Am E"
    },
    {
      name:"小白船",bpm:110,level:1,transpose:3,meter:3,
      melody:"5-3 5-3 5-6 5-- 3-2 1-2 3-- --- 5-3 5-3 5-6 a-- 5-6 5-3 2-- ---",
      chords:"C C F C G C C C C C F C F C G G"
    },
    {
      name:"幸福拍手歌",bpm:108,level:2,transpose:1,alias:"如果感到幸福你就拍拍手",meter:4,
      melody:"[VV][11][11][11] [1Z]1[23]3 2-.. [VV][22][22][22] [21]2[34]4 3-.. [33][44][44][66] [65]4[35]5 [54]3[23]4 3[32]1-",
      chords:"C G G G G C F C G C"
    },
    {
      name:"春天在哪里",bpm:118,level:2,transpose:1,alias:"嘀哩嘀哩",meter:4,
      melody:"[44][44]4[45] [66]6.[22] [22][22]5- [11][11]1[12] [33]3.[55] [55][55]2- [56][56][54][31] 253- [56][56][54][31] 551-",
      chords:"F F G G C G C G F C"
    },
    {
      name:"洋娃娃和小熊跳舞",bpm:120,level:2,transpose:2,
      melody:"[12][34][55][54] [33][32]1- [12][34][55][54] [33][32]1- [66][65]4[43] [55][54]3[32] [12][34][55][54] [33][32]1-",
      chords:"C C C C F G C C"
    },
    {
      name:"小红帽",bpm:115,level:2,transpose:0,
      melody:"[12][34]5[31] 5[43]4[23] [45][65]4[32] 1--- [55][65]4[23] [44][54]3[12] [33][43]2[45] 1---",
      chords:"C C F C C C G C"
    },
    {
      name:"哦！苏珊娜",bpm:103,level:2,transpose:2,alias:"Oh Susanna",meter:4,
      melody:"[12][35]5[65] [31]2[31]W V[12][35]5 [65][31]2[31] 1--- 44[66]6 5[35]3[12] 3[55][65][31] 2[31]1-",
      chords:"C C C G C F C G C"
    },
    {
      name:"老麦克唐纳有个农场",bpm:115,level:1,transpose:1,alias:"Old MacDonald 王老先生有块地",meter:4,
      melody:"111V WWV- 3322 1--- 111V WWV- 3322 1--- [VV][11][11]1 [VV][11][11]1 111V WWV- 3322 1---",
      chords:"C F G C C F G C C C C F G C"
    },
    {
      name:"G大调小步舞曲",bpm:97,level:2,transpose:-2,artist:"佩措尔德",alias:"巴赫 Minuet in G",meter:3,
      melody:"b[56][7a] b55 c[a7][ab] c55 a[ba][76] 7[a7][65] J[56][76] 2--",
      chords:"G G C G C G D D"
    },
    {
      name:"蓝色多瑙河",bpm:123,level:1,transpose:0,artist:"约翰·施特劳斯",alias:"Blue Danube",meter:3,
      melody:"1-3 5-- 5-- .ee .ee 3-5 7-- 7-- .dd .dd 2-4 6-- 6-- .dd .dd 2-4 6-- 5--",
      chords:"C C C C C Em Em Em G G Dm Dm Dm G G Dm Dm G"
    },
    {
      name:"天鹅湖",bpm:93,level:2,transpose:0,artist:"柴可夫斯基",
      melody:"3-WZ 1231 31[-3]1 W-1W P-1W V-WZ 3--- 3-WZ 1231 31[-3]1 W---",
      chords:"Am Am Am Am Dm E E Am Am E Am"
    },
    {
      name:"G大调弦乐小夜曲",bpm:100,level:2,transpose:0,artist:"莫扎特",alias:"Eine kleine Nachtmusik",meter:4,
      melody:"1-[V1]V [1V]1-3 5-4[24] 2[42]ZV [13][55][55][55] [6J][55][55][55] [6J][55][55][55] [654]2[321]1",
      chords:"C C G G C G G C"
    },
    {
      name:"婚礼进行曲",bpm:98,level:1,transpose:2,artist:"瓦格纳",alias:"婚礼合唱 新娘进行曲",meter:4,
      melody:"V11[-1] V22- V13[-3] [32]1[21]Z V11[-1] V22- V13[-5] [32]1--",
      chords:"C G C G C G C C"
    },
    {
      name:"命运交响曲",bpm:104,level:2,transpose:0,artist:"贝多芬",alias:"第五交响曲",meter:4,
      melody:"555L ---- 4442 ---- 555L [66]4[55]L [44]2[33]1 V---",
      chords:"Cm Cm G G Cm Fm G Cm"
    },
    {
      name:"He's a Pirate",bpm:117,level:3,transpose:-2,artist:"克劳斯·巴德尔特",alias:"加勒比海盗 他是海盗",meter:4,
      melody:"[35]66[67] a[aa]b[77] [65][56]6- [35]66[6a] b[bb]c[dd] [cb]c[66]7 [a7]a6[56] 6---",
      chords:"Am F G Am Dm F E Am"
    },
    {
      name:"我心永恒",bpm:89,level:1,transpose:-6,artist:"席琳·迪翁",alias:"My Heart Will Go On 泰坦尼克号",meter:4,
      melody:"a--- b--- e[ed]cb -[cd]cb a[7a]76 5--- a--- b--- e[ed]cb -[cd]cb a[7a]7[7a] bcba",
      chords:"Am G F G Am G Am G F G F C"
    },
    {
      name:"Faded",bpm:92,level:2,transpose:0,artist:"Alan Walker",alias:"褪色 艾伦沃克",meter:4,
      melody:"666a 3332 aaa7 7775 666a 3335 aaa7 7775 666a 3332 aaa7 7---",
      chords:"Am F C G Am F C G Am F C G"
    },
    {
      name:"隐形的翅膀",bpm:87,level:2,transpose:2,artist:"张韶涵",
      melody:"[35]a[7a]7 [65][6a][32]1 [11][11][56][523] [21]2[12]- [35]a[7a]7 [65][6a][32]1 [11][11][56][52] 3[21]1-",
      chords:"F G C G F G C C"
    },
    {
      name:"Baby Shark",bpm:113,level:2,transpose:0,alias:"鲨鱼宝宝",
      melody:"[12]4[44][44] [44]4[12]4 [44][44][44]4 [12]4[44][44] [44]4[44]3 [12]4[44][44] [44]4[44]3 1---",
      chords:"F F F F C F F C"
    },
    {
      name:"Wellerman",bpm:115,level:2,transpose:-6,alias:"水手号子",meter:4,
      melody:"f-f[-d] [ee]c[cc]d b[bc]df cc-- f-f[dd] [ee]c[cc]c ba76 ---- [36][66][67]a [ac]cc[ba] [a7][76]6-",
      chords:"F C Dm Am F C E Am Am Dm Am"
    },
    {
      name:"一剪梅",bpm:87,level:2,transpose:2,artist:"费玉清",
      melody:"W6[56][35] [35]652 [23]5[32]3 [a6][56]6[a6] [56]6[56][32] 33-- W6[56][35] [35]652 [23]5[32]3 -[35]56",
      chords:"Am Am G Am Dm Em Am Am G Am"
    },
    {
      name:"奇异恩典",bpm:100,level:1,transpose:2,alias:"Amazing Grace",meter:3,
      melody:"V-1 3[13]2 1-W V-- V-1 3[13]2 5-- --- 3-5 3[13]2 1-W V-- V-1 3[13]2 1-- ---",
      chords:"C C Am C C C G G C C Am C C G C C"
    },
    {
      name:"平安夜",bpm:92,level:1,transpose:0,alias:"Silent Night",meter:3,
      melody:"5[-6]5 3-- 5[-6]5 3-- b-b 7-- a-a 5-- 6-6 a[-7]6 5[-6]5 3-- 6-6 a[-7]6 5[-6]5 3--",
      chords:"C C C C G G C C F F C C F F C C"
    }
  ];

  function compile(track,index) {
    const meter = track.meter || 4;
    const seconds = 60 / track.bpm;
    const notes = [];
    const harmony = track.chords.split(" ");
    const chordBeats=track.chordBeats||meter;
    let beat=0;
    track.melody.split(" ").forEach((bar,i)=>{
      const tokens = bar.match(/\[[^\]]+\]|./g);
      if(tokens.length!==meter) throw Error(track.name+" bar "+(i+1));
      for(const token of tokens) {
        const nextBeat=beat+1;
        const run = token.replace(/[\[\]]/g,"");
        for(const ch of run) {
          const beats=1/run.length;
          if(ch==="-") notes[notes.length-1].beats+=beats;
          else if (ch!==".") {
            if(!Number.isFinite(pitch[ch]))throw Error(track.name+" note "+ch);
            notes.push({start:beat, beats, pitch:pitch[ch]+track.transpose});
          }
          beat+=beats;
        }
        // Anchor each new beat exactly, including after triplets.
        beat=nextBeat;
      }
    });
    // Keep repeated notes moving and prefer a step in the melodic direction.
    const patterns=[[1,2,0,2,1,3,1,3],[0,2,1,3,1,0,2,1],[1,0,2,3,1,2,0,3]];
    const pattern=patterns[index%3];
    notes.forEach((n,i)=>{
      n.time = n.start*seconds;
      n.hold = n.beats>=1.95 ? (n.beats-.48)*seconds : 0;
      const last=notes[i-1];
      let lane = pattern[i%8];
      if(last) {
        let dir=Math.sign(n.pitch-last.pitch);
        if(dir!==0 && (last.lane+dir)>=0 && (last.lane+dir)<=3)
          lane=last.lane+dir;
        if(lane===last.lane) lane=(lane+1+(i%2))%4;
        if(n.time-last.time<.36 && Math.abs(lane-last.lane)===3) lane=last.lane===3?1:2;
      }
      n.lane=lane;
    });
    if(harmony.length*chordBeats!==beat)throw Error(track.name+" harmony length");
    return Object.assign({},track,{notes,seconds,harmony,meter,chordBeats,length:beat*seconds});
  }
  return tracks.map(compile);
})();
