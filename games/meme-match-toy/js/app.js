/* ==========================================================================
   app.js · 全局UI状态机与交互绑定
   串联：首页营地 / 备战库(主将＆技能卡＆规则) / 永久强化 / 25关地图 /
         战斗HUD＆弹幕 / 局内三选一肉鸽 / 联机大厅(排位＆房间码＆镜像码)
   ========================================================================== */
(function (global) {
  const G = (global.MemeGame = global.MemeGame || {});

  const $ = id => document.getElementById(id);

  const App = {
    match3: null,
    battle: null,
    rafId: null,
    lastTs: 0,
    homeTime: 0,
    inBattle: false,
    rogueRefreshLeft: 1,
    activeArmoryTab: 'heroes',
    stageMapPage: 0,
    pvpSelectedOpp: null,
    currentPvpContext: null,
    lastFriendRoomCode: '',
    rematchState: 'idle',
    rematchRoomCode: null,
    rematchInvite: null,
    toastTimer: null,

    init() {
      G.Storage.init();
      G.Audio.enabled = G.Storage.data.settings.sfx;
      G.Audio.bgmEnabled = G.Storage.data.settings.bgm !== false;
      G.Audio.bgmVolume = G.Storage.data.settings.bgmVol != null ? G.Storage.data.settings.bgmVol : 0.45;
      G.Audio.preloadMemeClips && G.Audio.preloadMemeClips();
      G.Audio.initBgmUnlock && G.Audio.initBgmUnlock();
      G.Audio.playBgm && G.Audio.playBgm('home');

      // 初始化 B站 Toy JS SDK（安全区适配 / 云存档同步 / 关联视频一键三连状态 / 页面关闭收尾）
      if (G.ToySDK && G.ToySDK.init) {
        if (G.ToySDK.onSanlianChange) {
          G.ToySDK.onSanlianChange((st, diff) => this._handleSanlianStateChange(st, diff));
        }
        G.ToySDK.init({
          onCloudLoaded: cloudData => {
            if (G.Storage && G.Storage.mergeCloudSave) {
              const merged = G.Storage.mergeCloudSave(cloudData);
              if (merged) this.showToast('☁️ 已从 B站 Toy 云存档同步进度！');
            }
          }
        }).then(() => {
          if ($('toy-env-status')) $('toy-env-status').textContent = G.ToySDK.envLabel;
          if ($('toy-sdk-status')) $('toy-sdk-status').textContent = G.Storage.backendLabel;
          this._syncSanlianBattleSlot();
        });
      }

      this.match3 = new G.Match3Engine($('board-canvas'), {
        onMatchResolved: payload => this.battle.onMatchResolved(payload),
        onTurnEnd: () => {}
      });

      this.battle = new G.BattleEngine($('battle-canvas'), {
        onHudUpdate: hud => this.renderBattleHUD(hud),
        onCombo: combo => this.showComboBadge(combo),
        onDanmaku: (key, combo) => this.spawnDanmaku(key, combo),
        onWaveClear: (nextIdx, total) => this.openRogueModal(nextIdx, total),
        onApexSummon: (hero, imgIdx) => this.showApexCutin(hero, imgIdx),
        onSsrReady: hero => this.onSsrCardReady(hero),
        onUltimateCutin: hero => this.triggerUltimateSideCutin(hero),
        onSideReact: (hero, level, combo) => this.triggerSideComboPeek(hero, level, combo),
        onBossState: boss => this.syncSideWings(boss),
        onBossSkill: (boss, skillLabel) => this.onBossSkillCast(boss, skillLabel),
        onBattleEnd: summary => this.handleBattleEnd(summary)
      });

      this._bindUI();
      this._bindViewportResizeObserver();
      this.refreshHomeUI();
      this._preloadTachieImages();
      this._startLoop();

      // 初始化实时联机 WebSocket 与全服排名服务（Docker: smdx.yunshaotech.com/memematch）
      if (G.Net && G.Net.init) {
        G.Net.init({
          onStatus: st => {
            this._updateNetStatusUI(st);
            if (st && !st.connected && this.rematchState === 'waiting') {
              this.rematchState = 'idle';
              this._renderResultRematchUI();
              this.showToast('⚠️ 联机连接短暂断开，请重新点击「再来一局」');
            }
          },
          onProfileSynced: () => {
            this.refreshHomeUI();
            if ($('modal-pvp') && !$('modal-pvp').classList.contains('hidden')) {
              this._refreshPvpProfileCard();
            }
            if (this.rematchState === 'connecting' && this.rematchRoomCode && G.Net && G.Net.connected) {
              this.rematchState = 'waiting';
              this._renderResultRematchUI();
              G.Net.joinPrivateRoom(this.rematchRoomCode, { isRematch: true });
            }
          },
          onQueueWaiting: msg => this._onQueueWaiting(msg),
          onQueueCancelled: () => this._clearPvpWaitUI(),
          onRoomWaiting: msg => this._onRoomWaiting(msg),
          onRematchInvite: msg => this._onRematchInvite(msg),
          onRematchCancelled: msg => this._onRematchCancelled(msg),
          onMatchFound: msg => this._onLiveMatchFound(msg),
          onOppAction: action => {
            if (action && action.kind === 'danmaku' && action.text) {
              this.spawnCustomDanmaku('【对手】' + action.text, '#FF85A1');
              return;
            }
            if (this.inBattle && this.battle) this.battle.applyRemoteAction(action);
          },
          onOppDamage: msg => {
            if (this.inBattle && this.battle) this.battle.applyRemoteDamage(msg);
          },
          onSyncState: msg => {
            if (this.inBattle && this.battle) this.battle.applyRemoteSync(msg);
          },
          onMatchOver: msg => {
            if (this.inBattle && this.battle) {
              this.battle.finishFromServer(msg);
            } else {
              this.refreshHomeUI();
            }
          },
          onDisconnectInMatch: () => {
            if (this.inBattle && this.battle && !this.battle.finished) {
              this.showToast('⚠️ 联机连接中断，已为你结算当前对局');
              this.battle.finishFromServer({
                win: this.battle.playerHp >= this.battle.oppHp,
                reason: 'disconnect',
                eloDelta: 0,
                newElo: G.Storage.data.pvp.elo,
                wins: G.Storage.data.pvp.wins,
                losses: G.Storage.data.pvp.losses,
                newRank: G.Net.serverRank || 0
              });
            }
          },
          onError: text => this.showToast(`⚠️ ${text}`)
        });
      }

      // 可选调试预览参数（?preview=ssr / rogue / doroguga / stages / ssr_ready），不影响真实本地存档
      try {
        const pv = new URLSearchParams(global.location.search).get('preview');
        if (pv === 'ssr' || pv === 'rogue' || pv === 'doroguga' || pv === 'stages' || pv === 'ssr_ready' || pv === 'victory') {
          setTimeout(() => {
            if (pv === 'stages') {
              this.openStageMap(1);
              return;
            }
            if (pv === 'victory') {
              const st = G.STAGES[Math.min(G.STAGES.length - 1, Math.max(0, (G.Storage.data.maxClearedStage || 1) - 1))];
              this.startPveStage(st.id);
              this.battle.paused = true;
              this._showPreviewVictoryModal(st);
              return;
            }
            if (pv === 'doroguga' || pv === 'ssr_ready') {
              const prevSel = G.Storage.data.selectedHero;
              G.Storage.data.selectedHero = 'doroguga';
              G.Sprites.preloadHeroSprites && G.Sprites.preloadHeroSprites('doroguga');
              this.startPveStage(26);
              G.Storage.data.selectedHero = prevSel;
              if (pv === 'ssr_ready') {
                this.battle.addApexCharge(this.battle.apexTarget);
                this.battle._syncHUD();
              }
              return;
            }
            this.startPveStage(Math.min(G.STAGES.length, (G.Storage.data.maxClearedStage || 0) + 1));
            if (pv === 'ssr') {
              const hero = G.HEROES.find(h => h.id === G.Storage.data.selectedHero) || G.HEROES[0];
              this.showApexCutin(hero, 1);
              clearTimeout(this._apexTimer);
            } else {
              this.openRogueModal(1, 3);
            }
          }, 120);
        }
      } catch (e) {}

      global.addEventListener('resize', () => {
        if (this.inBattle) {
          this.match3.resize();
          this.battle.resize();
        }
      });
    },

    _startLoop() {
      const tick = ts => {
        if (!this.lastTs) this.lastTs = ts;
        const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
        this.lastTs = ts;

        try {
          if (this.inBattle) {
            if (!this.battle.paused) {
              this.match3.update(dt);
              this.battle.update(dt);
            }
            this.match3.render();
            this.battle.render();
          } else {
            this.homeTime += dt;
            // 首页小屏动态演示按 30fps 绘制，画质一致但移动端发热与 GPU 占用减半
            this._homeDrawAcc = (this._homeDrawAcc || 0) + dt;
            if (this._homeDrawAcc >= 0.032) {
              this._homeDrawAcc = 0;
              const demoCv = $('home-demo-canvas');
              if (demoCv && G.Sprites.drawHomeDemoVideo) {
                if (!this._homeDemoCtx) this._homeDemoCtx = demoCv.getContext('2d');
                const info = G.Sprites.drawHomeDemoVideo(this._homeDemoCtx, demoCv.width, demoCv.height, this.homeTime);
                if (info) {
                  const tagEl = $('video-scene-tag');
                  const barEl = $('video-progress-fill');
                  const displayTag = info.shortCount || info.sceneLabel;
                  if (tagEl && tagEl.textContent !== displayTag) tagEl.textContent = displayTag;
                  if (barEl) barEl.style.width = info.progressPct.toFixed(1) + '%';
                }
              }
            }
          }
        } catch (err) {
          console.error('[MemeGame tick error]', err);
        }
        this.rafId = requestAnimationFrame(tick);
      };
      this.rafId = requestAnimationFrame(tick);
    },

      // 全局事件绑定
    _bindViewportResizeObserver() {
      let rafPending = false;
      const scheduleReflow = () => {
        if (rafPending) return;
        rafPending = true;
        global.requestAnimationFrame(() => {
          rafPending = false;
          if (this.inBattle) {
            this.match3 && this.match3.resize && this.match3.resize();
            this.battle && this.battle.resize && this.battle.resize();
          }
        });
      };
      if (typeof global.ResizeObserver === 'function') {
        try {
          const ro = new global.ResizeObserver(scheduleReflow);
          const vp = $('game-viewport');
          const bv = $('view-battle');
          if (vp) ro.observe(vp);
          if (bv) ro.observe(bv);
          this._viewportRO = ro;
        } catch (e) {}
      }
      if (global.visualViewport && global.visualViewport.addEventListener) {
        global.visualViewport.addEventListener('resize', scheduleReflow);
      }
    },

    // ============== 全局事件绑定 ==============
    _bindUI() {
      // 通用弹窗关闭
      document.querySelectorAll('[data-close]').forEach(btn => {
        btn.addEventListener('click', () => {
          G.Audio.click();
          const targetId = btn.dataset.close;
          $(targetId).classList.add('hidden');
          if (targetId === 'modal-pvp') this._cancelPvpWaiting();
          if (targetId === 'modal-sanlian') this._onSanlianModalClosed();
          this.refreshHomeUI();
        });
      });

      // 首页动态演示视频点击切换下一位主角实机演示镜头（1/5 ~ 5/5 含咕嘎×Doro合体＆SSR全屏大招）
      const demoCard = $('home-video-card');
      if (demoCard) {
        demoCard.addEventListener('click', () => {
          G.Audio.click();
          const sceneDur = (G.Sprites && G.Sprites.DEMO_SCENE_DUR) || 4.2;
          const totalScenes = (G.Sprites && G.Sprites.DEMO_SCENES && G.Sprites.DEMO_SCENES.length) || 5;
          const totalDur = sceneDur * totalScenes;
          const curIdx = Math.floor((((this.homeTime % totalDur) + totalDur) % totalDur) / sceneDur);
          this.homeTime = ((curIdx + 1) % totalScenes) * sceneDur + 0.05;
        });
      }

      // 首页入口
      $('btn-start-stage').addEventListener('click', () => {
        G.Audio.click();
        const nextId = Math.min(G.STAGES.length, (G.Storage.data.maxClearedStage || 0) + 1);
        this.startPveStage(nextId);
      });
      $('btn-stage-map').addEventListener('click', () => { G.Audio.click(); this.openStageMap(); });
      $('btn-open-pvp').addEventListener('click', () => { G.Audio.click(); this.openPvpLobby(); });
      $('btn-open-armory').addEventListener('click', () => { G.Audio.click(); this.openArmory('heroes', false); });
      $('btn-open-upgrade').addEventListener('click', () => { G.Audio.click(); this.openUpgrades(); });
      $('btn-open-settings').addEventListener('click', () => { G.Audio.click(); this.openSettings(); });
      // 首页晴空快捷按钮（梗卡与图鉴均采用独立纯净弹窗，梗卡内仅展示网梗技能卡！）
      $('home-avatar-btn') && $('home-avatar-btn').addEventListener('click', () => { G.Audio.click(); this.openArmory('heroes', false); });
      $('home-rank-pill') && $('home-rank-pill').addEventListener('click', () => { G.Audio.click(); this.openRanking('board'); });
      $('rail-stage-map') && $('rail-stage-map').addEventListener('click', () => { G.Audio.click(); this.openStageMap(); });
      $('rail-skills') && $('rail-skills').addEventListener('click', () => { G.Audio.click(); this.openArmory('skills', true); });
      $('rail-upgrade') && $('rail-upgrade').addEventListener('click', () => { G.Audio.click(); this.openUpgrades(); });
      $('rail-guide') && $('rail-guide').addEventListener('click', () => { G.Audio.click(); this.openArmory('gallery', true); });
      $('rail-pvp') && $('rail-pvp').addEventListener('click', () => { G.Audio.click(); this.openRanking('board'); });

      // 三档挑战难度切换（首页一键循环 + 选关页三按钮直选）
      const diffOrder = ['normal', 'hard', 'hell'];
      const diffHomeBtn = $('btn-diff-home');
      if (diffHomeBtn) {
        diffHomeBtn.addEventListener('click', () => {
          const cur = (G.Storage.data.settings && G.Storage.data.settings.difficulty) || 'hard';
          const next = diffOrder[(diffOrder.indexOf(cur) + 1) % diffOrder.length];
          this.setDifficulty(next);
        });
      }
      document.querySelectorAll('#stage-diff-bar [data-diff]').forEach(btn => {
        btn.addEventListener('click', () => this.setDifficulty(btn.dataset.diff));
      });
      document.querySelectorAll('#stage-range-tabs [data-range]').forEach(btn => {
        btn.addEventListener('click', () => {
          G.Audio.click();
          const r = btn.dataset.range;
          this.openStageMap(r === 'themes' ? 'themes' : (Number(r) || 0));
        });
      });

      // 音效与背景音乐 BGM 独立开关
      const toggleSound = () => {
        G.Storage.data.settings.sfx = !G.Storage.data.settings.sfx;
        G.Audio.enabled = G.Storage.data.settings.sfx;
        G.Storage.save();
        if (G.Audio.enabled) G.Audio.click();
        this.refreshSoundIcons();
      };
      const toggleBgm = () => {
        const next = G.Storage.data.settings.bgm === false;
        G.Storage.data.settings.bgm = next;
        G.Audio.setBgmEnabled && G.Audio.setBgmEnabled(next);
        G.Storage.save();
        if (G.Audio.enabled) G.Audio.click();
        this.refreshSoundIcons();
        this.showToast(next ? `🎵 已开启背景音乐（${G.Audio.getBgmTrackLabel ? G.Audio.getBgmTrackLabel() : 'BGM'}）` : '🔕 已关闭背景音乐 BGM');
      };
      $('btn-sound-home').addEventListener('click', toggleSound);
      $('btn-sound-battle').addEventListener('click', toggleSound);
      $('btn-bgm-home') && $('btn-bgm-home').addEventListener('click', toggleBgm);
      $('btn-bgm-battle') && $('btn-bgm-battle').addEventListener('click', toggleBgm);
      $('toggle-sfx').addEventListener('click', () => { toggleSound(); this.openSettings(); });
      $('toggle-bgm') && $('toggle-bgm').addEventListener('click', () => { toggleBgm(); this.openSettings(); });

      const bgmSlider = $('slider-bgm-vol');
      if (bgmSlider) {
        bgmSlider.addEventListener('input', () => {
          const pct = Math.max(0, Math.min(100, Number(bgmSlider.value) || 0));
          const vol = pct / 100;
          G.Storage.data.settings.bgmVol = vol;
          G.Audio.setBgmVolume && G.Audio.setBgmVolume(vol);
          if ($('bgm-vol-pct')) $('bgm-vol-pct').textContent = `${pct}%`;
        });
        bgmSlider.addEventListener('change', () => {
          G.Storage.save();
        });
      }

      $('toggle-danmaku').addEventListener('click', () => {
        G.Storage.data.settings.danmaku = !G.Storage.data.settings.danmaku;
        G.Storage.save();
        G.Audio.click();
        this.openSettings();
      });

      // B站 Toy SDK 快捷能力（均由用户点击手势触发！）
      $('btn-toy-sync-profile') && $('btn-toy-sync-profile').addEventListener('click', async () => {
        G.Audio.click();
        if (!G.ToySDK) return;
        const res = await G.ToySDK.syncUserProfile();
        if (!res.ok) {
          this.showToast(res.reason || '当前环境暂不支持同步 B站资料');
          return;
        }
        const nick = res.profile && res.profile.nickname;
        if (nick) {
          G.Storage.data.pvp.playerName = nick;
          G.Storage.save(true);
          if (G.Net && G.Net.syncProfile) G.Net.syncProfile(nick);
          const lvTag = typeof res.profile.level === 'number' ? ` (LV${res.profile.level})` : '';
          this.showToast(`🪪 已同步 B站昵称：【${nick}】${lvTag}`);
          this.refreshHomeUI();
        }
      });

      $('btn-toy-cloud-sync') && $('btn-toy-cloud-sync').addEventListener('click', async () => {
        G.Audio.click();
        if (!G.ToySDK || !G.ToySDK.available) {
          this.showToast('当前为本地预览模式，已保存至本地存档');
          G.Storage.save(true);
          return;
        }
        G.ToySDK.scheduleCloudSave(G.Storage.data, true);
        const res = await G.ToySDK.flushCloudSaveNow();
        if (res.ok) {
          this.showToast('☁️ 已成功同步至 B站 Toy 云存档！');
        } else if (res.rateLimited) {
          this.showToast('⏳ 云同步请求过于频繁，请稍后再试');
        } else {
          this.showToast('⚠️ 请先登录 B站账号后使用云存档同步');
        }
      });

      $('btn-toy-share') && $('btn-toy-share').addEventListener('click', () => {
        G.Audio.click();
        this.triggerToyShare('index.html');
      });

      $('btn-toy-poster') && $('btn-toy-poster').addEventListener('click', () => {
        G.Audio.click();
        this.triggerToyPoster();
      });

      $('btn-toy-qr-save') && $('btn-toy-qr-save').addEventListener('click', async () => {
        G.Audio.click();
        const imgEl = $('toy-qr-img');
        const dataUrl = imgEl && imgEl.src;
        if (!dataUrl || !dataUrl.startsWith('data:image')) return;
        if (G.ToySDK && G.ToySDK.raw() && (await G.ToySDK.isSupport('saveImageToAlbum'))) {
          try {
            await G.ToySDK.raw().saveImageToAlbum({ base64Data: dataUrl, hintMsg: '需要相册权限保存图片' });
            this.showToast('✅ 已保存到系统相册！');
            return;
          } catch (e) {}
        }
        try {
          const a = document.createElement('a');
          a.href = dataUrl;
          a.download = '萌梗消消大作战_分享图.png';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          this.showToast('💾 已触发本地图片下载！');
        } catch (e) {
          this.showToast('长按上方图片即可保存！');
        }
      });

      // 存档重置
      $('btn-reset-save').addEventListener('click', () => {
        G.Storage.reset();
        G.Audio.click();
        this.showToast('🗑 存档已重置，重新开启萌梗防线！');
        this.refreshHomeUI();
      });

      // 备战库 Tab
      document.querySelectorAll('[data-armory-tab]').forEach(tab => {
        tab.addEventListener('click', () => {
          G.Audio.click();
          this.openArmory(tab.dataset.armoryTab);
        });
      });

      // 联机段位排名 Tab & 去联机上分按钮
      document.querySelectorAll('[data-rank-tab]').forEach(tab => {
        tab.addEventListener('click', () => {
          G.Audio.click();
          this.openRanking(tab.dataset.rankTab);
        });
      });
      $('btn-rank-goto-pvp') && $('btn-rank-goto-pvp').addEventListener('click', () => {
        G.Audio.click();
        $('modal-ranking').classList.add('hidden');
        this.openPvpLobby();
      });

      // 联机大厅 Tab & 按钮
      document.querySelectorAll('[data-pvp-tab]').forEach(tab => {
        tab.addEventListener('click', () => {
          G.Audio.click();
          document.querySelectorAll('[data-pvp-tab]').forEach(t => t.classList.remove('active'));
          tab.classList.add('active');
          $('pvp-tab-ranked').classList.toggle('hidden', tab.dataset.pvpTab !== 'ranked');
          $('pvp-tab-room').classList.toggle('hidden', tab.dataset.pvpTab !== 'room');
        });
      });

      $('btn-pvp-quick-match').addEventListener('click', () => this.runPvpQuickMatch());
      $('btn-pvp-cancel-match') && $('btn-pvp-cancel-match').addEventListener('click', () => {
        G.Audio.click();
        this._cancelPvpWaiting();
        this.showToast('已取消实时匹配');
      });
      $('btn-pvp-bot-now') && $('btn-pvp-bot-now').addEventListener('click', () => {
        G.Audio.click();
        this._launchMirrorFallbackMatch();
      });
      $('btn-save-player-name') && $('btn-save-player-name').addEventListener('click', () => {
        G.Audio.click();
        this._saveNicknameFromInput($('input-player-name'));
      });
      $('btn-gen-room').addEventListener('click', () => {
        G.Audio.click();
        const prefixes = ['DORO', 'GUGA', 'FISH', 'WAWA'];
        const code = prefixes[Math.floor(Math.random() * prefixes.length)] + Math.floor(10 + Math.random() * 89);
        $('input-room-code').value = code;
      });
      $('btn-start-room').addEventListener('click', () => {
        G.Audio.click();
        const code = ($('input-room-code').value || 'DORO66').trim().toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 10);
        if (code.length < 3) {
          this.showToast('请输入 3~10 位字母或数字房间码！');
          return;
        }
        $('input-room-code').value = code;
        if (G.Net && G.Net.connected) {
          G.Net.joinPrivateRoom(code);
          return;
        }
        // 离线兜底：本地同种子镜像赛
        const rng = G.Storage.createSeededRng(code);
        const opp = {
          name: `房间 [${code}] 镜像对手`,
          heroId: G.HEROES[Math.floor(rng() * 4)].id,
          elo: G.Storage.data.pvp.elo,
          pace: 1.85,
          garbageRate: 0.4
        };
        $('modal-pvp').classList.add('hidden');
        this.startPvpBattle(opp, code, rng);
      });
      $('btn-copy-room-code') && $('btn-copy-room-code').addEventListener('click', () => {
        G.Audio.click();
        const code = (G.Net && G.Net.roomCode) || ($('input-room-code') && $('input-room-code').value) || 'DORO66';
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        this.showToast(`📋 已复制房间码【${code}】，发给好友输入即可真人 1v1！`);
      });
      $('btn-leave-room-wait') && $('btn-leave-room-wait').addEventListener('click', () => {
        G.Audio.click();
        this._cancelPvpWaiting();
        this.showToast('已退出好友房间等待');
      });

      $('btn-copy-my-ghost').addEventListener('click', () => {
        G.Audio.click();
        const code = G.Storage.data.pvp.lastGhostCode;
        if (!code) {
          this.showToast('先打 1 局联机对战，就能生成你的专属镜像约战码！');
          return;
        }
        $('input-ghost-code').value = code;
        if (navigator.clipboard && navigator.clipboard.writeText) {
          navigator.clipboard.writeText(code).catch(() => {});
        }
        this.showToast('📋 已复制你的镜像约战码，快发到 B站 评论区约战！');
      });

      $('btn-battle-ghost').addEventListener('click', () => {
        G.Audio.click();
        const raw = $('input-ghost-code').value;
        const decoded = G.Storage.decodeGhost(raw);
        if (!decoded) {
          this.showToast('❌ 镜像码格式无效（需以 MEME1: 开头）');
          return;
        }
        $('modal-pvp').classList.add('hidden');
        this.startPvpBattle(decoded, 'GHOST', null);
      });

      // 战斗操作按钮
      $('btn-pause').addEventListener('click', () => {
        G.Audio.click();
        this.battle.paused = true;
        this.match3.enabled = false;
        G.Audio.setBgmPaused && G.Audio.setBgmPaused(true);
        $('modal-pause').classList.remove('hidden');
      });
      $('btn-resume').addEventListener('click', () => {
        G.Audio.click();
        $('modal-pause').classList.add('hidden');
        this.battle.paused = false;
        this.match3.enabled = true;
        G.Audio.setBgmPaused && G.Audio.setBgmPaused(false);
      });
      $('btn-restart').addEventListener('click', () => {
        G.Audio.click();
        $('modal-pause').classList.add('hidden');
        if (this.battle.mode === 'pve') this.startPveStage(this.battle.stage.id);
        else this.startPvpBattle(this.battle.pvpOpponent, 'RETRY', null);
      });
      $('btn-quit-battle').addEventListener('click', () => {
        G.Audio.click();
        $('modal-pause').classList.add('hidden');
        this.exitToHome();
      });

      $('btn-speed').addEventListener('click', () => {
        G.Audio.click();
        this.battle.speedMult = this.battle.speedMult === 1 ? 1.8 : 1;
        $('btn-speed').textContent = this.battle.speedMult === 1 ? '1x' : '2x';
      });

      $('btn-hero-ult').addEventListener('click', () => {
        if (!this.battle.triggerHeroUltimate(false)) {
          const pct = Math.min(99, Math.floor(this.battle.ultCharge || 0));
          this.showToast(`⚡ 主将大招蓄力 ${pct}%，蓄满自动释放！`);
        }
      });

      // SSR 觉醒卡蓄满自动释放（点击展示当前进度提示）
      const ssrBtn = $('btn-ssr-card');
      if (ssrBtn) {
        ssrBtn.addEventListener('click', () => {
          if (!this.battle.triggerSsrFullscreenUlt()) {
            const pct = Math.min(99, Math.round(((this.battle.apexProgress || 0) / (this.battle.apexTarget || 46)) * 100));
            this.showToast(`👑 SSR卡蓄力 ${pct}%，蓄满后将自动释放觉醒大招！`);
          }
        });
      }
      // 关联视频 BV1FEUazcEHm 一键三连解锁弹窗按钮（必须由用户点击手势触发 navigate）
      $('btn-sanlian-go') && $('btn-sanlian-go').addEventListener('click', async () => {
        G.Audio.click();
        if (!G.ToySDK || !G.ToySDK.openSanlianVideo) return;
        const res = await G.ToySDK.openSanlianVideo();
        if (res && res.ok) {
          this.showToast(`📺 已前往 ${res.bvid}，点赞或三连后返回即自动刷新解锁！`);
        } else {
          this.showToast('打开视频失败，请稍后重试');
        }
      });

      $('btn-sanlian-refresh') && $('btn-sanlian-refresh').addEventListener('click', async () => {
        G.Audio.click();
        const btn = $('btn-sanlian-refresh');
        if (!G.ToySDK || !G.ToySDK.checkSanlianVideoStatus) return;
        if (btn) { btn.disabled = true; btn.textContent = '🔄 正在检测三连状态...'; }
        const st = await G.ToySDK.checkSanlianVideoStatus(true);
        if (btn) { btn.disabled = false; btn.textContent = '🔄 我已三连，立即刷新解锁'; }
        this._renderSanlianModal();
        if (st && st.fullTriple) {
          this.showToast('👑 已检测真·一键三连 MAX！《一键三连》满配强化生效！');
          $('modal-sanlian').classList.add('hidden');
          this._onSanlianModalClosed();
        } else if (st && st.unlocked) {
          this.showToast('🎉 已检测到点赞/互动，《一键三连》技能卡已解锁！');
          $('modal-sanlian').classList.add('hidden');
          this._onSanlianModalClosed();
        } else {
          this.showToast((st && st.message) || '尚未检测到点赞/三连，请先前往视频完成互动哦~');
        }
      });

      global.addEventListener('keydown', e => {
        if (e.code === 'Space' && this.inBattle && !this.battle.paused && this.battle.ssrReady) {
          const anyModalOpen = !($('modal-roguelike').classList.contains('hidden') && $('modal-pause').classList.contains('hidden') && $('modal-result').classList.contains('hidden') && (!$('modal-sanlian') || $('modal-sanlian').classList.contains('hidden')));
          if (!anyModalOpen) {
            e.preventDefault();
            this.battle.triggerSsrFullscreenUlt();
          }
        }
      });

      $('btn-hint-shuffle').addEventListener('click', () => {
        this.match3.showHint();
      });

      $('btn-rogue-refresh').addEventListener('click', () => {
        if (this.rogueRefreshLeft <= 0) return;
        this.rogueRefreshLeft--;
        G.Audio.click();
        this._renderRogueChoices();
      });

      // PvP 嘲讽表情快捷栏（真人联机时实时同步给对手！）
      document.querySelectorAll('.emote-btn').forEach(btn => {
        btn.addEventListener('click', () => {
          G.Audio.click();
          this.spawnCustomDanmaku('【我方】' + btn.dataset.emote, '#FFE46B');
          if (this.inBattle && this.battle && this.battle.isLivePvp()) {
            G.Net.sendBattleAction({ kind: 'danmaku', text: btn.dataset.emote });
          }
        });
      });
    },

    // ============== 首页刷新 ==============
    refreshHomeUI() {
      const save = G.Storage.data;
      const nextStageId = Math.min(G.STAGES.length, (save.maxClearedStage || 0) + 1);
      const nextStage = G.STAGES[nextStageId - 1];
      const hero = G.HEROES.find(h => h.id === save.selectedHero) || G.HEROES[0];
      const rank = G.getRankInfo(save.pvp.elo);

      $('home-coins').textContent = save.coins;
      if ($('home-stage-badge')) $('home-stage-badge').textContent = `第 ${nextStageId} 关`;
      $('home-rank-badge').textContent = rank.name;
      $('btn-stage-sub').textContent = `第${nextStageId}关`;

      // 更新顶部圆形主将头像（统一采用高清Q版特写头像）+ 100 关收编里程碑进度条
      const topAv = $('home-top-avatar');
      if (topAv) {
        topAv.src = `./assets/avatars/${hero.id}_av.png?v=57`;
        topAv.dataset.hero = hero.id;
      }
      const topLv = $('home-top-lv');
      if (topLv) topLv.textContent = `${hero.index + 1}.${hero.shortName || hero.name}`;
      const msFill = $('home-milestone-fill');
      const mc = save.maxClearedStage || 0;
      const msPct = mc <= 25 ? (mc / 25) * 75 : 75 + ((mc - 25) / 75) * 25;
      if (msFill) msFill.style.width = Math.min(100, Math.max(6, Math.round(msPct))) + '%';

      this.renderHeroQuickBar('home-hero-switcher');
      this.refreshDifficultyUI();
      this.syncSideWings(null);

      // 未装配满技能槽时在备战库标红点提醒
      const canEquipMore = save.unlockedSkills.length > save.equippedSkills.length && save.equippedSkills.length < 3;
      $('armory-dot').classList.toggle('hidden', !canEquipMore);
      this.refreshSoundIcons();
    },

    // ============== 侧边二次元立绘翼 + 战斗内右侧滑入立绘特写系统 ==============
    _preloadTachieImages() {
      setTimeout(() => {
        G.HEROES.forEach(h => {
          if (!h.tachie) return;
          const img = new Image();
          img.src = h.tachie;
        });
      }, 350);
    },

    _makeVoiceBubbleEl(hero, text) {
      const cs = hero.combatSprites || { 2: 1 };
      const item = document.createElement('div');
      item.className = 'voice-bubble-item';
      const av = document.createElement('img');
      av.className = 'voice-mini-av';
      av.src = `./assets/sprites/${hero.id}_full_${cs[2] != null ? cs[2] : 0}.png`;
      av.alt = hero.name;
      const span = document.createElement('span');
      span.className = 'voice-bubble-text';
      span.textContent = text;
      item.appendChild(av);
      item.appendChild(span);
      return item;
    },

    _setVoiceStack(containerId, hero, lines) {
      const box = $(containerId);
      if (!box || !hero) return;
      box.innerHTML = '';
      (lines || []).slice(0, 3).forEach(line => {
        box.appendChild(this._makeVoiceBubbleEl(hero, line));
      });
    },

    _pushWingVoice(containerId, hero, text) {
      const box = $(containerId);
      if (!box || !hero || !text) return;
      const el = this._makeVoiceBubbleEl(hero, text);
      box.insertBefore(el, box.firstChild);
      while (box.children.length > 3) box.removeChild(box.lastChild);
    },

    _spawnHeroTachieFx(containerId, heroId, intense = true) {
      const box = $(containerId);
      if (!box) return;
      box.innerHTML = '';
      const add = (cls, xPct, yPct, dx, dy, delay, text, rot) => {
        const el = document.createElement('div');
        el.className = `tachie-fx-item ${cls}`;
        el.style.setProperty('--fx-x', xPct + '%');
        el.style.setProperty('--fx-y', yPct + '%');
        if (dx != null) el.style.setProperty('--fx-dx', dx + 'px');
        if (dy != null) el.style.setProperty('--fx-dy', dy + 'px');
        if (delay != null) el.style.setProperty('--fx-delay', delay + 's');
        if (rot != null) el.style.setProperty('--fx-rot', rot + 'deg');
        if (text) el.textContent = text;
        box.appendChild(el);
      };

      const cx = containerId === 'cutin-fx-layer' ? 74 : 50;
      const cy = containerId === 'cutin-fx-layer' ? 54 : 52;

      if (heroId === 'naiwa') {
        // 奶娃：扩张金色狂笑音波圆环 + 弹跳漫画“哈! / 一体成型! / 奶家人!”
        add('fx-laugh-ring', cx, cy, 0, 0, 0);
        if (intense) add('fx-laugh-ring', cx, cy, 0, 0, 0.22);
        const words = intense ? ['哈哈哈哈!', '一体成型!', '奶家人!', '哈!', '拍肚洗脑!'] : ['哈哈!', '一体成型!'];
        words.forEach((w, i) => {
          const ang = -2.5 + i * 0.95;
          add('fx-comic-word', cx + (i - 2) * 8, cy - 8 + (i % 2) * 14, Math.cos(ang) * 58, Math.sin(ang) * 48 - 22, i * 0.08, w, (i % 2 ? 12 : -12));
        });
      } else if (heroId === 'doro') {
        // Doro：旋转发光欧润吉 + 粉白霓虹菱形水晶 + 律师函小卡
        const nOranges = intense ? 5 : 2;
        for (let i = 0; i < nOranges; i++) {
          const side = i % 2 === 0 ? -1 : 1;
          add('fx-orange-orb', cx + side * (8 + i * 5), cy + 6 - i * 6, side * (36 + i * 16), -52 - i * 14, i * 0.08, null, side * 240);
        }
        const nDia = intense ? 6 : 3;
        for (let i = 0; i < nDia; i++) {
          add('fx-prism-diamond', cx - 22 + i * 9, cy + 16 - (i % 3) * 14, (i - 2.5) * 16, -78 - (i % 2) * 26, i * 0.06);
        }
        if (intense) {
          add('fx-law-card', cx - 16, cy - 10, -48, -62, 0.14, '📜 律师函', -18);
          add('fx-law-card', cx + 12, cy + 4, 42, -56, 0.26, '🍊 欧润吉!', 16);
        }
      } else if (heroId === 'guga') {
        // 咕嘎：金黄脆薯条漫天飞溅 + 烈焰火花 + 拳击漫画字
        const nFries = intense ? 8 : 4;
        for (let i = 0; i < nFries; i++) {
          const dir = i % 2 === 0 ? -1 : 1;
          add('fx-fry-stick', cx + dir * (6 + i * 3), cy - 4 + (i % 3) * 10, dir * (38 + i * 10), -58 - (i % 3) * 18, i * 0.05);
        }
        const nFire = intense ? 6 : 3;
        for (let i = 0; i < nFire; i++) {
          const dir = i % 2 === 0 ? -1 : 1;
          add('fx-flame-spark', cx - 10 + i * 5, cy - 12 + (i % 2) * 18, dir * (44 + i * 8), -46 - i * 10, i * 0.06, null, 180);
        }
        add('fx-comic-word', cx - 8, cy - 18, -32, -54, 0.08, intense ? '🥊 咕咕嘎嘎!' : '🥊 咕嘎!', -10);
      } else if (heroId === 'fatfish') {
        // 大肥鱼：赛博青蓝“服务器繁忙”旋转加载环 + Token/R1 胶囊 + 深海气泡
        add('fx-cyber-ring', cx, cy - 4, 0, 0, 0);
        const chips = intense ? ['Token +999', '服务器繁忙', 'R1 深度思考', '🍚 吃白饭'] : ['Token!', '🍚 白饭'];
        chips.forEach((txt, i) => {
          add('fx-token-chip', cx - 18 + i * 12, cy + 12 - (i % 2) * 16, (i - 1.5) * 18, -66 - i * 10, i * 0.1, txt);
        });
        const nBub = intense ? 7 : 3;
        for (let i = 0; i < nBub; i++) {
          add('fx-water-bubble', cx - 24 + i * 8, cy + 20 - (i % 3) * 10, (i % 2 ? 14 : -14), -84 - (i % 3) * 16, i * 0.07);
        }
      } else if (heroId === 'doroguga') {
        // 咕嘎×Doro 合体：欧润吉橘子 + 烈焰拳套薯条双系特效全开！
        const nOr = intense ? 5 : 2;
        for (let i = 0; i < nOr; i++) {
          const dir = i % 2 === 0 ? -1 : 1;
          add('fx-orange-orb', cx + dir * (10 + i * 6), cy - 8 + (i % 3) * 10, dir * (36 + i * 10), -52 - (i % 2) * 18, i * 0.06, '🍊');
        }
        const nFries = intense ? 5 : 2;
        for (let i = 0; i < nFries; i++) {
          const dir = i % 2 === 0 ? 1 : -1;
          add('fx-fry-stick', cx + dir * (8 + i * 4), cy + 2 - (i % 3) * 10, dir * (40 + i * 9), -56 - (i % 3) * 16, i * 0.05);
        }
        add('fx-punch-shock', cx, cy - 6, 0, 0, 0.02);
        add('fx-comic-word', cx - 6, cy - 22, -26, -54, 0.08, intense ? '💞 天下第一好!' : '🍊🥊 双子!', -6);
      }

      clearTimeout(this['_fxClean_' + containerId]);
      this['_fxClean_' + containerId] = setTimeout(() => {
        if (box) box.innerHTML = '';
      }, 1750);
    },

    _triggerWingEnter(wingEl, heroId, fxContainerId) {
      if (!wingEl) return;
      wingEl.classList.remove('hero-naiwa', 'hero-doro', 'hero-guga', 'hero-fatfish', 'hero-doroguga', 'play-enter');
      wingEl.classList.add('hero-' + heroId);
      void wingEl.offsetWidth;
      wingEl.classList.add('play-enter');
      this._spawnHeroTachieFx(fxContainerId, heroId, true);
      const timerKey = '_wingEnterT_' + wingEl.id;
      clearTimeout(this[timerKey]);
      this[timerKey] = setTimeout(() => wingEl.classList.remove('play-enter'), 980);
    },

    syncSideWings(activeBoss) {
      const save = G.Storage.data;
      const myHero = G.HEROES.find(h => h.id === save.selectedHero) || G.HEROES[0];
      const leftWing = $('side-wing-left');
      const rightWing = $('side-wing-right');

      // 同步更新下半屏消消乐棋盘的选中主将半透明背景立绘与主题柔光底
      const boardSec = $('board-section');
      const boardBgImg = $('board-hero-bg-img');
      if (boardSec && myHero) {
        boardSec.classList.remove('hero-naiwa', 'hero-doro', 'hero-guga', 'hero-fatfish', 'hero-doroguga');
        boardSec.classList.add('hero-' + myHero.id);
      }
      if (boardBgImg && myHero && myHero.tachie && boardBgImg.dataset.hero !== myHero.id) {
        boardBgImg.src = myHero.tachie;
        boardBgImg.dataset.hero = myHero.id;
      }

      if (leftWing) {
        const prevLeft = this._lastLeftWingHero;
        leftWing.style.setProperty('--wing-accent', myHero.apexColor || myHero.color);
        const lImg = $('wing-left-img');
        const lGhost = $('wing-left-ghost');
        if (lImg && myHero.tachie) lImg.src = myHero.tachie;
        if (lGhost && myHero.tachie) lGhost.src = myHero.tachie;
        const lRole = $('wing-left-role');
        if (lRole) lRole.textContent = this.inBattle ? '我方出战主将' : '当前主将 · 热梗立绘';
        const lName = $('wing-left-name');
        if (lName) lName.textContent = `${myHero.index + 1}. ${myHero.name}`;
        const lUlt = $('wing-left-ult');
        if (lUlt) lUlt.textContent = `${myHero.ultIcon} ${myHero.ultName}`;
        this._setVoiceStack('wing-left-bubbles', myHero, (myHero.sideCallouts || []).slice(0, 2));
        if (prevLeft !== myHero.id) {
          this._lastLeftWingHero = myHero.id;
          this._triggerWingEnter(leftWing, myHero.id, 'wing-left-fx');
        } else {
          leftWing.classList.remove('hero-naiwa', 'hero-doro', 'hero-guga', 'hero-fatfish', 'hero-doroguga');
          leftWing.classList.add('hero-' + myHero.id);
        }
      }

      if (rightWing) {
        let rivalHero = G.HEROES[(myHero.index + 1) % G.HEROES.length];
        let roleText = rivalHero.unlockStage > 0 ? `第 ${rivalHero.unlockStage} 关 Boss 劲敌` : '萌梗全明星应援';
        let titleText = `${rivalHero.index + 1}. ${rivalHero.name}`;
        let ultText = `${rivalHero.ultIcon} ${rivalHero.ultName}`;
        let bubbles = (rivalHero.sideCallouts || []).slice(0, 3);
        let isBossMode = false;

        if (activeBoss) {
          isBossMode = true;
          const bossHero = G.HEROES.find(h => h.id === activeBoss.heroKey) || rivalHero;
          rivalHero = bossHero;
          roleText = '👑 守关大 Boss 降临！';
          titleText = activeBoss.name;
          ultText = `⚠ 正在向棋盘丢障碍！`;
          bubbles = [`${activeBoss.name}参上！`, ...(bossHero.sideCallouts || []).slice(0, 2)];
        } else if (this.inBattle && this.battle && this.battle.mode === 'pvp' && this.battle.pvpOpponent) {
          const oppHero = G.HEROES.find(h => h.id === this.battle.pvpOpponent.heroId) || rivalHero;
          rivalHero = oppHero;
          roleText = '⚔️ 联机对手阵营';
          titleText = this.battle.pvpOpponent.name;
          ultText = `主将：${oppHero.name} · ${oppHero.ultShortName || oppHero.ultName}`;
          bubbles = (oppHero.sideCallouts || []).slice(0, 3);
        }

        const rightSig = `${rivalHero.id}_${isBossMode ? 'boss' : 'std'}`;
        const prevRight = this._lastRightWingSig;
        rightWing.classList.toggle('boss-alert', isBossMode);
        rightWing.style.setProperty('--wing-accent', isBossMode ? '#FF5C6C' : (rivalHero.apexColor || rivalHero.color));
        const rImg = $('wing-right-img');
        const rGhost = $('wing-right-ghost');
        if (rImg && rivalHero.tachie) rImg.src = rivalHero.tachie;
        if (rGhost && rivalHero.tachie) rGhost.src = rivalHero.tachie;
        const rRole = $('wing-right-role');
        if (rRole) rRole.textContent = roleText;
        const rName = $('wing-right-name');
        if (rName) rName.textContent = titleText;
        const rUlt = $('wing-right-ult');
        if (rUlt) rUlt.textContent = ultText;
        this._setVoiceStack('wing-right-bubbles', rivalHero, bubbles);
        if (prevRight !== rightSig) {
          this._lastRightWingSig = rightSig;
          this._triggerWingEnter(rightWing, rivalHero.id, 'wing-right-fx');
        } else {
          rightWing.classList.remove('hero-naiwa', 'hero-doro', 'hero-guga', 'hero-fatfish', 'hero-doroguga');
          rightWing.classList.add('hero-' + rivalHero.id);
        }
      }
    },

    onBossSkillCast(boss, skillLabel) {
      if (!boss) return;
      const rightWing = $('side-wing-right');
      const bossHero = G.HEROES.find(h => h.id === boss.heroKey) || G.HEROES[1];
      if (rightWing) {
        this._pushWingVoice('wing-right-bubbles', bossHero, skillLabel || boss.bossSkillName || 'Boss 专属技能!');
        this._triggerWingEnter(rightWing, bossHero.id, 'wing-right-fx');
      }
      this.spawnCustomDanmaku(`👑 ${boss.name} 施放【${skillLabel}】！`, '#FF8787');
    },

    triggerUltimateSideCutin(hero, isSsrApex = false) {
      if (!hero) return;
      const box = $('battle-side-cutin');
      const leftWing = $('side-wing-left');
      const accent = hero.apexColor || hero.color || '#FFD43B';

      // 1. 桌面宽屏左侧立绘翼：触发角色专属元素出场动效 + 半身半透背景放大跃动 + 元素粒子！
      if (leftWing) {
        leftWing.classList.remove('ult-surge', 'hero-naiwa', 'hero-doro', 'hero-guga', 'hero-fatfish', 'hero-doroguga');
        leftWing.classList.add('hero-' + hero.id);
        void leftWing.offsetWidth;
        leftWing.classList.add('ult-surge');
        this._setVoiceStack('wing-left-bubbles', hero, hero.sideCallouts || [hero.ultQuote]);
        this._spawnHeroTachieFx('wing-left-fx', hero.id, true);
        clearTimeout(this._wingSurgeTimer);
        this._wingSurgeTimer = setTimeout(() => leftWing.classList.remove('ult-surge'), 1200);
      }

      // 2. 9:16 战场内右侧双层立绘特写（仅大招/SSR释放时展示，不遮挡棋盘！）
      if (!box) return;
      clearTimeout(this._sideCutinTimer);
      (this._sideVoiceTimers || []).forEach(t => clearTimeout(t));
      this._sideVoiceTimers = [];

      box.style.setProperty('--cutin-accent', accent);
      const artSrc = hero.tachie || `./assets/sprites/${hero.id}_full_1.png`;
      const img = $('cutin-side-img');
      const ghost = $('cutin-ghost-img');
      if (img) img.src = artSrc;
      if (ghost) ghost.src = artSrc;
      const badge = $('cutin-ult-badge');
      if (badge) {
        badge.textContent = isSsrApex
          ? `👑 ${hero.apexTitle || hero.ultName}`
          : `${hero.ultIcon} ${hero.ultName}`;
      }
      const quote = $('cutin-ult-quote');
      if (quote) {
        quote.textContent = `“${(isSsrApex && hero.apexQuote) ? hero.apexQuote : (hero.ultQuote || hero.ultDesc)}”`;
      }

      const rail = $('cutin-voice-rail');
      if (rail) {
        rail.innerHTML = '';
        const lines = (hero.sideCallouts || [hero.ultName]).slice(0, 3);
        lines.forEach((line, idx) => {
          const t = setTimeout(() => {
            if (!box.classList.contains('hidden')) {
              rail.appendChild(this._makeVoiceBubbleEl(hero, line));
            }
          }, idx * 170);
          this._sideVoiceTimers.push(t);
        });
      }

      box.classList.remove('hidden', 'mode-peek', 'mode-ult', 'hero-naiwa', 'hero-doro', 'hero-guga', 'hero-fatfish', 'hero-doroguga');
      box.classList.add('hero-' + hero.id);
      void box.offsetWidth;
      box.classList.add('mode-ult');
      this._spawnHeroTachieFx('cutin-fx-layer', hero.id, true);

      this._sideCutinTimer = setTimeout(() => {
        box.classList.add('hidden');
        box.classList.remove('mode-ult');
      }, 2150);
    },

    triggerSideComboPeek(hero, level, combo) {
      if (!hero) return;
      // 平时消除不再弹出战场内侧边立绘特写（仅大招/SSR释放时展示），仅保留桌面宽屏侧翼小气泡
      const lines = hero.comboCallouts || hero.sideCallouts || [hero.ultName];
      this._comboLineIdx = ((this._comboLineIdx || 0) + 1) % lines.length;
      const pickLine = lines[this._comboLineIdx];
      const lineText = combo >= 2 ? `COMBO×${combo} · ${pickLine}` : pickLine;
      this._pushWingVoice('wing-left-bubbles', hero, lineText);
      this._spawnHeroTachieFx('wing-left-fx', hero.id, false);
    },

    // ============== 首页 & 选关页通用：已解锁角色一键快速选择条 ==============
    renderHeroQuickBar(containerId) {
      const box = $(containerId);
      if (!box) return;
      const save = G.Storage.data;
      box.innerHTML = '';
      const isHomeTray = containerId === 'home-hero-switcher';
      G.HEROES.forEach(h => {
        const unlocked = save.unlockedHeroes.includes(h.id);
        const active = save.selectedHero === h.id;
        const cs = h.combatSprites || { 2: 1 };
        const btn = document.createElement('button');
        btn.className = `hero-pick-chip ${active ? 'active' : ''} ${unlocked ? '' : 'locked'}`;
        if (isHomeTray) {
          const portraitSrc = `./assets/avatars/${h.id}_av.png?v=57`;
          btn.dataset.hero = h.id;
          btn.innerHTML = `
            <span class="hero-sq-frame">
              <span class="hero-sq-clip"><img src="${portraitSrc}" alt="${h.name}"></span>
              ${active ? '<span class="hero-check-badge">✓</span>' : ''}
              ${!unlocked ? `<span class="hero-lock-badge">🔒${h.unlockStage}</span>` : ''}
            </span>
            <span class="hero-pick-name">${h.shortName || h.name}</span>
          `;
        } else {
          btn.innerHTML = `
            <img src="./assets/sprites/${h.id}_full_${cs[2] != null ? cs[2] : 0}.png" alt="${h.name}">
            <span class="hero-pick-name">${h.index + 1}.${h.shortName || h.name}</span>
            <span class="hero-pick-tag">${unlocked ? (active ? '✓出战' : '点我选') : `🔒${h.unlockStage}关`}</span>
          `;
        }
        btn.addEventListener('click', () => {
          if (!unlocked) {
            G.Audio.invalid();
            this.showToast(`通关第 ${h.unlockStage} 关击败 Boss 解锁【${h.name}】！`);
            return;
          }
          if (save.selectedHero !== h.id) {
            save.selectedHero = h.id;
            G.Storage.save();
            G.Net && G.Net.syncProfile && G.Net.syncProfile();
            G.Sprites.preloadHeroSprites && G.Sprites.preloadHeroSprites(h.id);
            G.Audio.preloadHeroAnnouncer && G.Audio.preloadHeroAnnouncer(h.id);
            G.Audio.match(3, 2);
            // 首页切换主将不再弹顶部 Toast（避免遮挡顶栏 UI，下方绿勾、左上头像与动态演示已实时切换）
          } else {
            G.Audio.click();
            this._triggerWingEnter($('side-wing-left'), h.id, 'wing-left-fx');
          }
          // 首页切角同步把动态演示视频跳转到对应主将的高燃镜头！
          if (isHomeTray && G.Sprites && G.Sprites.DEMO_SCENES) {
            const sceneIdx = G.Sprites.DEMO_SCENES.findIndex(s => s.id === h.id);
            if (sceneIdx >= 0) {
              const dur = G.Sprites.DEMO_SCENE_DUR || 4.2;
              this.homeTime = sceneIdx * dur + 0.05;
            }
          }
          this.refreshHomeUI();
          if (containerId !== 'stage-hero-switcher') this.renderHeroQuickBar('stage-hero-switcher');
        });
        box.appendChild(btn);
      });
    },

    setDifficulty(diffId) {
      if (!G.DIFFICULTIES || !G.DIFFICULTIES[diffId]) return;
      G.Storage.data.settings.difficulty = diffId;
      G.Storage.save();
      G.Audio.click();
      this.refreshDifficultyUI();
      // 首页难度胶囊已直观变更文案与颜色，不再弹顶部提示条遮挡画面
    },

    refreshDifficultyUI() {
      const diffId = (G.Storage.data.settings && G.Storage.data.settings.difficulty) || 'normal';
      const d = (G.DIFFICULTIES && G.DIFFICULTIES[diffId]) || { id: 'normal', label: '🌱 休闲' };
      const btn = $('btn-diff-home');
      if (btn) {
        const diffMeta = {
          normal: {
            text: '休闲',
            svg: '<svg class="diff-ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20v-8" stroke="#153A6E" stroke-width="2.4" stroke-linecap="round"/><path d="M12 13C12 8.2 8.6 5.5 4.5 6c.4 4.2 3.1 7 7.5 7z" fill="#68E874" stroke="#153A6E" stroke-width="2" stroke-linejoin="round"/><path d="M12 11.5C12 7 15.2 4.5 19.5 5c-.4 4-3 6.5-7.5 6.5z" fill="#46D65B" stroke="#153A6E" stroke-width="2" stroke-linejoin="round"/></svg>'
          },
          hard: {
            text: '挑战',
            svg: '<svg class="diff-ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M12.5 2.5C14 6 18 8.2 18 13a6 6 0 1 1-12 0c0-2.5 1.3-4.6 3-6-.2 2 .8 3 2 3-.6-2.4-.2-5.4 1.5-7.5z" fill="#FF961F" stroke="#542504" stroke-width="2" stroke-linejoin="round"/><path d="M12 11.5c1.5 1.5 2.5 3 2.5 4.7a2.5 2.5 0 0 1-5 0c0-1.7 1-3.2 2.5-4.7z" fill="#FFF176"/></svg>'
          },
          hell: {
            text: '地狱',
            svg: '<svg class="diff-ico-svg" viewBox="0 0 24 24" aria-hidden="true"><path d="M13.5 2L5 13.5h6L10 22l9-12h-6.2z" fill="#FFE652" stroke="#5E081F" stroke-width="2" stroke-linejoin="round"/></svg>'
          }
        }[d.id] || { text: '休闲', svg: '' };
        btn.className = `diff-home-pill diff-${d.id}`;
        btn.innerHTML = `${diffMeta.svg}<span>${diffMeta.text}</span><span class="diff-caret">▾</span>`;
      }
      document.querySelectorAll('#stage-diff-bar [data-diff]').forEach(b => {
        b.classList.toggle('active', b.dataset.diff === d.id);
      });
    },

    refreshSoundIcons() {
      const icon = G.Audio.enabled ? '🔊' : '🔇';
      if ($('btn-sound-home')) $('btn-sound-home').textContent = icon;
      if ($('btn-sound-battle')) $('btn-sound-battle').textContent = icon;
      const bgmOn = G.Audio.bgmEnabled !== false;
      const bgmIcon = bgmOn ? '🎵' : '🔕';
      ['btn-bgm-home', 'btn-bgm-battle'].forEach(id => {
        const el = $(id);
        if (!el) return;
        el.textContent = bgmIcon;
        el.classList.toggle('is-muted', !bgmOn);
      });
    },

    // ============== 启动闯关 / 联机战斗 ==============
    startPveStage(stageId) {
      const stage = G.STAGES[Math.max(0, Math.min(G.STAGES.length - 1, stageId - 1))];
      const save = G.Storage.data;
      const diffId = (save.settings && save.settings.difficulty) || 'normal';
      const diff = (G.DIFFICULTIES && G.DIFFICULTIES[diffId]) || (G.DIFFICULTIES && G.DIFFICULTIES.normal) || { id: 'normal', label: '🌱 休闲', initObsMult: 0.30 };
      const awakenedIndices = save.unlockedHeroes.map(id => G.HEROES.find(h => h.id === id)?.index ?? 0);
      const mainIdx = G.HEROES.find(h => h.id === save.selectedHero)?.index ?? 0;
      const themeExtraSpec = (stage.theme && stage.theme.extraSpecials) ? stage.theme.extraSpecials : 0;
      const bonusSpecials = Math.min(6, Math.floor(((save.permUpgrades.luck || 0) + 1) / 2) + themeExtraSpec);
      const initObstacles = Math.round((stage.initObstacles || 0) * (diff.initObsMult != null ? diff.initObsMult : 1));
      const clearsSoFar = G.Storage.getStageClears ? G.Storage.getStageClears(stage.id) : 0;
      const targetClears = stage.targetClears || (stage.isBoss ? 5 : 3);

      this._enterBattleView();
      $('hud-stage-title').textContent = stage.name;
      $('hud-wave-text').classList.remove('hidden');
      const dPill = $('hud-diff-pill');
      if (dPill) {
        dPill.classList.remove('hidden', 'diff-hell');
        dPill.textContent = diff.label;
        if (diff.id === 'hell') dPill.classList.add('diff-hell');
      }
      const cPill = $('hud-clear-pill');
      if (cPill) {
        cPill.classList.remove('hidden', 'is-mastered');
        if (clearsSoFar >= targetClears) {
          cPill.classList.add('is-mastered');
          cPill.textContent = `👑 已通 ${clearsSoFar}次`;
        } else {
          cPill.textContent = `🏅 通 ${clearsSoFar}/${targetClears}`;
        }
      }
      const tPill = $('hud-theme-pill');
      if (tPill) {
        if (stage.theme) {
          tPill.classList.remove('hidden');
          tPill.textContent = stage.theme.badge;
          tPill.title = stage.theme.ruleShort || stage.theme.banner;
          tPill.style.setProperty('--theme-c', stage.theme.color || '#20C997');
        } else {
          tPill.classList.add('hidden');
        }
      }
      $('hud-overload-warn') && $('hud-overload-warn').classList.add('hidden');
      $('hud-timer-pill').classList.add('hidden');
      $('pvp-emote-bar').classList.add('hidden');
      $('enemy-boss-bar').classList.add('hidden');

      this.match3.init({ awakenedIndices, mainHeroIdx: mainIdx, bonusSpecials, initObstacles });
      G.Audio.preloadHeroAnnouncer && G.Audio.preloadHeroAnnouncer(save.selectedHero);
      this.battle.start({ mode: 'pve', stage, match3: this.match3 });
      this._renderBattleSkillSlots();
      this._lastLeftWingHero = null;
      this.syncSideWings(null);
      const runTag = clearsSoFar > 0 ? `第 ${clearsSoFar + 1} 次挑战` : '首次挑战';
      this.spawnCustomDanmaku(
        stage.theme ? stage.theme.banner : `🚩 ${stage.name} (${diff.label} · ${runTag}) 开战！`,
        stage.theme ? '#63E6BE' : '#FFE46B'
      );
    },

    _isFriendRoomCode(label) {
      if (!label || typeof label !== 'string') return false;
      const clean = label.trim().toUpperCase();
      if (['ONLINE', 'RANKED', 'DIRECT', 'GHOST', 'RETRY'].includes(clean)) return false;
      return /^[A-Z0-9]{3,10}$/.test(clean);
    },

    startPvpBattle(opponent, roomLabel, rng) {
      const save = G.Storage.data;
      const awakenedIndices = save.unlockedHeroes.map(id => G.HEROES.find(h => h.id === id)?.index ?? 0);
      const mainIdx = G.HEROES.find(h => h.id === save.selectedHero)?.index ?? 0;

      const isLive = Boolean(opponent && opponent.isLiveOnline);
      const friendCode = this._isFriendRoomCode(roomLabel) ? String(roomLabel).trim().toUpperCase() : null;
      const prevCtx = this.currentPvpContext;
      const roundNo = (friendCode && prevCtx && prevCtx.roomCode === friendCode) ? ((prevCtx.roundNo || 1) + 1) : 1;
      this.currentPvpContext = {
        isFriendRoom: Boolean(friendCode),
        roomCode: friendCode,
        isLiveOnline: isLive,
        opponent,
        roundNo
      };
      this.rematchState = 'idle';
      this.rematchRoomCode = null;
      this.rematchInvite = null;
      if (friendCode) {
        this.lastFriendRoomCode = friendCode;
        if ($('input-room-code')) $('input-room-code').value = friendCode;
      }

      this._enterBattleView();
      $('hud-stage-title').textContent = isLive
        ? (friendCode ? `🟢 好友房 ${friendCode} · VS ${opponent.name}` : `🟢 真人联机 · VS ${opponent.name}`)
        : (friendCode ? `🏠 好友房 ${friendCode} · VS ${opponent.name}` : `⚔️ VS ${opponent.name}`);
      $('hud-wave-text').classList.add('hidden');
      $('hud-diff-pill') && $('hud-diff-pill').classList.add('hidden');
      $('hud-clear-pill') && $('hud-clear-pill').classList.add('hidden');
      $('hud-theme-pill') && $('hud-theme-pill').classList.add('hidden');
      $('hud-overload-warn') && $('hud-overload-warn').classList.add('hidden');
      $('hud-timer-pill').classList.remove('hidden');
      $('pvp-emote-bar').classList.remove('hidden');
      $('enemy-boss-bar').classList.remove('hidden');
      $('boss-name-text').textContent = isLive ? `🟢 在线对手防线 · ${opponent.name}` : `⚔️ 对手防线 · ${opponent.name}`;

      this.match3.init({ awakenedIndices, mainHeroIdx: mainIdx, bonusSpecials: 1, rng });
      this.battle.start({ mode: 'pvp', opponent, match3: this.match3 });
      this._renderBattleSkillSlots();
      this.syncSideWings(null);
      this.spawnCustomDanmaku(
        isLive
          ? (friendCode && roundNo > 1
            ? `🔥 好友房 [${friendCode}] 第 ${roundNo} 局立刻开打！VS 【${opponent.name}】！`
            : `🌐 真人实时联机开战！对手【${opponent.name}】已就位！`)
          : `⚔️ 联机对打开始！4消/5消给对面塞障碍！`,
        isLive ? '#69DB7C' : '#FF9EC0'
      );
    },

    _enterBattleView() {
      $('view-home').classList.remove('active');
      $('view-battle').classList.add('active');
      $('danmaku-layer').innerHTML = '';
      $('btn-speed').textContent = '1x';
      this.battle.speedMult = 1;
      this.inBattle = true;
      G.Audio && G.Audio.playBgm && G.Audio.playBgm('battle');
    },

    exitToHome() {
      this._cancelFriendRematchWait();
      if (this.inBattle && this.battle && !this.battle.finished && this.battle.isLivePvp()) {
        G.Net && G.Net.forfeitBattle && G.Net.forfeitBattle();
      }
      this.inBattle = false;
      this.battle.paused = true;
      G.Audio && G.Audio.stopMemeVoice && G.Audio.stopMemeVoice();
      G.Audio && G.Audio.playBgm && G.Audio.playBgm('home');
      $('view-battle').classList.remove('active', 'danger-wall');
      $('view-home').classList.add('active');
      $('modal-result').classList.add('hidden');
      $('modal-roguelike').classList.add('hidden');
      const cutin = $('battle-side-cutin');
      if (cutin) cutin.classList.add('hidden');
      this.refreshHomeUI();
    },

    // ============== 战斗 HUD 与技能槽渲染 ==============
    _renderBattleSkillSlots() {
      const box = $('active-skills-container');
      box.innerHTML = '';
      const hero = this.battle.mainHero;
      $('ult-icon').textContent = hero.ultIcon;
      $('ult-name').textContent = hero.ultShortName || hero.ultName.slice(0, 5);

      // 同步 SSR 觉醒卡主将头像、主题色与专属满蓄火花
      const ssrBtn = $('btn-ssr-card');
      if (ssrBtn) {
        ssrBtn.classList.remove('hero-naiwa', 'hero-doro', 'hero-guga', 'hero-fatfish', 'hero-doroguga', 'ssr-ready');
        ssrBtn.classList.add(`hero-${hero.id}`);
      }
      const ssrAv = $('ssr-card-avatar');
      if (ssrAv) {
        const cs = hero.combatSprites || { 2: 0 };
        ssrAv.src = `./assets/sprites/${hero.id}_full_${cs[2] != null ? cs[2] : 0}.png`;
      }
      const ssrSparks = $('ssr-card-sparks');
      if (ssrSparks) ssrSparks.innerHTML = '';
      this._ssrSparksHero = null;
      this._hudPrev = {};

      this.battle.skillStates.forEach((slot, idx) => {
        const btn = document.createElement('button');
        btn.className = 'skill-slot-btn';
        btn.dataset.slot = idx;
        btn.dataset.skillId = slot.card.id;
        btn.innerHTML = `
          <span class="skill-slot-icon">${slot.card.icon}</span>
          <span class="skill-slot-name">${slot.card.name}</span>
          <div class="skill-slot-cd hidden" id="skill-cd-${idx}"></div>
        `;
        btn.addEventListener('click', () => {
          const res = this.battle.castSkillCard(idx);
          if (res === 'locked_sanlian') {
            G.Audio.click();
            this.openSanlianModal(true);
            return;
          }
          if (!res) {
            this.showToast(`技能冷却中 (${Math.ceil(slot.cdLeft)}s)`);
          }
        });
        box.appendChild(btn);
      });
      this._syncSanlianBattleSlot();
    },

    _isSanlianUnlocked() {
      return Boolean(G.ToySDK && G.ToySDK.sanlianState && G.ToySDK.sanlianState.unlocked);
    },

    _isSanlianFullTriple() {
      return Boolean(G.ToySDK && G.ToySDK.sanlianState && G.ToySDK.sanlianState.fullTriple);
    },

    _syncSanlianBattleSlot() {
      const box = $('active-skills-container');
      if (!box) return;
      const btn = box.querySelector('[data-skill-id="sanlian"]');
      if (!btn) return;
      const unlocked = this._isSanlianUnlocked();
      const fullTriple = this._isSanlianFullTriple();
      const ico = btn.querySelector('.skill-slot-icon');
      const nameEl = btn.querySelector('.skill-slot-name');
      const cdEl = btn.querySelector('.skill-slot-cd');

      if (!unlocked) {
        btn.classList.add('sanlian-locked');
        btn.classList.remove('ready', 'cooldown', 'sanlian-max');
        if (ico) ico.textContent = '🔒';
        if (nameEl) nameEl.textContent = '三连解锁';
        if (cdEl) cdEl.classList.add('hidden');
        btn.title = `前往视频 ${(G.SANLIAN_VIDEO_BVID || 'BV1FEUazcEHm')} 点赞或一键三连后解锁`;
      } else {
        btn.classList.remove('sanlian-locked');
        btn.classList.toggle('sanlian-max', fullTriple);
        if (ico) ico.textContent = fullTriple ? '✨' : '👍';
        if (nameEl) nameEl.textContent = fullTriple ? '真·一键三连' : '一键三连';
        btn.title = fullTriple
          ? '真·一键三连 MAX：生成直线+炸弹+彩虹星，+40%充能，CD 13s！'
          : '一键三连已解锁！补齐点赞+投币+收藏可进化为金光 MAX！';
        if (this._hudPrev) {
          const slotIdx = btn.dataset.slot;
          delete this._hudPrev['sk_' + slotIdx];
        }
      }
    },

    openSanlianModal(fromBattle = false) {
      const modal = $('modal-sanlian');
      if (!modal) return;
      if (fromBattle && this.inBattle && this.battle && !this.battle.paused) {
        this._pausedForSanlian = true;
        this.battle.paused = true;
        if (this.match3) this.match3.enabled = false;
      }
      this._renderSanlianModal();
      modal.classList.remove('hidden');

      // 异步拉取视频标题/封面并刷新一次互动状态
      if (G.ToySDK && G.ToySDK.fetchSanlianVideoMeta) {
        G.ToySDK.fetchSanlianVideoMeta().then(meta => {
          if (!meta) return;
          if ($('sanlian-video-title') && meta.title) $('sanlian-video-title').textContent = meta.title;
          if ($('sanlian-bvid-text') && meta.bvid) $('sanlian-bvid-text').textContent = `📺 ${meta.bvid}`;
          if ($('sanlian-video-cover') && meta.cover) $('sanlian-video-cover').src = meta.cover;
        }).catch(() => {});
      }
      if (G.ToySDK && G.ToySDK.checkSanlianVideoStatus) {
        G.ToySDK.checkSanlianVideoStatus(false).then(() => this._renderSanlianModal()).catch(() => {});
      }
    },

    _onSanlianModalClosed() {
      if (this._pausedForSanlian) {
        this._pausedForSanlian = false;
        if (this.inBattle && this.battle && !this.battle.finished) {
          const otherModal = !($('modal-roguelike').classList.contains('hidden') && $('modal-pause').classList.contains('hidden') && $('modal-result').classList.contains('hidden'));
          if (!otherModal) {
            this.battle.paused = false;
            if (this.match3) this.match3.enabled = true;
          }
        }
      }
      this._syncSanlianBattleSlot();
    },

    _renderSanlianModal() {
      const st = (G.ToySDK && G.ToySDK.sanlianState) || {
        bvid: G.SANLIAN_VIDEO_BVID || 'BV1FEUazcEHm',
        liked: false, coinCount: 0, favorited: false, unlocked: false, fullTriple: false,
        message: '前往视频点赞或一键三连即可立刻解锁！'
      };
      const bvid = st.bvid || G.SANLIAN_VIDEO_BVID || 'BV1FEUazcEHm';
      if ($('sanlian-bvid-text')) $('sanlian-bvid-text').textContent = `📺 ${bvid}`;

      const updateBadge = (id, done, doneText) => {
        const el = $(id);
        if (!el) return;
        el.classList.toggle('done', Boolean(done));
        const stEl = el.querySelector('.sl-badge-state');
        if (stEl) stEl.textContent = done ? doneText : '待完成';
      };
      updateBadge('sl-badge-like', st.liked, '✓ 已点赞');
      updateBadge('sl-badge-coin', st.coinCount > 0, `✓ 已投${st.coinCount}币`);
      updateBadge('sl-badge-fav', st.favorited, '✓ 已收藏');

      const tip = $('sanlian-status-tip');
      if (tip) {
        tip.textContent = st.message || `给视频 ${bvid} 点赞或一键三连即可解锁《一键三连》！`;
        tip.classList.toggle('unlocked', Boolean(st.unlocked));
      }
      const goBtn = $('btn-sanlian-go');
      if (goBtn) {
        goBtn.textContent = st.fullTriple
          ? `📺 再次查看联动视频 (${bvid})`
          : (st.unlocked
            ? `✨ 前往 ${bvid} 补齐真三连升级 MAX`
            : `📺 前往视频一键三连 (${bvid})`);
      }
    },

    _handleSanlianStateChange(st, diff) {
      this._syncSanlianBattleSlot();
      const modal = $('modal-sanlian');
      const modalOpen = Boolean(modal && !modal.classList.contains('hidden'));
      if (modalOpen) this._renderSanlianModal();
      const armory = $('modal-armory');
      if (armory && !armory.classList.contains('hidden') && this.activeArmoryTab === 'skills') {
        this.openArmory('skills', this.armoryStandalone);
      }

      if (diff && (diff.justUnlocked || diff.justFullTriple)) {
        G.Audio && G.Audio.ult && G.Audio.ult();
        if (diff.justFullTriple) {
          this.showToast('👑 检测到真·一键三连！《一键三连》已进化为金光 MAX！');
          if (this.inBattle) this.spawnCustomDanmaku('👑 真·一键三连 MAX 激活！直线+炸弹+彩虹星全开！', '#FFE46B');
        } else {
          this.showToast('🎉 检测到视频点赞/三连成功！《一键三连》技能卡已解锁！');
          if (this.inBattle) this.spawnCustomDanmaku('👍 一键三连解锁成功！点击技能卡马上爽爆！', '#8CE99A');
        }
        if (modalOpen) {
          modal.classList.add('hidden');
          this._onSanlianModalClosed();
        }
      }
    },

    renderBattleHUD(hud) {
      // 脏值比对缓存：仅在数值/状态真实变化时才触碰 DOM，消除每帧无意义重排重绘！
      const prev = this._hudPrev || (this._hudPrev = {});
      const setText = (id, val) => {
        const k = 't_' + id;
        if (prev[k] !== val) {
          prev[k] = val;
          const el = $(id);
          if (el) el.textContent = val;
        }
      };
      const setStyle = (id, prop, val) => {
        const k = 's_' + id + '_' + prop;
        if (prev[k] !== val) {
          prev[k] = val;
          const el = $(id);
          if (el) el.style[prop] = val;
        }
      };
      const setClass = (id, cls, on) => {
        const flag = Boolean(on);
        const k = 'c_' + id + '_' + cls;
        if (prev[k] !== flag) {
          prev[k] = flag;
          const el = $(id);
          if (el) el.classList.toggle(cls, flag);
        }
      };

      // 我方血条 + 城墙残血红框警报 + 障碍堵塞警报
      const pPct = Math.max(0, Math.min(100, Math.round((hud.playerHp / hud.playerMaxHp) * 1000) / 10));
      setStyle('player-hp-fill', 'width', pPct + '%');
      setText('player-hp-text', `${Math.ceil(hud.playerHp)}/${hud.playerMaxHp}`);
      setClass('view-battle', 'danger-wall', hud.dangerWall);
      setClass('hud-overload-warn', 'hidden', !hud.obstacleOverload);

      // 波次 / 计时 / Boss / 对手血条（Boss 血条显隐时同步重算 7x7 棋盘与战场高度，防止矮屏挤压）
      const prevBossHidden = prev['c_enemy-boss-bar_hidden'];
      if (hud.mode === 'pve') {
        setText('hud-wave-text', `波次 ${hud.waveIdx + 1}/${hud.waveTotal}`);
        if (hud.activeBoss) {
          setClass('enemy-boss-bar', 'hidden', false);
          setText('boss-name-text', `👑 ${hud.activeBoss.name}`);
          const bPct = Math.max(0, Math.round((hud.activeBoss.hp / hud.activeBoss.maxHp) * 1000) / 10);
          setStyle('boss-hp-fill', 'width', bPct + '%');
          setText('boss-hp-text', `${Math.max(0, Math.ceil(hud.activeBoss.hp))}/${hud.activeBoss.maxHp}`);
        } else {
          setClass('enemy-boss-bar', 'hidden', true);
        }
      } else {
        const sec = Math.ceil(hud.pvpTimeLeft);
        const mm = String(Math.floor(sec / 60)).padStart(2, '0');
        const ss = String(sec % 60).padStart(2, '0');
        setText('hud-timer-pill', `⏱ ${mm}:${ss}`);
        const oPct = Math.max(0, Math.round((hud.oppHp / hud.oppMaxHp) * 1000) / 10);
        setStyle('boss-hp-fill', 'width', oPct + '%');
        setText('boss-hp-text', `${Math.ceil(hud.oppHp)}/${hud.oppMaxHp}`);
      }
      if (prevBossHidden !== undefined && prevBossHidden !== prev['c_enemy-boss-bar_hidden']) {
        global.requestAnimationFrame(() => {
          this.match3 && this.match3.resize && this.match3.resize();
          this.battle && this.battle.resize && this.battle.resize();
        });
      }

      // 五消大招充能 & 累计消除最强召唤进度条
      const pct = Math.floor(hud.ultCharge);
      setStyle('ult-charge-fill', 'height', pct + '%');
      setText('ult-pct', pct >= 100 ? '可释放!' : `${pct}%`);
      setClass('btn-hero-ult', 'ready', pct >= 100);

      if (hud.apexTarget) {
        const aPct = Math.min(100, Math.round(((hud.apexProgress || 0) / hud.apexTarget) * 100));
        setStyle('apex-fill', 'width', aPct + '%');
        setText('apex-count-text', hud.ssrReady ? 'MAX!' : `${aPct}%`);

        const hero = this.battle && this.battle.mainHero;
        const readyLabels = {
          naiwa:    '⚡ 满蓄·全屏声波核爆!',
          doro:     '🍊 满蓄·全屏欧润吉!',
          guga:     '🥊 满蓄·全屏烈焰乱拳!',
          fatfish:  '⏳ 满蓄·全屏停机海啸!',
          doroguga: '💞 满蓄·双子超新星!'
        };
        setText('ssr-card-label', hud.ssrReady
          ? ((hero && readyLabels[hero.id]) || '👑 满蓄·点击全屏大招!')
          : '👑 SSR蓄力');
        setClass('btn-ssr-card', 'ssr-ready', hud.ssrReady);
        if (hud.ssrReady && hero && this._ssrSparksHero !== hero.id) {
          this._renderSsrReadySparks(hero.id);
        } else if (!hud.ssrReady && this._ssrSparksHero) {
          const sp = $('ssr-card-sparks');
          if (sp) sp.innerHTML = '';
          this._ssrSparksHero = null;
        }
        setClass('side-wing-left', 'ssr-ready-glow', hud.ssrReady && this.inBattle);
      }

      // 网梗技能卡 CD 遮罩（仅在整数秒或就绪状态变化时写 DOM）
      hud.skillStates.forEach((slot, idx) => {
        if (slot.card.id === 'sanlian' && !this._isSanlianUnlocked()) {
          const skL = 'sk_' + idx;
          if (prev[skL] !== -1) {
            prev[skL] = -1;
            const cdEl = $('skill-cd-' + idx);
            const btn = cdEl && cdEl.parentElement;
            if (cdEl && btn) {
              cdEl.classList.add('hidden');
              btn.classList.remove('ready', 'cooldown');
              btn.classList.add('sanlian-locked');
            }
          }
          return;
        }
        const inCd = slot.cdLeft > 0.05;
        const secVal = inCd ? Math.ceil(slot.cdLeft) : 0;
        const sk = 'sk_' + idx;
        if (prev[sk] === secVal) return;
        prev[sk] = secVal;
        const cdEl = $('skill-cd-' + idx);
        const btn = cdEl && cdEl.parentElement;
        if (!cdEl || !btn) return;
        btn.classList.remove('sanlian-locked');
        if (inCd) {
          cdEl.classList.remove('hidden');
          cdEl.textContent = secVal + 's';
          btn.classList.remove('ready');
          btn.classList.add('cooldown');
        } else {
          cdEl.classList.add('hidden');
          btn.classList.add('ready');
          btn.classList.remove('cooldown');
        }
      });
    },

    _renderSsrReadySparks(heroId) {
      const box = $('ssr-card-sparks');
      if (!box) return;
      this._ssrSparksHero = heroId;
      box.innerHTML = '';
      const pools = {
        naiwa:    ['⚡', '🤣', '👑', '✨'],
        doro:     ['🍊', '🌸', '✨', '🪶'],
        guga:     ['🥊', '🔥', '🍟', '💥'],
        fatfish:  ['⏳', '🍚', '🫧', '💎'],
        doroguga: ['💞', '🍊', '🥊', '✨']
      };
      const icons = pools[heroId] || pools.naiwa;
      const pts = [
        { x: '12%', y: '18%', d: '0s',    dur: '1.05s' },
        { x: '36%', y: '6%',  d: '0.25s', dur: '1.15s' },
        { x: '66%', y: '10%', d: '0.52s', dur: '1.00s' },
        { x: '90%', y: '22%', d: '0.78s', dur: '1.20s' },
        { x: '50%', y: '82%', d: '0.38s', dur: '1.10s' }
      ];
      pts.forEach((p, idx) => {
        const s = document.createElement('span');
        s.className = 'ssr-spark-dot';
        s.textContent = icons[idx % icons.length];
        s.style.setProperty('--sx', p.x);
        s.style.setProperty('--sy', p.y);
        s.style.setProperty('--sdel', p.d);
        s.style.setProperty('--sdur', p.dur);
        box.appendChild(s);
      });
    },

    onSsrCardReady(hero) {
      if (!hero) return;
      this.spawnCustomDanmaku(`👑 【${hero.name}】SSR 卡已蓄满！点击释放全屏终极觉醒大招！`, hero.apexColor || '#FFE46B');
      this._triggerWingEnter($('side-wing-left'), hero.id, 'wing-left-fx');
      // 不再弹顶部 Toast，避免与 B站 App 顶部「+关注 / 胶囊菜单」重叠遮挡（城墙右侧 SSR 卡按钮已自带高亮满蓄动画）
    },

    showApexCutin(hero, imgIdx) {
      // 去掉覆盖全屏的 #apex-cutin-overlay 特效，统一复用清爽的战场内侧边立绘特写（#battle-side-cutin）
      this.hideApexCutin();
      this.triggerUltimateSideCutin(hero, true);
    },

    _spawnApexParticles(heroId) {
      const layer = $('apex-fx-layer');
      if (!layer) return;
      layer.innerHTML = '';
      const pools = {
        naiwa:    ['🤣', '⚡', '👑', '✨', '★', '哈!'],
        doro:     ['🍊', '🌸', '🪶', '✨', '✦', '🍊'],
        guga:     ['🥊', '🍟', '💥', '🔥', '⚡', '🥊'],
        fatfish:  ['🍚', '⏳', '🫧', '✨', '💎', '🍚'],
        doroguga: ['🍊', '🥊', '🍟', '🌸', '💥', '💞']
      };
      const icons = pools[heroId] || pools.naiwa;
      const count = 18;
      for (let i = 0; i < count; i++) {
        const el = document.createElement('span');
        el.className = 'apex-fx-particle';
        el.textContent = icons[i % icons.length];
        const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.28;
        const dist = 120 + Math.random() * 145;
        const px = Math.round(Math.cos(ang) * dist);
        const py = Math.round(Math.sin(ang) * dist);
        const rot = Math.round((Math.random() - 0.5) * 320);
        const size = 16 + Math.round(Math.random() * 14);
        const dur = (1.1 + Math.random() * 0.75).toFixed(2);
        const delay = (Math.random() * 0.22).toFixed(2);
        el.style.setProperty('--px', `${px}px`);
        el.style.setProperty('--py', `${py}px`);
        el.style.setProperty('--prot', `${rot}deg`);
        el.style.setProperty('--p-size', `${size}px`);
        el.style.setProperty('--p-dur', `${dur}s`);
        el.style.setProperty('--p-delay', `${delay}s`);
        layer.appendChild(el);
      }
    },

    hideApexCutin() {
      const ov = $('apex-cutin-overlay');
      if (ov.classList.contains('hidden')) return;
      ov.classList.add('hidden');
      const layer = $('apex-fx-layer');
      if (layer) layer.innerHTML = '';
      clearTimeout(this._apexTimer);
    },

    showComboBadge(combo) {
      const el = $('combo-badge');
      el.textContent = `COMBO ×${combo}`;
      el.classList.remove('hidden');
      clearTimeout(this._comboT);
      this._comboT = setTimeout(() => el.classList.add('hidden'), 1400);
    },

    spawnDanmaku(poolKey, combo = 1) {
      if (!G.Storage.data.settings.danmaku) return;
      const arr = G.DANMAKU_POOL[poolKey];
      if (!arr || !arr.length) return;
      const text = arr[Math.floor(Math.random() * arr.length)];
      const colors = poolKey === 'match4'
        ? ['#8CE99A', '#FFE46B', '#74C0FC']
        : (poolKey === 'match3' ? ['#FFFFFF', '#FFE8A3', '#B2F2BB'] : ['#FFFFFF', '#FFE46B', '#FF9EC0', '#8CE99A', '#74C0FC']);
      this.spawnCustomDanmaku(text, colors[Math.floor(Math.random() * colors.length)]);
      if (G.Audio && G.Audio.danmakuPop) {
        G.Audio.danmakuPop(poolKey, combo);
      }
    },

    spawnCustomDanmaku(text, color = '#FFFFFF') {
      if (!G.Storage.data.settings.danmaku) return;
      const layer = $('danmaku-layer');
      if (!layer) return;
      const node = document.createElement('div');
      node.className = 'danmaku-item';
      node.textContent = text;
      node.style.color = color;
      node.style.top = (8 + Math.floor(Math.random() * 5) * 22) + 'px';
      layer.appendChild(node);
      setTimeout(() => node.remove(), 3700);
    },

    // ============== 局内肉鸽三选一强化（复刻参考图左下） ==============
    openRogueModal(nextWaveIdx, totalWaves) {
      this.match3.enabled = false;
      this.rogueRefreshLeft = 1;
      $('rogue-sub-text').textContent = `准备迎战第 ${nextWaveIdx + 1}/${totalWaves} 波！选 1 张强力 Buff`;
      this._renderRogueChoices();
      $('modal-roguelike').classList.remove('hidden');
    },

    _renderRogueChoices() {
      const pool = [...G.ROGUE_UPGRADES].sort(() => Math.random() - 0.5).slice(0, 3);
      if (G.Audio && G.Audio.preloadRogueVoices) {
        G.Audio.preloadRogueVoices(pool.map(u => u.id));
      }
      const list = $('rogue-cards');
      list.innerHTML = '';
      const rarityName = { common: '普通', rare: '稀有', epic: '史诗' };

      pool.forEach((upg, idx) => {
        const card = document.createElement('button');
        card.className = `rogue-card rogue-rarity-${upg.rarity || 'common'}`;
        card.style.setProperty('--card-i', String(idx));
        const memePill = upg.memeTag ? `<span class="rogue-meme-tag">#${upg.memeTag} 🔊</span>` : '';
        card.innerHTML = `
          <div class="rogue-icon-box">${upg.icon}</div>
          <div class="rogue-card-body">
            <div class="rogue-title">
              <span>${upg.name}</span>
              <span class="rarity-tag rarity-${upg.rarity}">${rarityName[upg.rarity]}</span>
              ${memePill}
            </div>
            <div class="rogue-desc">${upg.desc}</div>
          </div>
        `;
        card.addEventListener('click', () => {
          if (G.Audio && G.Audio.playRogueMemeVoice) {
            G.Audio.playRogueMemeVoice(upg.id);
          } else {
            G.Audio.match(3, 2);
          }
          this.battle.applyRogueUpgrade(upg);
          $('modal-roguelike').classList.add('hidden');
          this.battle.paused = false;
          this.match3.enabled = true;
          this.spawnCustomDanmaku(upg.danmaku || `✨ 获得强化：${upg.name}！`, '#8CE99A');
        });
        list.appendChild(card);
      });

      const refBtn = $('btn-rogue-refresh');
      refBtn.textContent = `🔄 刷新强化 (剩余 ${this.rogueRefreshLeft} 次)`;
      refBtn.disabled = this.rogueRefreshLeft <= 0;
      refBtn.style.opacity = this.rogueRefreshLeft > 0 ? '1' : '0.5';
    },

    // ============== 结算与里程碑解锁 ==============
    handleBattleEnd(summary) {
      this.match3.enabled = false;
      const save = G.Storage.data;
      const banner = $('result-banner');
      const body = $('result-body');
      const actions = $('result-actions');
      let unlockHtml = '';

      if (summary.mode === 'pve') {
        const stage = summary.stage;
        const targetClears = stage.targetClears || (stage.isBoss ? 5 : 3);
        if (summary.victory) {
          banner.className = 'result-banner victory';
          banner.textContent = stage.isBoss ? '👑 Boss 讨伐成功！' : '🎉 防守成功！';
          const prevClears = G.Storage.getStageClears ? G.Storage.getStageClears(stage.id) : 0;
          const newClears = G.Storage.recordStageClear ? G.Storage.recordStageClear(stage.id) : (prevClears + 1);
          const repeatMult = newClears <= 1 ? 1.0 : Math.min(1.60, 1.0 + (newClears - 1) * 0.15);
          const luckBonus = 1 + (save.permUpgrades.luck || 0) * 0.1 + ((this.battle.runStats && this.battle.runStats.coinBonus) || 0);
          const diffMult = (this.battle.difficulty && this.battle.difficulty.coinMult) || 1;
          const baseCoins = Math.round(stage.coinReward * luckBonus * diffMult * repeatMult);
          const justMastered = prevClears < targetClears && newClears >= targetClears;
          const masteryBonus = justMastered ? (stage.masteryBonusCoins || Math.round(stage.coinReward * 1.4)) : 0;
          const totalCoins = baseCoins + masteryBonus;
          save.coins += totalCoins;
          if (stage.id > save.maxClearedStage) {
            save.maxClearedStage = stage.id;
          }

          // 检查第 5/10/15/25 关新角色（含25关咕嘎×Doro合体主将）＆ 后续网梗技能卡解锁！
          let newlyUnlockedHero = null;
          if (stage.unlockReward) {
            const rw = stage.unlockReward;
            const msgs = [];
            if (rw.type === 'hero' && !save.unlockedHeroes.includes(rw.id)) {
              save.unlockedHeroes.push(rw.id);
              newlyUnlockedHero = G.HEROES.find(x => x.id === rw.id) || null;
              msgs.push(`🎊 里程碑收编：成功解锁 ${rw.label}！<br><small>可在下方直接一键切换新角色出战，体验TA的专属表情包棋盘！</small>`);
            } else if (rw.type === 'skill' && !save.unlockedSkills.includes(rw.id)) {
              save.unlockedSkills.push(rw.id);
              if (save.equippedSkills.length < 3) save.equippedSkills.push(rw.id);
              msgs.push(`🃏 获得全新网梗技能卡：${rw.label}！`);
            }
            if (rw.extraSkill && !save.unlockedSkills.includes(rw.extraSkill.id)) {
              save.unlockedSkills.push(rw.extraSkill.id);
              if (save.equippedSkills.length < 3) save.equippedSkills.push(rw.extraSkill.id);
              msgs.push(`🃏 同步解锁：${rw.extraSkill.label}！`);
            }
            if (msgs.length > 0) {
              unlockHtml = `<div class="unlock-highlight">${msgs.join('<br>')}</div>`;
            }
          }
          G.Storage.save(true);
          if (G.ToySDK && G.ToySDK.submitSettlementScores) {
            G.ToySDK.submitSettlementScores(save, G.Storage.getTotalClears ? G.Storage.getTotalClears() : 0);
          }

          const pct = Math.min(100, Math.round((newClears / targetClears) * 100));
          const masteryBanner = justMastered
            ? `<div class="mastery-highlight">👑 首次达成【${targetClears}/${targetClears} 满次精通】！<br>额外豪礼 <b>💰 +${masteryBonus} 金币</b>！</div>`
            : '';
          const clearSubText = newClears < targetClears
            ? `再通关 <b>${targetClears - newClears}</b> 次满通，额外领 <b>💰 +${stage.masteryBonusCoins || Math.round(stage.coinReward * 1.4)}</b> 精通大奖！`
            : `👑 本关已满通！继续刷关享 <b>+${Math.round((repeatMult - 1) * 100)}%</b> 多通金币加成！`;
          const repeatTag = repeatMult > 1 ? ` <small style="color:#1E9952">(含多通 +${Math.round((repeatMult - 1) * 100)}%)</small>` : '';

          body.innerHTML = `
            <div>通关关卡：<b>${stage.name}</b></div>
            <div>击退敌军：<b>${summary.kills}</b> 只 · 最高连击：<b>×${summary.maxCombo}</b></div>
            <div>获得奖励：<b>💰 +${baseCoins} 金币</b>${repeatTag}</div>
            <div class="result-clear-card ${newClears >= targetClears ? 'is-mastered' : ''}">
              <div class="result-clear-head">
                <span>🏅 本关累计通关</span>
                <b>第 ${newClears} 次（${newClears >= targetClears ? '👑 满次精通' : `${newClears}/${targetClears}`}）</b>
              </div>
              <div class="result-clear-bar"><div class="result-clear-fill" style="width:${pct}%"></div></div>
              <div class="result-clear-tip">${clearSubText}</div>
            </div>
            ${masteryBanner}
            ${unlockHtml}
            <div class="result-share-row">
              <button id="res-toy-share" class="btn-cartoon btn-purple btn-xs flex-1">📤 分享给好友</button>
              <button id="res-toy-poster" class="btn-cartoon btn-gold btn-xs flex-1">🖼️ 生成战绩海报</button>
            </div>
          `;
          const hasNext = stage.id < G.STAGES.length;
          const replayLabel = newClears < targetClears ? `🔁 再刷 (${newClears}/${targetClears})` : `🔁 再刷 (${newClears}次)`;
          actions.innerHTML = `
            <button id="res-home" class="btn-cartoon btn-gold btn-sm">🏠 营地</button>
            <button id="res-replay" class="btn-cartoon btn-purple btn-sm flex-1">${replayLabel}</button>
            ${newlyUnlockedHero && hasNext
              ? `<button id="res-switch-next" class="btn-cartoon btn-emerald btn-sm flex-1">✨ 换${newlyUnlockedHero.name}下关</button>`
              : (hasNext ? '<button id="res-next" class="btn-cartoon btn-emerald btn-sm flex-1">➡ 下一关</button>' : '')
            }
          `;
          $('res-home').addEventListener('click', () => this.exitToHome());
          $('res-toy-share') && $('res-toy-share').addEventListener('click', () => {
            G.Audio.click();
            this.triggerToyShare('index.html');
          });
          $('res-toy-poster') && $('res-toy-poster').addEventListener('click', () => {
            G.Audio.click();
            this.triggerToyPoster({ headline: `🎉 刚刚通关 ${stage.name}！` });
          });
          $('res-replay').addEventListener('click', () => {
            $('modal-result').classList.add('hidden');
            this.startPveStage(stage.id);
          });
          if (newlyUnlockedHero && hasNext) {
            $('res-switch-next').addEventListener('click', () => {
              save.selectedHero = newlyUnlockedHero.id;
              G.Storage.save();
              G.Sprites.preloadHeroSprites && G.Sprites.preloadHeroSprites(newlyUnlockedHero.id);
              $('modal-result').classList.add('hidden');
              this.startPveStage(stage.id + 1);
            });
          } else if (hasNext) {
            $('res-next').addEventListener('click', () => {
              $('modal-result').classList.add('hidden');
              this.startPveStage(stage.id + 1);
            });
          }
        } else {
          banner.className = 'result-banner defeat';
          banner.textContent = '💥 防线失守了...';
          const consolation = 15 + stage.id * 2;
          save.coins += consolation;
          G.Storage.save();
          body.innerHTML = `
            <div>别灰心！去「永久强化」升一下攻击或换个主将再战！</div>
            <div>本局击退 <b>${summary.kills}</b> 只敌军 · 鼓励金币 <b>💰 +${consolation}</b></div>
          `;
          actions.innerHTML = `
            <button id="res-home" class="btn-cartoon btn-gold btn-md flex-1">🏠 回营地强化</button>
            <button id="res-retry" class="btn-cartoon btn-coral btn-md flex-1">🔄 再试一次</button>
          `;
          $('res-home').addEventListener('click', () => this.exitToHome());
          $('res-retry').addEventListener('click', () => {
            $('modal-result').classList.add('hidden');
            this.startPveStage(stage.id);
          });
        }
      } else {
        // PvP 联机对打结算（真人实时联机采用服务器权威结算；镜像切磋同步上报服务器全服榜！）
        const win = summary.victory;
        const srv = summary.serverSettlement || null;
        banner.className = 'result-banner ' + (win ? 'victory' : 'defeat');
        banner.textContent = win
          ? (srv ? '🏆 真人联机大获全胜！' : '🏆 联机对打获胜！')
          : (srv ? '😤 真人联机惜败！' : '😤 惜败对手！');

        let eloDelta = win ? 28 : -16;
        let newRankText = '';
        if (srv) {
          eloDelta = Number(srv.eloDelta) || 0;
          if (typeof srv.newElo === 'number') save.pvp.elo = srv.newElo;
          if (typeof srv.wins === 'number') save.pvp.wins = srv.wins;
          if (typeof srv.losses === 'number') save.pvp.losses = srv.losses;
          if (srv.newRank > 0) newRankText = ` · 全服第 <b>${srv.newRank}</b> 名`;
        } else {
          save.pvp.elo = Math.max(600, save.pvp.elo + eloDelta);
          if (win) save.pvp.wins++; else save.pvp.losses++;
          const oppElo = (this.battle && this.battle.pvpOpponent && this.battle.pvpOpponent.elo) || save.pvp.elo;
          if (G.Net && G.Net.reportSoloResult) {
            G.Net.reportSoloResult(win, oppElo, 'mirror').then(res => {
              if (res && res.ok) this.refreshHomeUI();
            });
          }
        }
        const coins = win ? (srv ? 110 : 90) : 35;
        save.coins += coins;

        // 编码本局真实操作镜像，供好友粘贴约战！
        const ghostCode = G.Storage.encodeGhost({
          name: (G.Net && G.Net.getPlayerName()) || `${this.battle.mainHero.name}战神`,
          heroId: this.battle.mainHero.id,
          elo: save.pvp.elo,
          events: summary.recordedEvents
        });
        if (ghostCode) save.pvp.lastGhostCode = ghostCode;
        G.Storage.save(true);
        if (G.ToySDK && G.ToySDK.submitSettlementScores) {
          G.ToySDK.submitSettlementScores(save, G.Storage.getTotalClears ? G.Storage.getTotalClears() : 0);
        }

        const reasonMap = {
          ko: win ? '💥 成功推爆对方防线！' : '💥 我方城墙防线失守！',
          timeout: win ? '⏱ 2分钟到点·我方血量领先获胜！' : '⏱ 2分钟到点·对方血量领先！',
          forfeit: win ? '🏳️ 对手认输离场，你直接获胜！' : '🏳️ 你主动退出了本局对决',
          disconnect: win ? '📡 对手断线离场，判定你获胜！' : '📡 网络波动导致对局中断'
        };
        const reasonHtml = srv && reasonMap[srv.reason] ? `<div style="color:#167AE6;font-weight:900;">${reasonMap[srv.reason]}</div>` : '';
        const rank = G.getRankInfo(save.pvp.elo);
        const friendRoomCode = (srv && srv.mode === 'room' && this._isFriendRoomCode(srv.code))
          ? String(srv.code).trim().toUpperCase()
          : ((this.currentPvpContext && this.currentPvpContext.isFriendRoom && this.currentPvpContext.roomCode) || null);

        if (friendRoomCode) {
          this.rematchRoomCode = friendRoomCode;
          this.lastFriendRoomCode = friendRoomCode;
          if ($('input-room-code')) $('input-room-code').value = friendRoomCode;
          const hasValidInvite = Boolean(
            this.rematchInvite &&
            this.rematchInvite.code === friendRoomCode &&
            (Date.now() - this.rematchInvite.ts < 120000)
          );
          this.rematchState = hasValidInvite ? 'invited' : 'idle';
        } else {
          this.rematchRoomCode = null;
          this.rematchState = 'idle';
        }

        const rematchBoxHtml = friendRoomCode
          ? `<div id="result-rematch-box" class="result-rematch-box"></div>`
          : '';

        body.innerHTML = `
          ${reasonHtml}
          <div>我方残血：<b>${Math.ceil(summary.playerHp)}</b> VS 对手残血：<b>${Math.ceil(summary.oppHp)}</b></div>
          <div>发送干扰障碍：<b>${summary.pvpGarbageSent}</b> 次 · 最高连击：<b>×${summary.maxCombo}</b></div>
          <div>段位积分：<b>${save.pvp.elo} (${eloDelta >= 0 ? '+' : ''}${eloDelta})</b> · ${rank.icon} ${rank.name}${newRankText}</div>
          <div>奖励：<b>💰 +${coins} 金币</b></div>
          <div class="unlock-highlight" style="font-size:11px;">${srv ? '🌐 战绩已实时写入全服段位总榜！' : '📤 本局已同步至全服排名并生成「镜像约战码」！'}</div>
          ${rematchBoxHtml}
          <div class="result-share-row">
            <button id="res-pvp-share" class="btn-cartoon btn-purple btn-xs flex-1">📤 分享战绩</button>
            <button id="res-pvp-poster" class="btn-cartoon btn-gold btn-xs flex-1">🖼️ 战绩海报</button>
          </div>
        `;
        if (friendRoomCode) {
          actions.innerHTML = `
            <button id="res-home" class="btn-cartoon btn-gold btn-md">🏠 营地</button>
            <button id="res-rank" class="btn-cartoon btn-emerald btn-md">🏆 排名</button>
            <button id="res-pvp-again" class="btn-cartoon btn-coral btn-md flex-1">🔄 再来一局</button>
          `;
        } else {
          actions.innerHTML = `
            <button id="res-home" class="btn-cartoon btn-gold btn-md flex-1">🏠 回营地</button>
            <button id="res-rank" class="btn-cartoon btn-emerald btn-md flex-1">🏆 看全服排名</button>
            <button id="res-pvp-again" class="btn-cartoon btn-coral btn-md flex-1">⚔️ 再打一局</button>
          `;
        }
        $('res-home').addEventListener('click', () => {
          this._cancelFriendRematchWait();
          this.exitToHome();
        });
        $('res-pvp-share') && $('res-pvp-share').addEventListener('click', () => {
          G.Audio.click();
          this.triggerToyShare('index.html');
        });
        $('res-pvp-poster') && $('res-pvp-poster').addEventListener('click', () => {
          G.Audio.click();
          this.triggerToyPoster({ headline: win ? `🏆 联机获胜 · ${rank.name} (${save.pvp.elo}分)` : `⚔️ 联机激战 · ${rank.name} (${save.pvp.elo}分)` });
        });
        $('res-rank').addEventListener('click', () => {
          this._cancelFriendRematchWait();
          $('modal-result').classList.add('hidden');
          this.exitToHome();
          this.openRanking('board');
        });
        if (friendRoomCode) {
          this._renderResultRematchUI();
          $('res-pvp-again').addEventListener('click', () => {
            G.Audio.click();
            this._handleFriendRematchClick(friendRoomCode);
          });
        } else {
          $('res-pvp-again').addEventListener('click', () => {
            $('modal-result').classList.add('hidden');
            this.exitToHome();
            this.openPvpLobby();
          });
        }
      }

      $('modal-result').classList.remove('hidden');
    },

    // 无损预览多通结算卡片（?preview=victory 专用，绝不写入存档）
    _showPreviewVictoryModal(stage) {
      const targetClears = stage.targetClears || (stage.isBoss ? 5 : 3);
      const curClears = Math.max(1, G.Storage.getStageClears ? G.Storage.getStageClears(stage.id) : 1);
      const demoClears = Math.min(targetClears, curClears + 1);
      const pct = Math.min(100, Math.round((demoClears / targetClears) * 100));
      const banner = $('result-banner');
      const body = $('result-body');
      const actions = $('result-actions');
      banner.className = 'result-banner victory';
      banner.textContent = stage.isBoss ? '👑 Boss 讨伐成功！' : '🎉 防守成功！';
      body.innerHTML = `
        <div>通关关卡：<b>${stage.name}</b></div>
        <div>击退敌军：<b>38</b> 只 · 最高连击：<b>×5</b></div>
        <div>获得奖励：<b>💰 +${stage.coinReward} 金币</b> <small style="color:#1E9952">(含多通 +15%)</small></div>
        <div class="result-clear-card ${demoClears >= targetClears ? 'is-mastered' : ''}">
          <div class="result-clear-head">
            <span>🏅 本关累计通关</span>
            <b>第 ${demoClears} 次（${demoClears >= targetClears ? '👑 满次精通' : `${demoClears}/${targetClears}`}）</b>
          </div>
          <div class="result-clear-bar"><div class="result-clear-fill" style="width:${pct}%"></div></div>
          <div class="result-clear-tip">${demoClears < targetClears ? `再通关 <b>${targetClears - demoClears}</b> 次满通，额外领 <b>💰 +${stage.masteryBonusCoins}</b> 精通大奖！` : '👑 本关已满通！继续刷关享多通金币加成！'}</div>
        </div>
      `;
      actions.innerHTML = `
        <button id="res-home" class="btn-cartoon btn-gold btn-sm">🏠 营地</button>
        <button id="res-replay" class="btn-cartoon btn-purple btn-sm flex-1">🔁 再刷 (${demoClears}/${targetClears})</button>
        <button id="res-next" class="btn-cartoon btn-emerald btn-sm flex-1">➡ 下一关</button>
      `;
      $('res-home').addEventListener('click', () => this.exitToHome());
      $('res-replay').addEventListener('click', () => { $('modal-result').classList.add('hidden'); this.startPveStage(stage.id); });
      $('res-next').addEventListener('click', () => { $('modal-result').classList.add('hidden'); this.startPveStage(Math.min(G.STAGES.length, stage.id + 1)); });
      $('modal-result').classList.remove('hidden');
    },

    // ============== 备战库 / 独立梗卡 / 独立图鉴弹窗 ==============
    openArmory(tabName, standalone) {
      this.activeArmoryTab = tabName || 'heroes';
      if (typeof standalone === 'boolean') {
        this.armoryStandalone = standalone;
      }
      const isSolo = Boolean(this.armoryStandalone);
      const titleEl = $('armory-modal-title');
      const tabBar = $('armory-tab-bar');
      if (tabBar) tabBar.classList.toggle('hidden', isSolo);
      if (titleEl) {
        if (isSolo && this.activeArmoryTab === 'skills') titleEl.textContent = '🃏 网梗技能卡';
        else if (isSolo && this.activeArmoryTab === 'gallery') titleEl.textContent = '📖 图鉴';
        else if (isSolo && this.activeArmoryTab === 'guide') titleEl.textContent = '📖 进化图鉴与规则';
        else titleEl.textContent = '🎒 备战库';
      }
      document.querySelectorAll('[data-armory-tab]').forEach(t => {
        t.classList.toggle('active', t.dataset.armoryTab === this.activeArmoryTab);
      });
      const body = $('armory-content');
      const save = G.Storage.data;
      body.innerHTML = '';

      if (this.activeArmoryTab === 'heroes') {
        body.innerHTML = `<div class="section-label"><span>明确区分：上方【全身出击形态】vs 棋盘【专属无边框表情包】</span><span>已解锁 ${save.unlockedHeroes.length}/${G.HEROES.length}</span></div>`;
        G.HEROES.forEach(hero => {
          const unlocked = save.unlockedHeroes.includes(hero.id);
          const selected = save.selectedHero === hero.id;
          const cs = hero.combatSprites || { 1: 0, 2: 1, 3: 3 };

          // ⚔️ 明确展示：3消弱形态 / 4消强形态 / 5消终极觉醒全身战斗形象
          const combatHtml = [1, 2, 3].map(tier => `
            <div class="combat-form-chip">
              <img src="./assets/sprites/${hero.id}_full_${cs[tier]}.png" alt="${hero.tiers[tier].name}">
              <span class="tile-preview-name">${tier === 1 ? '3消·弱' : (tier === 2 ? '4消·强' : '5消·终极')}</span>
              <span class="tile-preview-role">${hero.tiers[tier].name}</span>
            </div>
          `).join('');

          // 🧩 明确展示：选定该主将（含咕嘎×Doro双子合体）时，棋盘内 4 种高辨识无边框表情包形态
          const tilesHtml = (hero.boardTiles || []).map(bt => `
            <div class="tile-preview-chip">
              <div class="tile-pair-imgs">
                <img src="./assets/sprites/${bt.spriteHero || hero.id}_full_${bt.sprite != null ? bt.sprite : 0}.png" alt="${bt.name}">
              </div>
              <span class="tile-preview-name">${bt.name}</span>
              <span class="tile-preview-role">${bt.desc}</span>
            </div>
          `).join('');

          const memeTagsHtml = (hero.memeTags || []).map(tag => `<span class="meme-tag-pill">#${tag}</span>`).join('');
          const hasCustom = G.Audio && G.Audio.hasCustomVoice && G.Audio.hasCustomVoice(hero.id);
          const card = document.createElement('div');
          card.className = `hero-card ${selected ? 'selected' : ''} ${unlocked ? '' : 'locked'}`;
          card.innerHTML = `
            <div class="hero-card-top">
              <div class="hero-avatar-box" style="background:${hero.color};">
                <img src="${hero.tachie || `./assets/sprites/${hero.id}_full_${cs[2]}.png`}" alt="${hero.name}">
              </div>
              <div class="hero-info">
                <div class="hero-name-row">
                  <span>${hero.index + 1}. ${hero.name}</span>
                  <span class="mini-chip">${hero.role}</span>
                  ${selected ? '<span class="mini-chip" style="background:#8CE99A">出战中</span>' : ''}
                </div>
                <div class="hero-desc">${hero.passiveDesc}</div>
              </div>
              ${unlocked
                ? `<button class="btn-cartoon ${selected ? 'btn-gold' : 'btn-emerald'} btn-xs" data-pick-hero="${hero.id}">${selected ? '当前主将' : '切换出战'}</button>`
                : `<span class="mini-chip" style="background:#FFE3E3">第${hero.unlockStage}关解锁</span>`
              }
            </div>
            <div class="meme-origin-strip">
              <div class="meme-tags-row">${memeTagsHtml}</div>
              <div><b>📌 热门梗出处：</b>${hero.memeOrigin || hero.title}</div>
            </div>
            <div class="armory-sub-title">⚔️ 派出去的全身攻击形象（3/4/5消进化）</div>
            <div class="combat-forms-row">${combatHtml}</div>
            <div class="armory-sub-title">🧩 选TA出战时的棋盘无边框表情包（4种独立造型，一眼区分）</div>
            <div class="hero-tiles-preview">${tilesHtml}</div>
            <div class="evo-strip">
              <div style="display:flex;align-items:center;justify-content:space-between;gap:4px;margin-bottom:4px;flex-wrap:wrap;">
                <b>${hero.ultIcon} 专属五消大招《${hero.ultName}》</b>
                <div style="display:flex;gap:4px;align-items:center;">
                  <button class="btn-cartoon btn-gold btn-xs" style="padding:2px 7px;font-size:10px;" data-test-voice="${hero.id}">🔊 试听</button>
                  <button class="btn-cartoon btn-emerald btn-xs" style="padding:2px 7px;font-size:10px;" data-upload-voice="${hero.id}">📂 换音频</button>
                  ${hasCustom ? `<button class="btn-cartoon btn-coral btn-xs" style="padding:2px 6px;font-size:10px;" data-reset-voice="${hero.id}">↩默认</button>` : ''}
                </div>
              </div>
              <div>${hero.ultDesc}</div>
              <span style="color:#9A4C18;font-weight:900;">💬 台词：“${hero.ultQuote || ''}”</span>
            </div>
          `;
          body.appendChild(card);
        });

        body.querySelectorAll('[data-pick-hero]').forEach(btn => {
          btn.addEventListener('click', () => {
            G.Storage.data.selectedHero = btn.dataset.pickHero;
            G.Storage.save();
            G.Sprites.preloadHeroSprites && G.Sprites.preloadHeroSprites(btn.dataset.pickHero);
            G.Audio.preloadHeroAnnouncer && G.Audio.preloadHeroAnnouncer(btn.dataset.pickHero);
            G.Audio.click();
            this.openArmory('heroes');
            this.refreshHomeUI();
          });
        });
        body.querySelectorAll('[data-test-voice]').forEach(btn => {
          btn.addEventListener('click', () => {
            const hid = btn.dataset.testVoice;
            if (!G.Audio.enabled) {
              this.showToast('当前音效已静音，请先打开右上角 🔊 音效开关！');
              return;
            }
            G.Audio.playHeroUltVoice && G.Audio.playHeroUltVoice(hid);
            const hObj = G.HEROES.find(x => x.id === hid);
            this.showToast(`🔊 正在试听【${hObj ? hObj.name : hid}】热梗技能音效！`);
          });
        });
        body.querySelectorAll('[data-upload-voice]').forEach(btn => {
          btn.addEventListener('click', () => {
            const hid = btn.dataset.uploadVoice;
            const inp = document.createElement('input');
            inp.type = 'file';
            inp.accept = 'audio/*';
            inp.addEventListener('change', () => {
              const file = inp.files && inp.files[0];
              if (!file) return;
              if (file.size > 1200 * 1024) {
                this.showToast('音频文件建议控制在 1.2MB 以内（2~5秒短梗音效效果最好）！');
                return;
              }
              const reader = new FileReader();
              reader.onload = () => {
                const ok = G.Audio.setCustomVoice && G.Audio.setCustomVoice(hid, reader.result);
                if (ok) {
                  G.Audio.playHeroUltVoice && G.Audio.playHeroUltVoice(hid);
                  this.showToast('✅ 已替换为你的本地热梗音效，马上试听！');
                  this.openArmory('heroes');
                } else {
                  this.showToast('保存失败：文件偏大，请剪成 3~5 秒短音频再试');
                }
              };
              reader.readAsDataURL(file);
            });
            inp.click();
          });
        });
        body.querySelectorAll('[data-reset-voice]').forEach(btn => {
          btn.addEventListener('click', () => {
            const hid = btn.dataset.resetVoice;
            G.Audio.clearCustomVoice && G.Audio.clearCustomVoice(hid);
            this.showToast('↩ 已恢复默认热梗音效！');
            this.openArmory('heroes');
          });
        });
      } else if (this.activeArmoryTab === 'skills') {
        body.innerHTML = `<div class="section-label"><span>网梗技能卡（最多装配 3 张带入战斗）</span><span>已装配 ${save.equippedSkills.length}/3</span></div>`;
        const slState = (G.ToySDK && G.ToySDK.sanlianState) || { bvid: G.SANLIAN_VIDEO_BVID || 'BV1FEUazcEHm', liked: false, coinCount: 0, favorited: false, unlocked: false, fullTriple: false };
        G.SKILL_CARDS.forEach(sk => {
          const isSanlian = sk.id === 'sanlian';
          const unlocked = isSanlian ? Boolean(slState.unlocked) : save.unlockedSkills.includes(sk.id);
          const equipped = save.equippedSkills.includes(sk.id);
          const item = document.createElement('div');
          item.className = `skill-card-item ${equipped && unlocked ? 'equipped' : ''} ${unlocked ? '' : 'locked'} ${isSanlian && slState.fullTriple ? 'sanlian-card-max' : ''}`;

          const sanlianProgressHtml = isSanlian ? `
            <div class="sanlian-inline-bar">
              <span class="sl-mini-pill ${slState.liked ? 'lit' : ''}">👍 ${slState.liked ? '已赞' : '未赞'}</span>
              <span class="sl-mini-pill ${slState.coinCount > 0 ? 'lit' : ''}">💰 ${slState.coinCount > 0 ? '已投币' : '未投币'}</span>
              <span class="sl-mini-pill ${slState.favorited ? 'lit' : ''}">⭐ ${slState.favorited ? '已收藏' : '未收藏'}</span>
              <span class="sl-mini-bv">${sk.bvid || 'BV1FEUazcEHm'}</span>
            </div>
          ` : '';

          let actionHtml = '';
          if (isSanlian) {
            if (!unlocked) {
              actionHtml = `<button class="btn-cartoon btn-gold btn-xs" data-open-sanlian="1">📺 去三连解锁</button>`;
            } else {
              const eqBtn = `<button class="btn-cartoon ${equipped ? 'btn-coral' : 'btn-emerald'} btn-xs" data-toggle-skill="${sk.id}">${equipped ? '卸下' : '装配'}</button>`;
              const maxBtn = slState.fullTriple
                ? `<span class="mini-chip" style="background:#FFF3BF;color:#8A4B00">👑 真三连MAX</span>`
                : `<button class="btn-cartoon btn-gold btn-xs" data-open-sanlian="1">✨ 升MAX</button>`;
              actionHtml = `<div class="skill-card-actions">${eqBtn}${maxBtn}</div>`;
            }
          } else {
            actionHtml = unlocked
              ? `<button class="btn-cartoon ${equipped ? 'btn-coral' : 'btn-emerald'} btn-xs" data-toggle-skill="${sk.id}">${equipped ? '卸下' : '装配'}</button>`
              : `<span class="mini-chip" style="background:#FFE3E3">第${sk.unlockStage}关解锁</span>`;
          }

          item.innerHTML = `
            <div class="skill-card-icon">${isSanlian && !unlocked ? '🔒' : (isSanlian && slState.fullTriple ? '✨' : sk.icon)}</div>
            <div class="hero-info">
              <div class="hero-name-row">
                <span>《${sk.name}》</span>
                <span class="mini-chip">${sk.rarity} · CD ${isSanlian && slState.fullTriple ? (sk.maxCd || 13) : sk.cd}s</span>
              </div>
              <div class="hero-desc">${sk.desc}</div>
              ${sanlianProgressHtml}
            </div>
            ${actionHtml}
          `;
          body.appendChild(item);
        });
        body.querySelectorAll('[data-open-sanlian]').forEach(btn => {
          btn.addEventListener('click', () => {
            G.Audio.click();
            this.openSanlianModal(false);
          });
        });
        body.querySelectorAll('[data-toggle-skill]').forEach(btn => {
          btn.addEventListener('click', () => {
            const id = btn.dataset.toggleSkill;
            const eq = save.equippedSkills;
            if (eq.includes(id)) {
              if (eq.length <= 1) { this.showToast('至少保留 1 张网梗技能卡！'); return; }
              save.equippedSkills = eq.filter(x => x !== id);
            } else {
              if (eq.length >= 3) { this.showToast('最多只能装配 3 张技能卡，请先卸下一张！'); return; }
              save.equippedSkills.push(id);
            }
            G.Storage.save();
            G.Audio.click();
            this.openArmory('skills', this.armoryStandalone);
          });
        });
      } else if (this.activeArmoryTab === 'gallery') {
        this._renderHeroGallery(body);
      } else {
        body.innerHTML = `
          <div class="info-box">
            <strong>🧩 方案2 · 单主将无边框表情包棋盘规则</strong><br>
            选定任意角色（1.奶娃 / 2.Doro / 3.咕嘎 / 4.大肥鱼）作为主将后，棋盘全部切换为<b>该角色专属的 4 种高辨识无边框表情包造型</b>（无方块框、无格子底，靠动作与道具轮廓一眼区分，相同表情包即可连消）！<br><br>
            <strong>✨ 宾果式三/四/五消进化 & 自由城墙攻防</strong><br>
            • <b>3 连消</b>：派出主将 <b>1阶·弱形态</b> 越过城墙自由寻敌攻击<br>
            • <b>直线 4 连消</b>：生成<b>光束特效格</b> + 触发角色梗动态特效 + 派出 <b>2阶·强形态</b><br>
            • <b>L/T 型 5 消</b>：生成<b>3×3 爆破格</b> + 派出重装 AOE 与护卫<br>
            • <b>直线 5 连消</b>：生成<b>🌈 彩虹魔力星</b> + 召唤 <b>3阶·终极形态</b> + <b>直接免费释放五消大招！</b><br>
            • <b>累计消除 52 个</b>：触发 <b>SSR 最强觉醒 Cut-In 全屏特写</b>，召唤限时 22 秒巨型霸体最强形态！<br>
            • <b>12 秒智能提示</b>：思考超过 12 秒自动高亮发光推荐交换步。
          </div>
          <div class="info-box" style="margin-top:10px;">
            <strong>✨ 难度节奏 & 每关多次通关机制</strong><br>
            • <b>平滑难度曲线</b>：<b>1~25 关</b>轻松爽消丝滑收编 5 位主将，<b>第 26~100 关</b>无断层循序渐进慢慢增长难度！<br>
            • <b>每关通关次数 · 多次通关</b>：通关 1 次即解锁下一关；普通关刷满 <b>3 次</b>、Boss 关刷满 <b>5 次</b> 达成<b>👑满次精通</b>领巨额金币大奖！每次重刷均享最高 <b>+60%</b> 多通金币加成，支持无限刷关！<br><br>
            <strong>🚧 障碍物破解指南</strong><br>
            • <b>❓问号盲盒 / 💧捣乱泡泡 / 404贴纸</b>：在其上下左右相邻格完成 1 次消除即可炸开。<br>
            • <b>🔒服务器繁忙锁</b>：可参与同色连消或用特效格直接炸开，大肥鱼大招与《大肥鱼吞并》可一键清障！
          </div>
        `;
      }

      $('modal-armory').classList.remove('hidden');
    },

    // ============== 📖 图鉴：角色形象收藏馆（5大主将 39 款典藏立绘＆表情包收藏 + 点击放大赏析＆试听原声） ==============
    _renderHeroGallery(body) {
      const save = G.Storage.data;
      const gallery = G.HERO_GALLERY || {};
      const monsters = G.MONSTER_GALLERY || [];
      const subMode = this.gallerySubMode || 'heroes';
      const filterHero = this.galleryFilter || 'all';

      let totalArt = 0;
      let ownedArt = 0;
      G.HEROES.forEach(h => {
        const list = gallery[h.id] || [];
        totalArt += list.length;
        if (save.unlockedHeroes.includes(h.id)) ownedArt += list.length;
      });
      const pct = totalArt > 0 ? Math.round((ownedArt / totalArt) * 100) : 0;

      const subSwitchHtml = `
        <div class="gallery-mode-switch">
          <button class="gallery-mode-btn ${subMode === 'heroes' ? 'active' : ''}" data-gmode="heroes">🦸 主将形象 (${ownedArt}/${totalArt})</button>
          <button class="gallery-mode-btn ${subMode === 'monsters' ? 'active' : ''}" data-gmode="monsters">👾 联动怪物 (${monsters.length})</button>
        </div>
      `;

      if (subMode === 'monsters') {
        body.innerHTML = `
          ${subSwitchHtml}
          <div class="gallery-summary-card gallery-monster-summary">
            <div class="gallery-sum-row">
              <span>👾 B站 Toy 联动怪物档案</span>
              <b>${monsters.length} / ${monsters.length} (100%)</b>
            </div>
            <div class="gallery-progress-track">
              <div class="gallery-progress-fill" style="width:100%"></div>
            </div>
            <div class="gallery-sum-tip">点击任意联动怪物立绘可放大赏析、查看主将克制彩蛋并一键直达专属主题关！</div>
          </div>
          <div class="monster-gallery-list" id="monster-gallery-list"></div>
        `;

        body.querySelectorAll('[data-gmode]').forEach(btn => {
          btn.addEventListener('click', () => {
            G.Audio.click();
            this.gallerySubMode = btn.dataset.gmode;
            this._renderHeroGallery(body);
          });
        });

        const listEl = body.querySelector('#monster-gallery-list');
        monsters.forEach(m => {
          const def = (G.ENEMY_TYPES && G.ENEMY_TYPES[m.id]) || {};
          const card = document.createElement('button');
          card.className = 'monster-gallery-card';
          card.style.setProperty('--mg-accent', m.accent || '#38BDF8');
          card.innerHTML = `
            <div class="monster-gal-stage">
              <img src="${m.src}" alt="${m.name}">
            </div>
            <div class="monster-gal-info">
              <div class="monster-gal-top">
                <span class="gallery-rarity-pill rarity-${(m.rarity || 'SR').toLowerCase()}">${m.rarity} · ${m.tag}</span>
                <span class="monster-gal-debut">第${m.debutStage}关起</span>
              </div>
              <div class="monster-gal-name">${m.name} <small>${m.roleLabel}</small></div>
              <div class="monster-gal-quote">“${m.quote}”</div>
              <div class="monster-gal-mech">${m.synergyTip}</div>
              <div class="monster-gal-stats">
                <span>❤️${def.hp || 200}</span>
                <span>⚡速${def.speed || 40}</span>
                <span class="monster-gal-cta">🔍 放大/主题关</span>
              </div>
            </div>
          `;
          card.addEventListener('click', () => {
            G.Audio.click();
            this._openMonsterLightbox(m);
          });
          listEl.appendChild(card);
        });
        return;
      }

      body.innerHTML = `
        ${subSwitchHtml}
        <div class="gallery-summary-card">
          <div class="gallery-sum-row">
            <span>🖼️ 角色形象收藏总进度</span>
            <b>${ownedArt} / ${totalArt} (${pct}%)</b>
          </div>
          <div class="gallery-progress-track">
            <div class="gallery-progress-fill" style="width:${pct}%"></div>
          </div>
          <div class="gallery-sum-tip">通关解锁主将即可收藏TA的全套典藏立绘与萌梗造型，点击任意已藏形象可放大赏析！</div>
        </div>
        <div class="gallery-filter-bar" id="gallery-filter-bar">
          <button class="gallery-filter-pill ${filterHero === 'all' ? 'active' : ''}" data-gfilter="all">全部</button>
          ${G.HEROES.map(h => `
            <button class="gallery-filter-pill ${filterHero === h.id ? 'active' : ''}" data-gfilter="${h.id}">${h.shortName || h.name}</button>
          `).join('')}
        </div>
        <div id="gallery-sections"></div>
      `;

      body.querySelectorAll('[data-gmode]').forEach(btn => {
        btn.addEventListener('click', () => {
          G.Audio.click();
          this.gallerySubMode = btn.dataset.gmode;
          this._renderHeroGallery(body);
        });
      });

      body.querySelectorAll('[data-gfilter]').forEach(btn => {
        btn.addEventListener('click', () => {
          G.Audio.click();
          this.galleryFilter = btn.dataset.gfilter;
          this._renderHeroGallery(body);
        });
      });

      const secRoot = body.querySelector('#gallery-sections');
      const heroesToShow = filterHero === 'all' ? G.HEROES : G.HEROES.filter(h => h.id === filterHero);

      heroesToShow.forEach(hero => {
        const items = gallery[hero.id] || [];
        if (!items.length) return;
        const unlocked = save.unlockedHeroes.includes(hero.id);
        const tachieItem = items.find(it => it.kind === 'tachie') || items[0];
        const spriteItems = items.filter(it => it !== tachieItem);
        const ownedCnt = unlocked ? items.length : 0;

        const sec = document.createElement('div');
        sec.className = `gallery-hero-section ${unlocked ? '' : 'is-locked'}`;
        sec.style.setProperty('--gh-accent', hero.apexColor || hero.color || '#38BDF8');

        sec.innerHTML = `
          <div class="gallery-hero-head">
            <span class="gallery-hero-badge">${hero.index + 1}. ${hero.name}</span>
            <span class="gallery-hero-count ${unlocked ? 'is-full' : ''}">
              ${unlocked ? `✨ 已收藏 ${ownedCnt}/${items.length}` : `🔒 第${hero.unlockStage}关解锁`}
            </span>
          </div>
          <button class="gallery-tachie-card ${unlocked ? '' : 'locked'}" data-art-hero="${hero.id}" data-art-id="${tachieItem.id}">
            <div class="gallery-tachie-stage">
              <img src="${tachieItem.src}" alt="${tachieItem.name}">
            </div>
            <div class="gallery-tachie-info">
              <div class="gallery-tachie-top">
                <span class="gallery-rarity-pill rarity-ssr">${tachieItem.tag || 'SSR 立绘'}</span>
              </div>
              <div class="gallery-tachie-name">${unlocked ? tachieItem.name : '???（待解锁典藏立绘）'}</div>
              <div class="gallery-tachie-quote">${unlocked ? `“${tachieItem.quote}”` : `通关第 ${hero.unlockStage} 关击败守关 Boss 即可收入图鉴！`}</div>
              <div class="gallery-tachie-cta">${unlocked ? '🔍 放大赏析 · 🔊 听原声' : '🔒 未收藏'}</div>
            </div>
          </button>
          <div class="gallery-sprite-grid">
            ${spriteItems.map(it => `
              <button class="gallery-sprite-card ${unlocked ? '' : 'locked'}" data-art-hero="${hero.id}" data-art-id="${it.id}">
                <span class="gallery-rarity-dot rarity-${(it.rarity || 'R').toLowerCase()}">${it.rarity || 'R'}</span>
                <div class="gallery-sprite-imgbox">
                  <img src="${it.src}" alt="${it.name}">
                </div>
                <div class="gallery-sprite-name">${unlocked ? it.name : '???'}</div>
              </button>
            `).join('')}
          </div>
        `;
        secRoot.appendChild(sec);
      });

      body.querySelectorAll('[data-art-id]').forEach(btn => {
        btn.addEventListener('click', () => {
          const hid = btn.dataset.artHero;
          const aid = btn.dataset.artId;
          const hero = G.HEROES.find(h => h.id === hid);
          if (!hero) return;
          if (!save.unlockedHeroes.includes(hid)) {
            G.Audio.invalid();
            this.showToast(`🔒 通关第 ${hero.unlockStage} 关击败 Boss 即可解锁【${hero.name}】全套形象收藏！`);
            return;
          }
          const item = (gallery[hid] || []).find(x => x.id === aid);
          if (!item) return;
          G.Audio.click();
          this._openGalleryLightbox(hero, item);
        });
      });
    },

    _openGalleryLightbox(hero, item) {
      const existing = $('gallery-lightbox');
      if (existing) existing.remove();
      const save = G.Storage.data;
      const isSelected = save.selectedHero === hero.id;
      const lb = document.createElement('div');
      lb.id = 'gallery-lightbox';
      lb.className = 'gallery-lightbox';
      lb.style.setProperty('--gh-accent', hero.apexColor || hero.color || '#38BDF8');
      lb.innerHTML = `
        <div class="gallery-lb-card">
          <button class="modal-close gallery-lb-close" id="gallery-lb-close">✕</button>
          <div class="gallery-lb-badges">
            <span class="gallery-rarity-badge rarity-${(item.rarity || 'SSR').toLowerCase()}">${item.rarity || 'SSR'} 典藏</span>
            <span class="mini-chip">${hero.index + 1}. ${hero.name}</span>
          </div>
          <div class="gallery-lb-stage ${item.kind === 'tachie' ? 'is-tachie' : ''}">
            <img src="${item.src}" alt="${item.name}">
          </div>
          <div class="gallery-lb-name">${item.name}</div>
          <div class="gallery-lb-quote">“${item.quote || hero.ultQuote || ''}”</div>
          <div class="gallery-lb-actions">
            <button id="gallery-lb-voice" class="btn-cartoon btn-gold btn-sm flex-1">🔊 播放原声</button>
            <button id="gallery-lb-use" class="btn-cartoon ${isSelected ? 'btn-purple' : 'btn-emerald'} btn-sm flex-1">${isSelected ? '✓ 当前出战' : '⚔️ 设为出战'}</button>
          </div>
        </div>
      `;
      $('game-viewport').appendChild(lb);
      const close = () => { G.Audio.click(); lb.remove(); };
      lb.addEventListener('click', e => { if (e.target === lb) close(); });
      lb.querySelector('#gallery-lb-close').addEventListener('click', close);
      lb.querySelector('#gallery-lb-voice').addEventListener('click', () => {
        if (!G.Audio.enabled) {
          this.showToast('当前音效已静音，请先打开 🔊 音效开关！');
          return;
        }
        G.Audio.playHeroUltVoice && G.Audio.playHeroUltVoice(hero.id);
      });
      lb.querySelector('#gallery-lb-use').addEventListener('click', () => {
        save.selectedHero = hero.id;
        G.Storage.save();
        G.Net && G.Net.syncProfile && G.Net.syncProfile();
        G.Sprites.preloadHeroSprites && G.Sprites.preloadHeroSprites(hero.id);
        G.Audio.preloadHeroAnnouncer && G.Audio.preloadHeroAnnouncer(hero.id);
        G.Audio.match(4, 2);
        this.refreshHomeUI();
        this.showToast(`✨ 已切换【${hero.name}】出战！`);
        lb.remove();
      });
    },

    _openMonsterLightbox(m) {
      const existing = $('gallery-lightbox');
      if (existing) existing.remove();
      const save = G.Storage.data;
      const themeStageId = m.themeStageId || m.debutStage || 4;
      const canPlayTheme = themeStageId <= (save.maxClearedStage || 0) + 1;

      const lb = document.createElement('div');
      lb.id = 'gallery-lightbox';
      lb.className = 'gallery-lightbox';
      lb.style.setProperty('--gh-accent', m.accent || '#38BDF8');
      lb.innerHTML = `
        <div class="gallery-lb-card">
          <button class="modal-close gallery-lb-close" id="gallery-lb-close">✕</button>
          <div class="gallery-lb-badges">
            <span class="gallery-rarity-badge rarity-${(m.rarity || 'SR').toLowerCase()}">${m.rarity} · ${m.tag}</span>
            <span class="mini-chip">${m.roleLabel}</span>
          </div>
          <div class="gallery-lb-stage is-tachie">
            <img src="${m.src}" alt="${m.name}">
          </div>
          <div class="gallery-lb-name">${m.name}</div>
          <div class="gallery-lb-quote">“${m.quote}”</div>
          <div class="monster-lb-box">
            <div><b>⚙️ 战场机制：</b>${m.mechanic}</div>
            <div style="margin-top:4px;color:#14783D;"><b>${m.synergyTip}</b></div>
          </div>
          <div class="gallery-lb-actions">
            <button id="monster-lb-go" class="btn-cartoon ${canPlayTheme ? 'btn-coral' : 'btn-gold'} btn-sm flex-1">
              ${canPlayTheme ? `🚩 挑战 ${m.themeLabel}` : `🔒 通关第${themeStageId - 1}关解锁主题关`}
            </button>
          </div>
        </div>
      `;
      $('game-viewport').appendChild(lb);
      const close = () => { G.Audio.click(); lb.remove(); };
      lb.addEventListener('click', e => { if (e.target === lb) close(); });
      lb.querySelector('#gallery-lb-close').addEventListener('click', close);
      lb.querySelector('#monster-lb-go').addEventListener('click', () => {
        if (!canPlayTheme) {
          G.Audio.invalid();
          this.showToast(`通关第 ${themeStageId - 1} 关即可解锁【${m.themeLabel}】！`);
          return;
        }
        G.Audio.click();
        lb.remove();
        $('modal-armory').classList.add('hidden');
        this.startPveStage(themeStageId);
      });
    },

    // ============== 永久强化弹窗 ==============
    openUpgrades() {
      const save = G.Storage.data;
      $('upgrade-coins').textContent = `💰 ${save.coins}`;
      const list = $('upgrade-list');
      list.innerHTML = '';

      G.PERM_UPGRADES.forEach(up => {
        const lv = save.permUpgrades[up.id] || 0;
        const isMax = lv >= up.maxLv;
        const cost = up.baseCost + lv * up.stepCost;
        const row = document.createElement('div');
        row.className = 'skill-card-item';
        row.innerHTML = `
          <div class="skill-card-icon">${up.icon}</div>
          <div class="hero-info">
            <div class="hero-name-row">
              <span>${up.name}</span>
              <span class="mini-chip">Lv.${lv}/${up.maxLv}</span>
            </div>
            <div class="hero-desc">${up.desc(lv)}</div>
          </div>
          <button class="btn-cartoon ${isMax ? 'btn-gold' : 'btn-emerald'} btn-xs" data-buy-up="${up.id}" ${isMax ? 'disabled' : ''}>
            ${isMax ? '已满级' : '💰 ' + cost}
          </button>
        `;
        list.appendChild(row);
      });

      list.querySelectorAll('[data-buy-up]').forEach(btn => {
        btn.addEventListener('click', () => {
          const up = G.PERM_UPGRADES.find(x => x.id === btn.dataset.buyUp);
          const lv = save.permUpgrades[up.id] || 0;
          const cost = up.baseCost + lv * up.stepCost;
          if (lv >= up.maxLv) return;
          if (save.coins < cost) {
            G.Audio.invalid();
            this.showToast('金币不够啦，去闯关或联机赚金币吧！');
            return;
          }
          save.coins -= cost;
          save.permUpgrades[up.id] = lv + 1;
          G.Storage.save();
          G.Audio.match(4, 2);
          this.openUpgrades();
          this.refreshHomeUI();
        });
      });

      $('modal-upgrade').classList.remove('hidden');
    },

    // ============== 100关分页闯关地图（顶部带快捷5角色切换条 + 4段章节分页） ==============
    openStageMap(pageIdx) {
      const save = G.Storage.data;
      this.refreshDifficultyUI();
      this.renderHeroQuickBar('stage-hero-switcher');

      const curStageId = Math.min(G.STAGES.length, (save.maxClearedStage || 0) + 1);
      if (pageIdx === 'themes') {
        this.stageMapPage = 'themes';
      } else if (typeof pageIdx === 'number' && !isNaN(pageIdx)) {
        this.stageMapPage = Math.max(0, Math.min(3, pageIdx));
      } else {
        this.stageMapPage = Math.min(3, Math.floor((curStageId - 1) / 25));
      }

      document.querySelectorAll('#stage-range-tabs [data-range]').forEach(btn => {
        const isMatch = this.stageMapPage === 'themes'
          ? btn.dataset.range === 'themes'
          : (btn.dataset.range !== 'themes' && Number(btn.dataset.range) === this.stageMapPage);
        btn.classList.toggle('active', isMatch);
      });

      const totalClears = G.Storage.getTotalClears ? G.Storage.getTotalClears() : (save.maxClearedStage || 0);
      const masteredCount = G.Storage.getMasteredCount ? G.Storage.getMasteredCount() : 0;
      const sumEl = $('stage-clear-summary');
      if (sumEl) {
        sumEl.textContent = this.stageMapPage === 'themes'
          ? '🌟 精选 30 座 Toy 联动＆特效狂欢主题关（专属新怪 + 高额金币加成 + 趣味规则）'
          : `🏆 累计通关 ${totalClears} 次 · 👑 满通 ${masteredCount}/${G.STAGES.length} 关 · 含 30 座特殊主题关`;
      }

      const grid = $('stage-grid');
      grid.innerHTML = '';
      const sliceStages = this.stageMapPage === 'themes'
        ? G.STAGES.filter(st => Boolean(st.theme))
        : G.STAGES.slice(this.stageMapPage * 25, this.stageMapPage * 25 + 25);

      sliceStages.forEach(st => {
        const clears = G.Storage.getStageClears ? G.Storage.getStageClears(st.id) : (st.id <= save.maxClearedStage ? 1 : 0);
        const targetClears = st.targetClears || (st.isBoss ? 5 : 3);
        const cleared = clears > 0 || st.id <= save.maxClearedStage;
        const mastered = clears >= targetClears;
        const unlocked = st.id <= save.maxClearedStage + 1;
        const isCur = st.id === curStageId;
        const pct = Math.min(100, Math.round((clears / targetClears) * 100));

        const btn = document.createElement('button');
        btn.className = `stage-node ${mastered ? 'mastered' : (cleared ? 'cleared' : '')} ${isCur ? 'current' : ''} ${st.isBoss ? 'boss' : ''} ${st.theme ? 'is-themed' : ''} ${unlocked ? '' : 'locked'}`;
        if (st.theme) {
          btn.style.setProperty('--st-theme-c', st.theme.color || '#20C997');
          btn.title = `${st.name} · ${st.theme.ruleShort}`;
        }
        const badge = st.id === 25
          ? '💞合体主将'
          : (st.unlockReward
            ? (st.unlockReward.type === 'hero' ? '🎁角色' : '🃏梗卡')
            : (st.theme ? st.theme.badge : st.shortName));

        const clearPillHtml = unlocked
          ? `
            <span class="stage-clear-pill ${mastered ? 'is-mastered' : (clears > 0 ? 'has-clear' : '')}">
              ${mastered ? `👑 ${clears}次·满通` : (clears > 0 ? `🏅 通 ${clears}/${targetClears}` : `0/${targetClears}次`)}
            </span>
            <span class="stage-clear-bar"><span class="stage-clear-fill ${mastered ? 'is-mastered' : ''}" style="width:${pct}%"></span></span>
          `
          : `<span class="stage-clear-pill is-locked">🔒 0/${targetClears}</span>`;

        btn.innerHTML = `
          ${st.theme ? `<span class="stage-theme-ribbon">${st.theme.icon} 主题</span>` : ''}
          <span class="stage-num">第 ${st.id} 关</span>
          <span class="stage-sub">${unlocked ? badge : (st.id === 25 ? '🔒💞合体' : (st.theme ? `🔒${st.theme.icon}主题` : '🔒未解锁'))}</span>
          ${clearPillHtml}
        `;
        btn.addEventListener('click', () => {
          if (!unlocked) {
            G.Audio.invalid();
            this.showToast(`通关第 ${st.id - 1} 关后即可解锁！`);
            return;
          }
          G.Audio.click();
          $('modal-stages').classList.add('hidden');
          this.startPveStage(st.id);
        });
        grid.appendChild(btn);
      });

      $('modal-stages').classList.remove('hidden');
    },

    // ============== 联机对战大厅（实时在线匹配 + 好友私人房 + 镜像切磋） ==============
    _updateNetStatusUI(st) {
      const status = st || (G.Net && G.Net.getStatus && G.Net.getStatus()) || { connected: false, connecting: false, onlineCount: 0 };
      const pvpEl = $('pvp-net-status');
      if (pvpEl) {
        pvpEl.classList.remove('is-online', 'is-connecting', 'is-offline');
        if (status.connected) {
          pvpEl.classList.add('is-online');
          pvpEl.textContent = `🟢 联机服务器在线 · ${Math.max(1, status.onlineCount)}人在线`;
        } else if (status.connecting) {
          pvpEl.classList.add('is-connecting');
          pvpEl.textContent = '🟡 正在连接联机服务器...';
        } else {
          pvpEl.classList.add('is-offline');
          pvpEl.textContent = '🔴 离线模式（自动重连中）';
        }
      }
      const rankBadge = $('rank-live-pill');
      if (rankBadge) {
        rankBadge.textContent = status.connected
          ? `🟢 全服实时榜 · ${Math.max(1, status.onlineCount)}人在线`
          : '🟡 离线缓存榜（重连中）';
      }
    },

    _refreshPvpProfileCard() {
      const save = G.Storage.data;
      const rank = G.getRankInfo(save.pvp.elo);
      const total = save.pvp.wins + save.pvp.losses;
      const wr = total > 0 ? Math.round((save.pvp.wins / total) * 100) : 0;
      const hero = G.HEROES.find(h => h.id === save.selectedHero) || G.HEROES[0];
      if ($('pvp-rank-title')) $('pvp-rank-title').textContent = `${rank.icon} ${rank.name}`;
      if ($('pvp-rank-score')) $('pvp-rank-score').textContent = `积分：${save.pvp.elo} · ${save.pvp.wins}胜${save.pvp.losses}负 (胜率 ${wr}%)`;
      if ($('pvp-my-hero')) $('pvp-my-hero').textContent = `主将：${hero.name}`;
      if ($('input-player-name') && G.Net) {
        $('input-player-name').value = G.Net.getPlayerName();
      }
    },

    async _saveNicknameFromInput(inputEl) {
      if (!inputEl) return;
      const raw = String(inputEl.value || '').trim().slice(0, 14);
      if (!raw) {
        this.showToast('请输入 1~14 字的昵称！');
        return;
      }
      // 接入 B站 Toy SDK checkInputSafety：仅提交时检测一次，unavailable / rejected / 307044 绝不放行
      if (G.ToySDK && G.ToySDK.checkNicknameSafety) {
        const chk = await G.ToySDK.checkNicknameSafety(raw);
        if (!chk.ok) {
          this.showToast(`⚠️ ${chk.reason || '昵称未通过合规校验，请换一个试试'}`);
          return;
        }
      }
      if (G.Net && G.Net.syncProfile) {
        await G.Net.syncProfile(raw);
      } else {
        G.Storage.data.pvp.playerName = raw;
        G.Storage.save(true);
      }
      this.showToast(`✅ 昵称已更新为【${raw}】并同步至全服排名！`);
      if ($('modal-ranking') && !$('modal-ranking').classList.contains('hidden')) {
        this.openRanking(this.activeRankTab);
      }
    },

    async triggerToyShare(path = 'index.html') {
      if (G.ToySDK && G.ToySDK.shareGame) {
        const res = await G.ToySDK.shareGame(path);
        if (res.ok && res.mode === 'native_share') {
          this.showToast('📤 已拉起 B站分享面板！');
          return;
        }
        if (res.ok && res.mode === 'qr' && res.qr && res.qr.base64) {
          if ($('toy-qr-title')) $('toy-qr-title').textContent = '📱 扫码在 B站 一起玩';
          if ($('toy-qr-img')) $('toy-qr-img').src = res.qr.base64;
          if ($('toy-qr-tip')) $('toy-qr-tip').textContent = '用 B站 App 扫码即可直达《萌梗消消大作战》，支持手机/PC跨设备接力！';
          $('modal-toy-qr') && $('modal-toy-qr').classList.remove('hidden');
          return;
        }
      }
      await this.triggerToyPoster({ previewOnly: true });
    },

    async triggerToyPoster(opts) {
      if (!G.ToySDK || !G.ToySDK.saveOrSharePoster) return;
      const save = G.Storage.data;
      const hero = G.HEROES.find(h => h.id === save.selectedHero) || G.HEROES[0];
      const rank = G.getRankInfo(save.pvp.elo);
      const totalClears = G.Storage.getTotalClears ? G.Storage.getTotalClears() : 0;
      const info = {
        hero,
        playerName: (G.Net && G.Net.getPlayerName()) || save.pvp.playerName || '萌梗玩家',
        maxStage: Math.max(1, save.maxClearedStage || 0),
        totalClears,
        rankText: `${rank.name} (${save.pvp.elo}分)`,
        headline: (opts && opts.headline) || '🏆 我的萌梗防线战绩卡'
      };
      if (opts && opts.previewOnly) {
        const dataUrl = await G.ToySDK.generatePosterDataUrl(info);
        if ($('toy-qr-title')) $('toy-qr-title').textContent = '🖼️ 我的战绩分享海报';
        if ($('toy-qr-img')) $('toy-qr-img').src = dataUrl;
        if ($('toy-qr-tip')) $('toy-qr-tip').textContent = '在 B站 App 内将直接拉起原生分享/相册保存；Web 端可点击下方保存图片！';
        $('modal-toy-qr') && $('modal-toy-qr').classList.remove('hidden');
        return;
      }
      const res = await G.ToySDK.saveOrSharePoster(info, false);
      if (res.ok) {
        if (res.mode === 'saveImageToAlbum') this.showToast('📸 战绩海报已保存到系统相册！');
        else if (res.mode === 'sharePicture') this.showToast('📤 已拉起原生图片分享！');
        else this.showToast('💾 战绩海报已下载到本地！');
      } else {
        this.showToast('⚠️ 保存海报未完成，请在弹窗内长按保存');
        if (res.base64Data && $('toy-qr-img')) {
          $('toy-qr-img').src = res.base64Data;
          $('modal-toy-qr') && $('modal-toy-qr').classList.remove('hidden');
        }
      }
    },

    openPvpLobby() {
      this._refreshPvpProfileCard();
      this._clearPvpWaitUI();
      this._updateNetStatusUI();
      if (this.lastFriendRoomCode && $('input-room-code')) {
        $('input-room-code').value = this.lastFriendRoomCode;
      }
      if (G.Net && !G.Net.connected && !G.Net.connecting) G.Net.connect();
      if (G.Net && G.Net.syncProfile) G.Net.syncProfile();

      const oppBox = $('pvp-opponent-preview');
      oppBox.innerHTML = '<div class="section-label"><span>练手镜像对手（点名切磋也计入全服积分）</span></div>';
      G.PVP_BOTS.slice(0, 3).forEach(bot => {
        const h = G.HEROES.find(x => x.id === bot.heroId) || G.HEROES[0];
        const row = document.createElement('div');
        row.className = 'pvp-opp-card';
        row.innerHTML = `
          <div>
            <b>${bot.name}</b> <span class="mini-chip">${bot.title}</span><br>
            <small style="color:#486992">主将：${h.name} · 积分 ${bot.elo}</small>
          </div>
          <button class="btn-cartoon btn-coral btn-xs">挑TA!</button>
        `;
        row.querySelector('button').addEventListener('click', () => {
          G.Audio.click();
          this._cancelPvpWaiting();
          $('modal-pvp').classList.add('hidden');
          this.startPvpBattle(bot, 'DIRECT', null);
        });
        oppBox.appendChild(row);
      });

      $('modal-pvp').classList.remove('hidden');
    },

    _clearPvpWaitUI() {
      clearInterval(this._pvpQueueTimer);
      this._pvpQueueTimer = null;
      $('pvp-match-status') && $('pvp-match-status').classList.add('hidden');
      $('pvp-room-wait-box') && $('pvp-room-wait-box').classList.add('hidden');
      if ($('btn-pvp-quick-match')) {
        $('btn-pvp-quick-match').disabled = false;
        $('btn-pvp-quick-match').textContent = '⚡ 开始实时联机匹配';
      }
    },

    _cancelPvpWaiting() {
      this._clearPvpWaitUI();
      if (G.Net) {
        if (G.Net.state === 'queueing') G.Net.cancelQueue();
        else if (G.Net.state === 'room_waiting') G.Net.leaveRoom();
      }
    },

    _onQueueWaiting(msg) {
      const box = $('pvp-match-status');
      const txt = $('pvp-match-text');
      if (!box || !txt) return;
      box.classList.remove('hidden');
      // 防止 runPvpQuickMatch 立即启动倒计时后，服务端晚 50ms 回包重复清零倒计时
      if (this._pvpQueueTimer) return;

      const AUTO_BOT_SEC = 5;
      let sec = 0;
      const updateText = () => {
        const left = Math.max(0, AUTO_BOT_SEC - sec);
        const oc = Math.max(1, (G.Net && G.Net.onlineCount) || 1);
        if ($('btn-pvp-quick-match')) {
          $('btn-pvp-quick-match').disabled = true;
          $('btn-pvp-quick-match').textContent = left > 0
            ? `🔍 匹配在线真人 (${left}s 后自动补人机)`
            : '🤖 正在分配段位人机对手...';
        }
        txt.textContent = left > 0
          ? `正在匹配全服在线真人... ${left}s 后若无真人将自动匹配人机（当前在线 ${oc} 人）`
          : '5秒未匹配到在线真人，正在为你自动匹配段位相近的 AI 对手...';
      };
      updateText();
      clearInterval(this._pvpQueueTimer);
      this._pvpQueueTimer = setInterval(() => {
        sec++;
        if (sec >= AUTO_BOT_SEC) {
          this._launchMirrorFallbackMatch(true);
          return;
        }
        if (G.Net && G.Net.connected && G.Net.state !== 'queueing' && G.Net.state !== 'in_battle') {
          G.Net.joinQueue();
        }
        updateText();
      }, 1000);
    },

    _cancelFriendRematchWait() {
      const wasWaiting = this.rematchState === 'waiting' || this.rematchState === 'connecting';
      this.rematchState = 'idle';
      this.rematchRoomCode = null;
      if (wasWaiting && G.Net && G.Net.state === 'room_waiting') {
        G.Net.leaveRoom();
      }
    },

    _renderResultRematchUI() {
      const box = $('result-rematch-box');
      const btn = $('res-pvp-again');
      const code = this.rematchRoomCode;
      if (!box || !btn || !code) return;

      box.classList.remove('is-waiting', 'is-invited');
      btn.classList.remove('btn-coral', 'btn-gold', 'btn-emerald', 'btn-rematch-invited');

      if (this.rematchState === 'waiting') {
        box.classList.add('is-waiting');
        box.innerHTML = `<span class="rematch-badge">房号 ${code}</span> ⏳ 已在原房就绪！<br>等好友点「再来一局」立刻秒开`;
        btn.classList.add('btn-gold');
        btn.textContent = '⏳ 取消等待';
      } else if (this.rematchState === 'connecting') {
        box.classList.add('is-waiting');
        box.innerHTML = `<span class="rematch-badge">房号 ${code}</span> 🟡 正在重连服务器<br>连上后自动回到原房间...`;
        btn.classList.add('btn-gold');
        btn.textContent = '⏳ 取消等待';
      } else if (this.rematchState === 'invited') {
        const who = (this.rematchInvite && this.rematchInvite.fromName) || '好友';
        const safeWho = String(who).replace(/</g, '&lt;');
        box.classList.add('is-invited');
        box.innerHTML = `<span class="rematch-badge">房号 ${code}</span> 🔥 <b>${safeWho}</b> 邀请再战！<br>点下方「立刻再战」免输码秒开`;
        btn.classList.add('btn-emerald', 'btn-rematch-invited');
        btn.textContent = '🔥 立刻再战!';
      } else {
        box.innerHTML = `<span class="rematch-badge">房号 ${code}</span> 🏠 原好友房已保留<br>点下方「再来一局」免重输房间码`;
        btn.classList.add('btn-coral');
        btn.textContent = '🔄 再来一局';
      }
    },

    _handleFriendRematchClick(code) {
      if (!code) return;
      if (this.rematchState === 'waiting' || this.rematchState === 'connecting') {
        this.rematchState = 'idle';
        if (G.Net && G.Net.state === 'room_waiting') {
          G.Net.leaveRoom();
        }
        this._renderResultRematchUI();
        this.showToast('已取消等待好友再来一局');
        return;
      }

      // 离线镜像好友房：直接用原房号 + 新轮次种子立刻开下一局
      const isOfflineFallback = this.currentPvpContext && !this.currentPvpContext.isLiveOnline && !(G.Net && G.Net.connected);
      if (isOfflineFallback) {
        const nextRound = (this.currentPvpContext.roundNo || 1) + 1;
        const rng = G.Storage.createSeededRng(`${code}_R${nextRound}`);
        const opp = {
          name: `房间 [${code}] 镜像对手`,
          heroId: G.HEROES[Math.floor(rng() * 4)].id,
          elo: G.Storage.data.pvp.elo,
          pace: 1.85,
          garbageRate: 0.4
        };
        $('modal-result') && $('modal-result').classList.add('hidden');
        this.startPvpBattle(opp, code, rng);
        return;
      }

      this.rematchRoomCode = code;
      if (G.Net && G.Net.connected) {
        this.rematchState = 'waiting';
        this._renderResultRematchUI();
        G.Net.joinPrivateRoom(code, { isRematch: true });
      } else {
        this.rematchState = 'connecting';
        this._renderResultRematchUI();
        if (G.Net && G.Net.connect) G.Net.connect();
        this.showToast(`🟡 正在重连服务器并自动加入房间 [${code}]...`);
      }
    },

    _onRematchInvite(msg) {
      if (!msg || !msg.code) return;
      const code = String(msg.code).trim().toUpperCase();
      const fromName = msg.fromName || '好友';
      this.rematchInvite = {
        code,
        fromName,
        fromHeroId: msg.fromHeroId || 'naiwa',
        ts: Date.now()
      };
      this.lastFriendRoomCode = code;
      if ($('input-room-code')) $('input-room-code').value = code;

      const resultOpen = Boolean($('modal-result') && !$('modal-result').classList.contains('hidden'));
      if (resultOpen && this.rematchRoomCode === code && this.rematchState !== 'waiting') {
        this.rematchState = 'invited';
        this._renderResultRematchUI();
        G.Audio && G.Audio.match && G.Audio.match(4, 2);
      } else if (!resultOpen) {
        G.Audio && G.Audio.click && G.Audio.click();
        this.showToast(`🔥 好友【${fromName}】在房间 [${code}] 邀请再来一局！`);
      }
    },

    _onRematchCancelled(msg) {
      if (!msg || !msg.code) return;
      const code = String(msg.code).trim().toUpperCase();
      if (this.rematchInvite && this.rematchInvite.code === code) {
        this.rematchInvite = null;
      }
      const resultOpen = Boolean($('modal-result') && !$('modal-result').classList.contains('hidden'));
      if (resultOpen && this.rematchRoomCode === code && this.rematchState === 'invited') {
        this.rematchState = 'idle';
        this._renderResultRematchUI();
      }
    },

    _onRoomWaiting(msg) {
      const resultOpen = Boolean($('modal-result') && !$('modal-result').classList.contains('hidden'));
      if (resultOpen && this.rematchRoomCode && msg.code === this.rematchRoomCode) {
        this.rematchState = 'waiting';
        this._renderResultRematchUI();
        this.showToast(
          msg.peerNotified
            ? `📨 已向好友发送再来一局邀请，对方一点即开！`
            : `🏠 已在原房间 [${msg.code}] 等候，好友点「再来一局」立刻开战！`
        );
        return;
      }
      const box = $('pvp-room-wait-box');
      const txt = $('pvp-room-wait-text');
      if (!box || !txt) return;
      box.classList.remove('hidden');
      txt.textContent = `房间 [${msg.code}] 已就绪！等待好友输入相同房间码加入开战...`;
      this.showToast(`🏠 实时房间 [${msg.code}] 已创建，快把房间码发给好友！`);
    },

    _onLiveMatchFound(msg) {
      this._clearPvpWaitUI();
      this.rematchState = 'idle';
      this.rematchRoomCode = null;
      this.rematchInvite = null;
      G.Audio.match(5, 3);
      $('modal-pvp') && $('modal-pvp').classList.add('hidden');
      $('modal-ranking') && $('modal-ranking').classList.add('hidden');
      $('modal-result') && $('modal-result').classList.add('hidden');
      $('modal-pause') && $('modal-pause').classList.add('hidden');
      $('modal-roguelike') && $('modal-roguelike').classList.add('hidden');
      const opp = msg.opponent || { name: '在线玩家', heroId: 'doro', elo: 1000 };
      opp.isLiveOnline = true;
      const rng = msg.seed ? G.Storage.createSeededRng(msg.seed) : null;
      this.startPvpBattle(opp, msg.code || 'ONLINE', rng);
    },

    _launchMirrorFallbackMatch(fromAutoTimeout = false) {
      this._cancelPvpWaiting();
      const myElo = G.Storage.data.pvp.elo || 1000;
      const pool = [...(G.PVP_BOTS || []), ...(G.PVP_LEADERBOARD || [])];
      const sorted = pool.sort((a, b) => Math.abs((a.elo || 1000) - myElo) - Math.abs((b.elo || 1000) - myElo));
      const pick = sorted[Math.floor(Math.random() * Math.min(4, sorted.length))] || G.PVP_BOTS[0];
      G.Audio.match(4, 2);
      $('modal-pvp') && $('modal-pvp').classList.add('hidden');
      $('modal-ranking') && $('modal-ranking').classList.add('hidden');
      if (fromAutoTimeout) {
        this.showToast(`🤖 5秒未排到在线真人，已自动匹配【${pick.name}】开战！`);
      }
      this.startPvpBattle(pick, 'RANKED', null);
    },

    // ============== 🏆 联机段位排名弹窗（对接全服实时排名服务器 + 冲段进度 + 段位规则） ==============
    openRanking(tabName) {
      this.activeRankTab = tabName || this.activeRankTab || 'board';
      // 1) 先用缓存/本地数据秒开渲染
      this._renderRankingView(this._lastServerLeaderboard || null);
      $('modal-ranking').classList.remove('hidden');
      // 2) 异步拉取 Docker 服务器最新全服实时排名
      if (G.Net && G.Net.fetchLeaderboard) {
        G.Net.fetchLeaderboard(50).then(data => {
          if (data && data.ok) {
            this._lastServerLeaderboard = data;
            if (!$('modal-ranking').classList.contains('hidden')) {
              this._renderRankingView(data);
            }
            this.refreshHomeUI();
          }
        });
      }
    },

    _renderRankingView(serverData) {
      const save = G.Storage.data;
      const myId = (G.Net && G.Net.getPlayerId()) || 'me';
      const myName = (G.Net && G.Net.getPlayerName()) || '我（当前主将）';
      const myElo = save.pvp.elo;
      const myRank = G.getRankInfo(myElo);
      const myHero = G.HEROES.find(h => h.id === save.selectedHero) || G.HEROES[0];
      const myTotal = save.pvp.wins + save.pvp.losses;
      const myWr = myTotal > 0 ? Math.round((save.pvp.wins / myTotal) * 100) : 0;

      let entries = [];
      let myPos = 0;
      const isLiveServer = Boolean(serverData && Array.isArray(serverData.leaderboard) && serverData.leaderboard.length > 0);
      if (isLiveServer) {
        entries = serverData.leaderboard.map(p => ({ ...p, isMe: p.id === myId }));
        if (serverData.me && serverData.me.rank) {
          myPos = serverData.me.rank;
        } else {
          const idx = entries.findIndex(e => e.isMe);
          if (idx >= 0) myPos = idx + 1;
        }
        if (!entries.some(e => e.isMe)) {
          entries.push({
            id: myId,
            name: myName,
            heroId: myHero.id,
            elo: myElo,
            wins: save.pvp.wins,
            losses: save.pvp.losses,
            isBot: false,
            isOnline: Boolean(G.Net && G.Net.connected),
            isMe: true,
            rank: myPos || (entries.length + 1)
          });
        }
      } else {
        entries = (G.PVP_LEADERBOARD || []).map(p => ({ ...p, isBot: true, isOnline: false, isMe: false }));
        entries.push({
          id: myId,
          name: myName,
          heroId: myHero.id,
          elo: myElo,
          wins: save.pvp.wins,
          losses: save.pvp.losses,
          isBot: false,
          isOnline: Boolean(G.Net && G.Net.connected),
          isMe: true
        });
        entries.sort((a, b) => (b.elo - a.elo) || (b.isMe ? 1 : 0) - (a.isMe ? 1 : 0));
        myPos = entries.findIndex(e => e.isMe) + 1;
      }

      // 计算距离下一个段位的进度
      const ranks = G.PVP_RANKS || [];
      const curIdx = Math.max(0, ranks.findIndex(r => r.name === myRank.name));
      const nextRank = ranks[curIdx + 1] || null;
      let progPct = 100;
      let progText = '👑 已登顶全服最高段位【赛博梗王】！';
      if (nextRank) {
        const span = Math.max(1, nextRank.min - myRank.min);
        progPct = Math.max(4, Math.min(100, Math.round(((myElo - myRank.min) / span) * 100)));
        const need = Math.max(0, nextRank.min - myElo);
        progText = `再赢约 ${Math.max(1, Math.ceil(need / 28))} 局（差 ${need} 分）晋升 ${nextRank.icon} ${nextRank.name}`;
      }

      const onlineCnt = Math.max(
        isLiveServer ? (serverData.onlineCount || 0) : 0,
        (G.Net && G.Net.connected) ? Math.max(1, G.Net.onlineCount || 1) : 0
      );
      const livePillText = isLiveServer
        ? `🟢 全服实时榜 · ${onlineCnt}人在线`
        : ((G.Net && G.Net.connected) ? `🟢 同步全服中 · ${onlineCnt}人在线` : '🟡 离线缓存榜');

      // 渲染顶部我的实时段位排名条（含在线状态＆快捷改名）
      const banner = $('rank-my-banner');
      if (banner) {
        banner.innerHTML = `
          <div class="rank-top-status-row">
            <span id="rank-live-pill" class="rank-live-pill">${livePillText}</span>
            <div class="rank-rename-inline">
              <input id="rank-name-input" class="net-name-input" type="text" maxlength="14" value="${myName.replace(/"/g, '&quot;')}" placeholder="你的全服昵称">
              <button id="btn-rank-save-name" class="btn-cartoon btn-gold btn-xs">改名</button>
            </div>
          </div>
          <div class="rank-me-top">
            <div class="rank-me-left">
              <div class="rank-me-avatar">
                <img src="./assets/tachie/${myHero.id}_tachie.png" alt="${myHero.name}">
              </div>
              <div class="rank-me-meta">
                <div class="rank-me-title">
                  <span class="rank-tier-chip" style="--tier-c:${myRank.color || '#228BE6'}">${myRank.icon} ${myRank.name}</span>
                  <span class="rank-pos-pill">全服第 ${myPos || '-'} 名</span>
                </div>
                <div class="rank-me-sub">积分 <b>${myElo}</b> · ${save.pvp.wins}胜${save.pvp.losses}负（胜率 ${myWr}%）</div>
              </div>
            </div>
          </div>
          <div class="rank-prog-wrap">
            <div class="rank-prog-track"><div class="rank-prog-fill" style="width:${progPct}%"></div></div>
            <div class="rank-prog-tip">${progText}</div>
          </div>
        `;
        const saveBtn = banner.querySelector('#btn-rank-save-name');
        const nameInp = banner.querySelector('#rank-name-input');
        saveBtn && saveBtn.addEventListener('click', () => {
          G.Audio.click();
          this._saveNicknameFromInput(nameInp);
        });
      }

      // 切换 Tab 激活态
      document.querySelectorAll('[data-rank-tab]').forEach(t => {
        t.classList.toggle('active', t.dataset.rankTab === this.activeRankTab);
      });

      const body = $('rank-content');
      body.innerHTML = '';

      if (this.activeRankTab === 'toy') {
        this._renderToyOfficialRankTab(body, false);
      } else if (this.activeRankTab === 'tiers') {
        const listHtml = [...ranks].reverse().map(r => {
          const isCur = r.name === myRank.name;
          const reached = myElo >= r.min;
          const status = isCur ? '✓ 当前段位' : (reached ? '已达成' : `差 ${r.min - myElo} 分`);
          return `
            <div class="rank-tier-row ${isCur ? 'is-current' : (reached ? 'is-reached' : 'is-locked')}" style="--tier-c:${r.color || '#228BE6'}">
              <div class="rank-tier-ico">${r.icon}</div>
              <div class="rank-tier-info">
                <div class="rank-tier-name">${r.name} <span class="rank-tier-min">${r.min}+ 分</span></div>
                <div class="rank-tier-desc">${r.desc || ''}</div>
              </div>
              <span class="rank-tier-status ${isCur ? 'is-cur' : ''}">${status}</span>
            </div>
          `;
        }).join('');
        body.innerHTML = `
          <div class="info-box" style="margin-bottom:10px;">
            <strong>🌐 全服联机段位上分规则</strong><br>
            • 参与 <b>真人实时联机</b>（随机匹配 / 好友实时房）或镜像切磋均由服务器实时结算段位积分并写入全服榜。<br>
            • 根据双方积分差动态结算：<b>获胜 +18~+42 分</b>，惜败 <b>-10~-26 分</b>（保底 600 分）！
          </div>
          <div class="rank-tiers-list">${listHtml}</div>
        `;
      } else {
        // 前三名领奖台（亚军左 / 冠军中 / 季军右）
        const podiumOrder = [entries[1], entries[0], entries[2]].filter(Boolean);
        const podiumPlaces = [2, 1, 3];
        const podiumMedals = { 1: '👑', 2: '🥈', 3: '🥉' };

        const podiumHtml = `
          <div class="rank-podium">
            ${podiumOrder.map((p, idx) => {
              const place = podiumPlaces[idx];
              const pr = G.getRankInfo(p.elo);
              return `
                <div class="rank-podium-card place-${place} ${p.isMe ? 'is-me' : ''}">
                  <div class="rank-podium-medal">${podiumMedals[place]} #${place}</div>
                  <div class="rank-podium-avatar">
                    <img src="./assets/tachie/${p.heroId}_tachie.png" alt="${p.name}">
                  </div>
                  <div class="rank-podium-name">${p.isMe ? myName : p.name}</div>
                  <div class="rank-podium-tier">${pr.icon} ${pr.name}</div>
                  <div class="rank-podium-elo">${p.elo} 分</div>
                </div>
              `;
            }).join('')}
          </div>
        `;

        const rowsHtml = entries.map((p, idx) => {
          const rankNo = p.rank || (idx + 1);
          const pr = G.getRankInfo(p.elo);
          const h = G.HEROES.find(x => x.id === p.heroId) || G.HEROES[0];
          const tot = (p.wins || 0) + (p.losses || 0);
          const wr = tot > 0 ? Math.round((p.wins / tot) * 100) : 0;
          const badge = rankNo === 1 ? '🥇' : (rankNo === 2 ? '🥈' : (rankNo === 3 ? '🥉' : `#${rankNo}`));
          const tagHtml = p.isMe
            ? ' <span class="rank-me-tag">你</span>'
            : (!p.isBot
              ? (p.isOnline ? ' <span class="rank-online-tag">在线</span>' : ' <span class="rank-real-tag">真人</span>')
              : '');
          return `
            <div class="rank-row ${p.isMe ? 'is-me' : ''} ${rankNo <= 3 ? 'is-top3' : ''}">
              <div class="rank-no ${rankNo <= 3 ? 'is-medal' : ''}">${badge}</div>
              <div class="rank-row-avatar">
                <img src="./assets/tachie/${p.heroId}_tachie.png" alt="${h.name}">
              </div>
              <div class="rank-row-info">
                <div class="rank-row-name">${p.name}${tagHtml}</div>
                <div class="rank-row-sub">
                  <span class="rank-mini-tier">${pr.icon} ${pr.name}</span>
                  <span>胜率 ${wr}%</span>
                </div>
              </div>
              <div class="rank-row-right">
                <div class="rank-row-elo">${p.elo}</div>
                ${p.isMe
                  ? '<span class="rank-self-badge">本尊</span>'
                  : `<button class="btn-cartoon btn-coral btn-rank-fight" data-rank-fight="${p.id}">挑TA</button>`}
              </div>
            </div>
          `;
        }).join('');

        body.innerHTML = `${podiumHtml}<div class="rank-list">${rowsHtml}</div>`;

        body.querySelectorAll('[data-rank-fight]').forEach(btn => {
          btn.addEventListener('click', () => {
            const rival = entries.find(x => x.id === btn.dataset.rankFight);
            if (!rival) return;
            const pr = G.getRankInfo(rival.elo);
            G.Audio.click();
            $('modal-ranking').classList.add('hidden');
            this.startPvpBattle({
              id: rival.id,
              name: rival.name,
              heroId: rival.heroId,
              elo: rival.elo,
              pace: rival.pace || 1.65,
              garbageRate: rival.garbageRate || 0.42,
              title: `${pr.icon} ${pr.name}`
            }, 'RANKED', null);
          });
        });
      }
    },

    runPvpQuickMatch() {
      G.Audio.click();
      if (G.Net && G.Net.connected) {
        G.Net.joinQueue();
        // 立刻启动 5 秒真人匹配倒计时，5 秒排不到真人自动补入人机开战
        this._onQueueWaiting({});
        return;
      }
      // 离线/重连态也给 5 秒连线机会（同时启动重连），若 5 秒内未连上或未排到真人则自动匹配人机！
      if (G.Net) G.Net.connect();
      this._onQueueWaiting({});
    },

    async _renderToyOfficialRankTab(container, forceRefresh) {
      if (!container) return;
      const board = this._toyRankBoard || 1;
      const period = this._toyRankPeriod || 'all';
      const boardNames = { 1: '🏆 段位分', 2: '🚩 闯关榜', 3: '💰 财富榜' };
      const periodNames = { all: '总榜', week: '周榜' };
      const formatScore = (b, s) => {
        if (b === 1) return `${s} 分`;
        if (b === 2) return `第 ${Math.floor(s / 1000)} 关 · ${s % 1000}通`;
        return `${s} 金币`;
      };

      container.innerHTML = `
        <div class="toy-rank-controls">
          ${[1, 2, 3].map(b => `<button class="toy-rank-chip ${board === b ? 'active' : ''}" data-toy-board="${b}">${boardNames[b]}</button>`).join('')}
          ${['all', 'week'].map(p => `<button class="toy-rank-chip ${period === p ? 'active' : ''}" data-toy-period="${p}">${periodNames[p]}</button>`).join('')}
          <button id="btn-toy-rank-refresh" class="toy-rank-chip" style="margin-left:auto;">🔄 刷新</button>
        </div>
        <div id="toy-rank-body"><div class="info-box" style="text-align:center;">正在读取 B站 Toy 官方排行榜...</div></div>
      `;

      container.querySelectorAll('[data-toy-board]').forEach(btn => {
        btn.addEventListener('click', () => {
          G.Audio.click();
          this._toyRankBoard = Number(btn.dataset.toyBoard) || 1;
          this._renderToyOfficialRankTab(container, false);
        });
      });
      container.querySelectorAll('[data-toy-period]').forEach(btn => {
        btn.addEventListener('click', () => {
          G.Audio.click();
          this._toyRankPeriod = btn.dataset.toyPeriod || 'all';
          this._renderToyOfficialRankTab(container, false);
        });
      });
      const refBtn = container.querySelector('#btn-toy-rank-refresh');
      refBtn && refBtn.addEventListener('click', () => {
        G.Audio.click();
        this._renderToyOfficialRankTab(container, true);
      });

      const bodyEl = container.querySelector('#toy-rank-body');
      if (!G.ToySDK || !G.ToySDK.fetchRankBoard) {
        bodyEl.innerHTML = '<div class="info-box">当前为独立浏览器预览，上传至 B站 Toy 后即可查看 B站全站官方排行榜！</div>';
        return;
      }
      const res = await G.ToySDK.fetchRankBoard(board, period, Boolean(forceRefresh));
      if (!bodyEl.isConnected) return;
      if (!res.ok) {
        const msg = res.unsupported
          ? '📺 当前为本地独立预览环境，发布到 B站 Toy 后将自动连通 <b>B站全站官方总榜 / 周榜</b>！<br>本地可先在左侧「🏆 联机排位」页签查看实时全服排位榜。'
          : `⚠️ ${res.message || '暂时无法加载 B站官方榜，请稍后点击刷新'}`;
        bodyEl.innerHTML = `<div class="info-box">${msg}</div>`;
        return;
      }

      const myText = res.mine
        ? (res.mine.ranked ? `我的排名：第 <b>${res.mine.rank}</b> 名（${formatScore(board, res.mine.score)}）` : '暂未上榜（完成一局闯关或联机即自动上榜）')
        : '游客可浏览榜单（登录 B站后记录你的名次）';

      const rows = (res.list || []).map(item => {
        const rk = Number(item.rank) || 0;
        const badge = rk === 1 ? '🥇' : (rk === 2 ? '🥈' : (rk === 3 ? '🥉' : `#${rk}`));
        const safeName = String(item.nickname || 'B站玩家').replace(/</g, '&lt;');
        const avHtml = item.avatar
          ? `<img src="${item.avatar}" alt="${safeName}" style="width:100%;height:100%;object-fit:cover;">`
          : `<img src="./assets/avatars/naiwa_av.png" alt="${safeName}">`;
        return `
          <div class="rank-row ${rk <= 3 ? 'is-top3' : ''}">
            <div class="rank-no ${rk <= 3 ? 'is-medal' : ''}">${badge}</div>
            <div class="rank-row-avatar">${avHtml}</div>
            <div class="rank-row-info">
              <div class="rank-row-name">${safeName}</div>
              <div class="rank-row-sub"><span>B站 Toy 官方${periodNames[period]}</span></div>
            </div>
            <div class="rank-row-right">
              <div class="rank-row-elo">${formatScore(board, item.score)}</div>
            </div>
          </div>
        `;
      }).join('');

      bodyEl.innerHTML = `
        <div class="toy-rank-meta">
          <span>👥 参与人数：<b>${res.total}</b></span>
          <span>${myText}</span>
        </div>
        ${rows ? `<div class="rank-list">${rows}</div>` : '<div class="info-box" style="text-align:center;">本期榜单虚位以待，快来打一局抢占榜首！</div>'}
      `;
    },

    // ============== 设置面板 ==============
    openSettings() {
      const s = G.Storage.data.settings;
      const bgmOn = s.bgm !== false;
      const bgmPct = Math.round((s.bgmVol != null ? s.bgmVol : 0.45) * 100);
      if ($('toggle-bgm')) {
        $('toggle-bgm').textContent = bgmOn ? '已开启' : '已关闭';
        $('toggle-bgm').className = `btn-cartoon ${bgmOn ? 'btn-emerald' : 'btn-coral'} btn-xs`;
      }
      if ($('slider-bgm-vol')) $('slider-bgm-vol').value = String(bgmPct);
      if ($('bgm-vol-pct')) $('bgm-vol-pct').textContent = `${bgmPct}%`;
      $('toggle-sfx').textContent = s.sfx ? '已开启' : '已静音';
      $('toggle-sfx').className = `btn-cartoon ${s.sfx ? 'btn-emerald' : 'btn-coral'} btn-xs`;
      $('toggle-danmaku').textContent = s.danmaku ? '已开启' : '已关闭';
      $('toggle-danmaku').className = `btn-cartoon ${s.danmaku ? 'btn-emerald' : 'btn-coral'} btn-xs`;
      if ($('toy-env-status')) {
        $('toy-env-status').textContent = (G.ToySDK && G.ToySDK.envLabel) || '本地预览模式';
      }
      $('toy-sdk-status').textContent = G.Storage.backendLabel;
      if ($('storage-dir-row')) {
        $('storage-dir-row').classList.toggle('hidden', !G.Storage.isLocalDev);
      }
      if ($('storage-dir-status')) {
        $('storage-dir-status').textContent = G.Storage.diskStorageDir || 'D:\\Projects\\meme-match-toy\\save_data';
      }
      $('modal-settings').classList.remove('hidden');
    },

    showToast(msg) {
      const el = $('toast');
      el.textContent = msg;
      el.classList.remove('hidden');
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => el.classList.add('hidden'), 2400);
    }
  };

  window.addEventListener('DOMContentLoaded', () => App.init());
  G.App = App;
})(window);
