// ==================== AUDIO SYSTEM ====================
// 魔魔园抽卡记 - 音频系统（使用外部音频文件）
// 功能：BGM / SFX / 音量控制
// 说明：BGM使用HTML5 Audio播放外部MP3，SFX使用Web Audio API
// =====================================================

class AudioManager {
    constructor() {
        // 状态
        this.bgmEnabled = true;
        this.sfxEnabled = true;
        this.bgmVolume = 0.5;
        this.sfxVolume = 0.5;
        
        // BGM音频对象
        this.bgmAudio = null;
        this.currentBGM = null;
        this.desiredBGM = null;   // ★ 期望播放的场景（用于解锁后自动续播，避免同曲反复从头放）
        
        // 共享AudioContext（移动端友好）
        this._audioCtx = null;
        this._audioCtxResumed = false;
    }
    
    // 获取共享AudioContext
    getAudioContext() {
        if (!this._audioCtx) {
            try {
                this._audioCtx = new (window.AudioContext || window.webkitAudioContext)();
            } catch (e) {
                console.warn('⚠️ 无法创建AudioContext:', e);
                return null;
            }
        }
        // 移动端需要resume
        if (this._audioCtx.state === 'suspended') {
            this._audioCtx.resume().catch(() => {});
        }
        return this._audioCtx;
    }
    
    // 用户首次交互时解锁音频（移动端必须）
    unlockAudio() {
        if (this._audioCtxResumed) return;
        const ctx = this.getAudioContext();
        if (ctx && ctx.state === 'suspended') {
            ctx.resume().then(() => {
                this._audioCtxResumed = true;
                console.log('✅ 音频已解锁（移动端）');
            }).catch(() => {});
        }
        this._audioCtxResumed = true;
    }
    
    // ==================== 初始化 ====================
    init() {
        this.loadSettings();
        
        // 全局点击解锁音频（移动端友好）
        const unlockHandler = () => {
            this.unlockAudio();
            // 首次交互：播放"期望场景"BGM（默认 main）。即便此前 requestBGM 已设好 desiredBGM
            // 但因无用户手势未能实际播放，这里也能续上，避免首屏/非战斗页没声音。
            if (this.bgmEnabled) {
                this.playBGM(this.desiredBGM || 'main');
            }
        };
        document.addEventListener('touchstart', unlockHandler, { once: true });
        document.addEventListener('click', unlockHandler, { once: true });
        
        console.log('✅ 音频系统初始化成功');
    }
    
    // ==================== BGM 系统（HTML5 Audio）====================
    playBGM(scene) {
        if (!this.bgmEnabled) return;
        this.stopBGM();
        
        // ★ 割草版 BGM 三区：主页/封面=main，普通战斗=battle，BOSS战=boss
        //   文件放到 audio/bgm/{main,battle,boss}.mp3 即可（支持创作者自选曲目）。
        const bgmMap = {
            'main': 'audio/bgm/main.mp3',
            'home': 'audio/bgm/main.mp3',
            'title': 'audio/bgm/main.mp3',
            'stream': 'audio/bgm/main.mp3',
            'battle': 'audio/bgm/battle.mp3',
            'judge': 'audio/bgm/battle.mp3',
            'code': 'audio/bgm/battle.mp3',
            'cards': 'audio/bgm/battle.mp3',
            'boss': 'audio/bgm/boss.mp3'
        };
        
        const audioFile = bgmMap[scene] || bgmMap['main'];
        
        try {
            this.bgmAudio = new Audio(audioFile);
            this.bgmAudio.loop = true;
            this.bgmAudio.volume = this.bgmVolume;
            this.bgmAudio.preload = 'auto';
            
            const playPromise = this.bgmAudio.play();
            if (playPromise !== undefined) {
                playPromise.then(() => {
                    console.log('🎵 BGM 播放: ' + scene);
                }).catch(e => {
                    console.warn('⚠️ BGM播放失败（等待用户交互）:', e.message);
                    // 移动端：用户交互后重试
                    const retryPlay = () => {
                        if (this.bgmAudio && this.bgmEnabled) {
                            this.bgmAudio.play().catch(() => {});
                        }
                        document.removeEventListener('click', retryPlay);
                        document.removeEventListener('touchstart', retryPlay);
                    };
                    document.addEventListener('click', retryPlay, { once: true });
                    document.addEventListener('touchstart', retryPlay, { once: true });
                });
            }
            
            this.currentBGM = scene;
            this.desiredBGM = scene;
        } catch (e) {
            console.warn('⚠️ BGM加载失败:', e);
        }
    }
    
    // ★ 请求播放某场景BGM：已播同曲则不重启（避免切 tab 反复从头放）；
    //   若音频尚未解锁（无用户手势），仅记住期望场景，待 unlockHandler 自动播放。
    requestBGM(scene) {
        this.desiredBGM = scene;
        if (!this.bgmEnabled) return;
        if (!this._audioCtxResumed) return;
        if (this.currentBGM === scene) return;
        this.playBGM(scene);
    }

    stopBGM() {
        if (this.bgmAudio) {
            this.bgmAudio.pause();
            this.bgmAudio.currentTime = 0;
            this.bgmAudio = null;
        }
        this.currentBGM = null;
    }
    
    pauseBGM() {
        if (this.bgmAudio) {
            this.bgmAudio.pause();
        }
    }
    
    resumeBGM() {
        if (this.bgmAudio && this.bgmEnabled) {
            this.bgmAudio.play().catch(e => console.warn('BGM恢复失败:', e));
        }
    }
    
    // ==================== SFX 系统（Web Audio API，柔和版）====================
    playSFX(type) {
        if (!this.sfxEnabled) return;

        // ★ 全局节流：高频触发的音效（拾取/击杀/受伤）做限流，避免弹幕/拾取海啸把音频通道打爆
        const _now = (typeof performance !== 'undefined') ? performance.now() : Date.now();
        const _thr = { pickup: 50, enemydeath: 55, hurt: 130 };
        if (!this._lastSfx) this._lastSfx = {};
        if (_thr[type] && this._lastSfx[type] && (_now - this._lastSfx[type]) < _thr[type]) return;
        this._lastSfx[type] = _now;

        try {
            const ctx = this.getAudioContext();
            if (!ctx) return;

            // 确保AudioContext处于运行状态
            if (ctx.state === 'suspended') {
                ctx.resume().catch(() => {});
                return; // 本次跳过，下次就能播了
            }

            const v = this.sfxVolume;
            switch(type) {
                case 'click':
                    this._playTone(ctx, 800, 'sine', 0.07, v * 0.28);
                    break;
                case 'hover':
                    this._playTone(ctx, 600, 'sine', 0.05, v * 0.16);
                    break;
                case 'success':
                    this._playTone(ctx, 523.25, 'triangle', 0.14, v * 0.3);
                    setTimeout(() => { if(this.sfxEnabled) this._playTone(ctx, 659.25, 'triangle', 0.16, v * 0.3); }, 100);
                    setTimeout(() => { if(this.sfxEnabled) this._playTone(ctx, 783.99, 'triangle', 0.2, v * 0.3); }, 200);
                    break;
                case 'fail':
                    this._playTone(ctx, 300, 'sine', 0.28, v * 0.3);
                    break;
                case 'draw':
                    this._playTone(ctx, 400, 'triangle', 0.1, v * 0.2);
                    setTimeout(() => { if(this.sfxEnabled) this._playTone(ctx, 600, 'triangle', 0.1, v * 0.2); }, 100);
                    setTimeout(() => { if(this.sfxEnabled) this._playTone(ctx, 800, 'triangle', 0.14, v * 0.2); }, 200);
                    break;
                case 'evolve':
                    this._playTone(ctx, 523.25, 'triangle', 0.18, v * 0.3);
                    setTimeout(() => { if(this.sfxEnabled) this._playTone(ctx, 659.25, 'triangle', 0.18, v * 0.3); }, 150);
                    setTimeout(() => { if(this.sfxEnabled) this._playTone(ctx, 783.99, 'triangle', 0.28, v * 0.3); }, 300);
                    break;
                // ★★★ 割草版游戏事件音效：短促 · 自然 · 好听 ★★★
                case 'levelup': // 升级：明亮上行二连音
                    this._playTone(ctx, 659.25, 'triangle', 0.12, v * 0.34);    // E5
                    setTimeout(() => { if(this.sfxEnabled) this._playTone(ctx, 987.77, 'triangle', 0.18, v * 0.34); }, 90); // B5
                    break;
                case 'pickup':  // 拾取：清脆上滑小叮
                    this._playTone(ctx, 880, 'sine', 0.08, v * 0.26, 1320);
                    break;
                case 'hurt':    // 受伤：低沉短促
                    this._playTone(ctx, 220, 'triangle', 0.16, v * 0.32, 120);
                    break;
                case 'enemydeath': // 击杀：柔和"噗"
                    this._playTone(ctx, 440, 'sine', 0.09, v * 0.2, 180);
                    break;
                case 'bossspawn':  // BOSS登场：压迫感上行
                    this._playTone(ctx, 70, 'sawtooth', 0.55, v * 0.34, 150);
                    break;
                case 'victory': {   // 胜利：上行琶音 C-E-G-C
                    const seq = [523.25, 659.25, 783.99, 1046.5];
                    seq.forEach((f, i) => setTimeout(() => { if(this.sfxEnabled) this._playTone(ctx, f, 'triangle', 0.16, v * 0.32); }, i * 100));
                    break;
                }
                case 'gameover': {  // 失败：下行哀伤
                    const seq = [440, 349.23, 261.63];
                    seq.forEach((f, i) => setTimeout(() => { if(this.sfxEnabled) this._playTone(ctx, f, 'sine', 0.22, v * 0.3); }, i * 140));
                    break;
                }
                case 'skill':   // 技能：嗖一声扫频
                    this._playTone(ctx, 280, 'sine', 0.16, v * 0.26, 900);
                    break;
                default:
                    this._playTone(ctx, 500, 'sine', 0.1, v * 0.2);
            }
        } catch (e) {
            // 静默失败，不打扰用户
        }
    }
    
    _playTone(ctx, freq, type, duration, volume, glideTo) {
        try {
            const t = ctx.currentTime;
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.type = type;
            osc.frequency.setValueAtTime(freq, t);
            if (glideTo) osc.frequency.exponentialRampToValueAtTime(glideTo, t + duration);
            // ★ 6ms 软起音，避免爆音"咔哒"，听感更自然
            gain.gain.setValueAtTime(0.0001, t);
            gain.gain.linearRampToValueAtTime(volume, t + 0.006);
            gain.gain.exponentialRampToValueAtTime(0.0008, t + duration);
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.start(t);
            osc.stop(t + duration + 0.03);
        } catch (e) {
            // 静默失败
        }
    }
    
    // ==================== 音量控制 ====================
    setBGMVolume(volume) {
        this.bgmVolume = Math.max(0, Math.min(1, volume));
        if (this.bgmAudio) {
            this.bgmAudio.volume = this.bgmVolume;
        }
        this.saveSettings();
    }
    
    setSFXVolume(volume) {
        this.sfxVolume = Math.max(0, Math.min(1, volume));
        this.saveSettings();
    }
    
    toggleBGM() {
        this.bgmEnabled = !this.bgmEnabled;
        if (!this.bgmEnabled) {
            this.stopBGM();
        } else {
            // 重新播放当前场景BGM
            if (this.currentBGM) {
                this.playBGM(this.currentBGM);
            }
        }
        this.saveSettings();
    }
    
    toggleSFX() {
        this.sfxEnabled = !this.sfxEnabled;
        this.saveSettings();
    }
    
    // ==================== 设置管理 ====================
    saveSettings() {
        try {
            localStorage.setItem('audio_bgmEnabled', this.bgmEnabled);
            localStorage.setItem('audio_sfxEnabled', this.sfxEnabled);
            localStorage.setItem('audio_bgmVolume', this.bgmVolume);
            localStorage.setItem('audio_sfxVolume', this.sfxVolume);
        } catch (e) {
            // localStorage不可用时静默失败
        }
    }
    
    loadSettings() {
        try {
            this.bgmEnabled = localStorage.getItem('audio_bgmEnabled') !== 'false';
            this.sfxEnabled = localStorage.getItem('audio_sfxEnabled') !== 'false';
            this.bgmVolume = parseFloat(localStorage.getItem('audio_bgmVolume')) || 0.5;
            this.sfxVolume = parseFloat(localStorage.getItem('audio_sfxVolume')) || 0.5;
        } catch (e) {
            // localStorage不可用时使用默认值
        }
    }
}

// ====================================================
// ★ 武器打击音效（HTML5 Audio 文件，按武器 id 各一个，互不重复）
//   文件位于 audio/sfx/weapon_<武器id>.wav（共 32 把武器，已全量下载）
//   采用「每武器一个 Audio 节点池」：复用已播放完毕的节点，避免同帧海量 new Audio 卡顿。
// ====================================================
const _w3SfxPool = {};
const _w3SfxThrottle = {};
// ★ 临时开关：用户要求先关闭武器打击音效（其余游戏音效照常）。
//   要恢复武器打击声，把下面这行改成 false 即可。
window.W3_WEAPON_SFX_OFF = true;
function playWeaponHitSound(wid) {
    if (!wid) return;
    if (window.W3_WEAPON_SFX_OFF) return;   // ★ 临时关闭武器打击音效
    if (window.audioManager && !audioManager.sfxEnabled) return;
    const now = (typeof performance !== 'undefined') ? performance.now() : Date.now();
    // ★ 节流：同一武器 35ms 内最多播一次，防止弹幕海啸把音频通道打爆
    if (_w3SfxThrottle[wid] && now - _w3SfxThrottle[wid] < 35) return;
    _w3SfxThrottle[wid] = now;
    const vol = (window.audioManager ? (audioManager.sfxVolume || 0.5) : 0.5) * 0.85;
    if (vol <= 0) return;
    let pool = _w3SfxPool[wid];
    if (!pool) pool = _w3SfxPool[wid] = [];
    let a = null;
    for (const n of pool) { if (n.ended || n.paused) { a = n; break; } }
    if (!a) {
        if (pool.length >= 8) pool.shift(); // 池满则丢弃最旧节点
        a = new Audio('audio/sfx/weapon_' + wid + '.wav');
        pool.push(a);
    }
    try {
        a.volume = vol;
        a.currentTime = 0;
        const p = a.play();
        if (p && p.catch) p.catch(() => {}); // 自动播放策略拦截时静默
    } catch (e) { /* 静默 */ }
}
window.playWeaponHitSound = playWeaponHitSound;

// ★ 割草版 BGM 切换（主页/战斗/BOSS 三区）
window.playW3BGM = function (scene) {
    if (window.audioManager) audioManager.playBGM(scene);
};

// ★ 常驻 BGM：仅当场景变化时才切换，避免切 tab 时从头重播
window.ensureW3BGM = function (scene) {
    if (window.audioManager) audioManager.requestBGM(scene);
};

// 创建全局音频管理器
const audioManager = new AudioManager();

// 初始化
document.addEventListener('DOMContentLoaded', () => {
    audioManager.init();
});

// 导出
window.audioManager = audioManager;

// ========================================
// 全局函数 - 供HTML按钮调用
// ========================================

// 设置界面
window.openSettings = function() {
    const modal = document.getElementById('settings-modal');
    if (modal) {
        modal.classList.add('show');
        updateSettingsUI();
        // ★ 同步移动方式按钮文案与摇杆显示（避免遮挡设置面板）
        if (typeof applyGrassMoveMode === 'function') applyGrassMoveMode();
    } else {
        console.error('❌ settings-modal 元素不存在！');
    }
};

window.closeSettings = function() {
    const modal = document.getElementById('settings-modal');
    if (modal) {
        modal.classList.remove('show');
    }
    // ★ 关闭设置后恢复移动方式显示（按当前模式刷新摇杆）
    if (typeof applyGrassMoveMode === 'function') applyGrassMoveMode();
};

function updateSettingsUI() {
    const bgmBtn = document.getElementById('settings-bgm-toggle');
    if (bgmBtn) {
        bgmBtn.textContent = audioManager.bgmEnabled ? '🔊' : '🔇';
        bgmBtn.style.opacity = audioManager.bgmEnabled ? '1' : '0.5';
    }
    
    const sfxBtn = document.getElementById('settings-sfx-toggle');
    if (sfxBtn) {
        sfxBtn.textContent = audioManager.sfxEnabled ? '🔔' : '🔕';
        sfxBtn.style.opacity = audioManager.sfxEnabled ? '1' : '0.5';
    }
    
    const bgmDisplay = document.getElementById('settings-bgm-display');
    if (bgmDisplay) {
        bgmDisplay.textContent = Math.round(audioManager.bgmVolume * 100);
    }
    
    const sfxDisplay = document.getElementById('settings-sfx-display');
    if (sfxDisplay) {
        sfxDisplay.textContent = Math.round(audioManager.sfxVolume * 100);
    }
    
    // 同步滑块值
    const bgmSlider = document.getElementById('settings-bgm-volume');
    if (bgmSlider) {
        bgmSlider.value = Math.round(audioManager.bgmVolume * 100);
    }
    
    const sfxSlider = document.getElementById('settings-sfx-volume');
    if (sfxSlider) {
        sfxSlider.value = Math.round(audioManager.sfxVolume * 100);
    }

    // ★ 同步移动方式按钮文案（默认点击移动；设置里可切为摇杆）
    const moveBtn = document.getElementById('settings-movemode-btn');
    if (moveBtn && typeof GS !== 'undefined') {
        moveBtn.textContent = (GS.grassMoveMode === 'joystick') ? '🔄 摇杆' : '👆 点击移动';
    }
}

// BGM控制
window.toggleBGM = function() {
    audioManager.toggleBGM();
    updateSettingsUI();
};

window.setBGMVolume = function(val) {
    audioManager.setBGMVolume(val / 100);
    const display = document.getElementById('settings-bgm-display');
    if (display) display.textContent = val;
};

// SFX控制
window.toggleSFX = function() {
    audioManager.toggleSFX();
    updateSettingsUI();
};

window.setSFXVolume = function(val) {
    audioManager.setSFXVolume(val / 100);
    const display = document.getElementById('settings-sfx-display');
    if (display) display.textContent = val;
};

// 重置游戏
window.confirmResetGame = function() {
    if (confirm('确定要重置游戏吗？\n\n⚠️ 这将删除所有进度（积分、金币、卡牌、博物馆等）！')) {
        try { localStorage.clear(); } catch(e) {}
        location.reload();
    }
};
