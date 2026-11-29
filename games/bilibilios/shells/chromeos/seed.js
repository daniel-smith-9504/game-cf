/* ===========================================================
   ChromeOS · seed.js —— 虚拟文件系统种子与路径
   /home/chronos/user/我的文件/{下载, 相机, 图片, 文档}  ChromeOS 用户数据
   /home/user                                         Linux 开发环境（penguin 容器）主目录
   /media/fuse/drivefs/root                           Google 云端硬盘（模拟，"我的云端硬盘"）
   =========================================================== */
(function () {
  'use strict';
  OSSim.ns = OSSim.ns || {};
  const NS = OSSim.ns.chromeos = OSSim.ns.chromeos || {};

  NS.PATHS = {
    user: '/home/chronos/user',
    my: '/home/chronos/user/我的文件',
    dl: '/home/chronos/user/我的文件/下载',
    cam: '/home/chronos/user/我的文件/相机',
    pics: '/home/chronos/user/我的文件/图片',
    docs: '/home/chronos/user/我的文件/文档',
    trash: '/home/chronos/user/我的文件/.Trash',
    linux: '/home/user',
    drive: '/media/fuse/drivefs/root'
  };

  const img = id => ({ $file: true, data: 'svgphoto:' + id, mime: 'image/jpeg' });

  NS.seed = function () {
    return {
      home: {
        chronos: {
          user: {
            '我的文件': {
              '下载': {
                '欢迎使用 Chromebook.txt': '欢迎使用 Chromebook！\n\n几个小技巧：\n· 点击左下角的圆形按钮打开启动器，直接输入就能搜索应用、文件和设置，也能算算式（试试 12*7+3）。\n· 点击右下角的时间打开快速设置：Wi-Fi、蓝牙、夜灯、深色主题、屏幕截图都在这里。\n· 按 Alt+` 在窗口之间切换；按 F3（或文件架上的桌面按钮）进入概览，可以新建虚拟桌面。\n· 把窗口拖到屏幕左右边缘即可贴靠半屏，两个窗口会组成贴靠组。\n· 截屏：Ctrl+Shift+S，截图保存在“下载”文件夹。\n\n本系统是界面复刻学习作品，与 Google 无关。\n',
                '海边日落.jpg': img('sunset'),
                '会议记录.txt': '项目周会 · 11 月 18 日\n\n参会：林夏、周宁、陈一帆\n\n1. 新版首页设计稿本周五前定稿\n2. 测试环境下周一部署\n3. 用户访谈：整理 12 份记录，提炼 5 个痛点\n\n待办：\n- [ ] 林夏：更新需求文档\n- [ ] 周宁：联系设计评审\n- [x] 陈一帆：准备测试账号\n',
                '旅行计划.md': '# 云南七日游\n\n## 行程\n1. 昆明：滇池、翠湖看海鸥\n2. 大理：洱海骑行、喜洲古镇\n3. 丽江：古城、玉龙雪山\n\n## 预算\n| 项目 | 金额 |\n| --- | --- |\n| 机票 | 2400 |\n| 住宿 | 1800 |\n| 餐饮 | 1200 |\n\n> 记得带防晒霜和外套。\n',
                '月度预算.csv': '类别,预算,实际\n餐饮,1500,1380\n交通,400,352\n住房,3200,3200\n娱乐,600,712\n学习,300,268\n',
                '个人主页.html': '<!DOCTYPE html>\n<html lang="zh-CN"><head><meta charset="utf-8"><title>林夏的个人主页</title>\n<style>body{font-family:sans-serif;max-width:640px;margin:40px auto;line-height:1.7;color:#223}h1{color:#3a5bb0}a{color:#3a5bb0}</style></head>\n<body><h1>你好，我是林夏</h1><p>一名喜欢旅行和摄影的产品设计师。</p><h2>最近在做</h2><ul><li>无障碍设计规范</li><li>城市夜景摄影集</li></ul><p>这是一个保存在 Chromebook“下载”文件夹里的本地网页。</p></body></html>\n'
              },
              '相机': {
                'IMG_20261102_093012.jpg': img('flowers'),
                'IMG_20261109_171544.jpg': img('beach')
              },
              '图片': {
                '城市夜景.jpg': img('city'),
                '极光.jpg': img('aurora'),
                '雪山.jpg': img('mountain')
              },
              '文档': {
                '读书笔记.txt': '《设计心理学》读书笔记\n\n· 示能（affordance）：物体让人知道它能被怎样使用。\n· 意符（signifier）：告诉人们该在哪里操作的信号。\n· 反馈要及时、信息量合适。\n· 概念模型：用户心里对系统如何工作的理解。\n',
                '简历.md': '# 林夏\n\n产品设计师 · 5 年经验\n\n## 技能\n- 交互设计、可用性测试\n- 设计系统搭建\n\n## 经历\n- 2022 至今：某科技公司 · 高级产品设计师\n- 2019-2022：某互联网公司 · 交互设计师\n'
              },
              '.Trash': { $hidden: true }
            },
            '.config': { $hidden: true }
          }
        },
        user: {
          '.bashrc': { $file: true, hidden: true, data: '# ~/.bashrc: executed by bash(1) for non-login shells.\ncase $- in\n    *i*) ;;\n      *) return;;\nesac\nHISTCONTROL=ignoreboth\nalias ll=\'ls -alF\'\nalias la=\'ls -A\'\nalias l=\'ls -CF\'\n' },
          '.profile': { $file: true, hidden: true, data: '# ~/.profile: executed by the command interpreter for login shells.\nif [ -n "$BASH_VERSION" ]; then\n    if [ -f "$HOME/.bashrc" ]; then\n\t. "$HOME/.bashrc"\n    fi\nfi\n' },
          'README.md': '# Linux 开发环境\n\n这是 Chromebook 上的 Debian 12 (bookworm) 容器，主机名 penguin。\n\n- 用 `sudo apt install <软件包>` 安装软件\n- 这个目录在“文件”应用里显示为“Linux 文件”\n',
          'hello.py': '#!/usr/bin/env python3\n# 一个简单的示例脚本\n\ndef greet(name):\n    return f"你好，{name}！"\n\nif __name__ == "__main__":\n    print(greet("Chromebook"))\n',
          'projects': {
            'demo': {
              'index.html': '<!DOCTYPE html>\n<html><head><meta charset="utf-8"><title>Demo</title></head>\n<body><h1>Hello from penguin!</h1><p>在 Linux 容器里写的网页。</p></body></html>\n',
              'main.c': '#include <stdio.h>\n\nint main(void) {\n    printf("Hello, penguin!\\n");\n    return 0;\n}\n',
              'Makefile': 'all: main\n\nmain: main.c\n\tgcc -O2 -o main main.c\n\nclean:\n\trm -f main\n'
            }
          }
        }
      },
      media: { fuse: { drivefs: { root: {
        '项目方案.txt': '项目方案（共享给团队）\n\n目标：提升新用户七日留存\n方案：引导流程重做、首周任务卡片、推送节奏调整\n里程碑：12 月中旬灰度，1 月全量\n',
        '课程表.csv': '时间,周一,周二,周三,周四,周五\n上午,设计思维,用户研究,设计思维,原型,评审\n下午,可视化,无障碍,前端基础,可视化,自习\n',
        '照片': { '海滩.jpg': img('beach'), '日落.jpg': img('sunset') },
        '团队共享': { '品牌规范.md': '# 品牌规范\n\n- 主色：靛蓝\n- 圆角：12px\n- 字体：无衬线\n' }
      } } } },
      etc: {
        hostname: 'penguin\n',
        'os-release': 'PRETTY_NAME="Debian GNU/Linux 12 (bookworm)"\nNAME="Debian GNU/Linux"\nVERSION_ID="12"\nVERSION="12 (bookworm)"\nVERSION_CODENAME=bookworm\nID=debian\nHOME_URL="https://www.debian.org/"\n',
        apt: { 'sources.list': 'deb https://deb.debian.org/debian bookworm main\ndeb https://deb.debian.org/debian bookworm-updates main\ndeb https://security.debian.org/debian-security bookworm-security main\n' }
      },
      tmp: {},
      usr: { bin: {}, share: {} },
      root: {}
    };
  };

  /* 首次启动：把种子里的 SVG 场景照片栅格化成真正的 JPEG（大小、编辑、截图都和真照片一样） */
  NS.rasterizeSeeds = async function (fs) {
    const todo = [];
    ['/home/chronos/user', '/media/fuse/drivefs/root'].forEach(base => fs.walk(base, st => {
      if (!st.isDir && st.size < 64) { try { const d = fs.read(st.path); if (/^svgphoto:/.test(d)) todo.push([st.path, d.slice(9)]); } catch (e) {} }
    }));
    for (const [p, id] of todo) {
      try {
        const im = await OSSim.u.loadImage(NS.photoUrl(id));
        const c = document.createElement('canvas'); c.width = 1600; c.height = 1000;
        c.getContext('2d').drawImage(im, 0, 0, 1600, 1000);
        fs.write(p, c.toDataURL('image/jpeg', 0.86), { mime: 'image/jpeg' });
      } catch (e) { fs.write(p, NS.photoUrl(id), { mime: 'image/svg+xml' }); }
    }
  };
})();
