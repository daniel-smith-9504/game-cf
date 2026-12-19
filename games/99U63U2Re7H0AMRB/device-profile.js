/* A separate, bounded mobile renderer; Wallpaper and desktop keep their pipeline. */
(function(root){'use strict';
 const q=new URLSearchParams(location.search),host=typeof root.wallpaperRegisterAudioListener==='function';
 const phone=/Android|iPhone|iPod|iPad/i.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
 const mobile=!host&&(q.get('mobile')==='1'||location.pathname.endsWith('/mobile.html')||(q.get('mobile')!=='0'&&phone));
 root.ReactorDevice=Object.freeze({mobile,physicsHz:mobile?120:240,textureSize:mobile?1024:2048});
 if(mobile)document.documentElement.classList.add('mobile');
})(globalThis);
