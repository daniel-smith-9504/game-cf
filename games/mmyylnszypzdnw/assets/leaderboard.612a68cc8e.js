(function(root){
  'use strict';
  const BOARD=1,MAX_SCORE=16777215;
  function message(error){if(error?.code===307044)return 'B站请求较多，请稍后手动重试。';const type=error?.type||error?.code;return({unauthorized:'请先登录 B 站再提交本局成绩。',unsupported:'排行榜需在 Bilibili Toy 内打开；本地试玩仍可正常游玩。',denied:'未获得平台数据确认，可稍后手动重试。',timeout:'B站响应超时，本局成绩已保留，可手动重试。',invalid_response:'B站返回数据异常，未确认提交成功。'})[type]||'B站排行榜暂时不可用，本局成绩已保留。';}
  function withTimeout(promise,ms=10000){let timer;return Promise.race([promise,new Promise((_,reject)=>{timer=setTimeout(()=>reject({type:'timeout'}),ms);})]).finally(()=>clearTimeout(timer));}
  function local(){return typeof location!=='undefined'&&(location.protocol==='file:'||['localhost','127.0.0.1','[::1]'].includes(location.hostname));}
  class Leaderboard{
    constructor(options={}){this.sdk=options.sdk||(()=>root.toy);this.isLocal=options.isLocal||local;this.timeout=options.timeout||10000;this.records=new Map();this.cache=new Map();this.loading=new Map();this.epoch=0;this.cooldown=0;this.readyPromise=null;}
    invalidate(){this.cache.clear();this.epoch++;}
    async ready(){
      if(this.isLocal())throw{type:'unsupported'};let sdk=this.sdk();if(!sdk&&typeof document!=='undefined'){
        const script=document.getElementById('toy-sdk');if(script)this.readyPromise??=new Promise(resolve=>{const timer=setTimeout(resolve,4000);const done=()=>{clearTimeout(timer);resolve();};script.addEventListener('load',done,{once:true});script.addEventListener('error',done,{once:true});});if(this.readyPromise)await this.readyPromise;sdk=this.sdk();
      }
      if(!sdk||typeof sdk.submitScore!=='function'||typeof sdk.getRankList!=='function'||typeof sdk.getMyRank!=='function')throw{type:'unsupported'};return sdk;
    }
    finish(id,score){if(!this.records.has(id)){if(!Number.isSafeInteger(score)||score<0)throw new Error('Invalid score');this.records.set(id,{id,rawScore:score,score:Math.min(score,MAX_SCORE),state:'new',response:null,error:null,promise:null});}return this.submit(id);}
    submit(id,{retry=false}={}){
      const record=this.records.get(id);if(!record)return Promise.resolve({state:'missing'});if(record.state==='submitted'||record.state==='unsupported')return Promise.resolve(record);if(record.promise)return record.promise;if(record.state==='failed'&&!retry)return Promise.resolve(record);
      if(Date.now()<this.cooldown){record.state='failed';record.error={code:307044};return Promise.resolve(record);}
      record.state='pending';record.error=null;
      record.promise=(async()=>{try{const sdk=await this.ready();const response=await withTimeout(Promise.resolve().then(()=>sdk.submitScore({board:BOARD,score:record.score})),this.timeout);if(!response||!Number.isInteger(response.score)||response.score<record.score||response.score>MAX_SCORE)throw{type:'invalid_response'};record.response=response;record.state='submitted';this.invalidate();}catch(error){record.error=error;record.state=error?.type==='unsupported'?'unsupported':'failed';if(error?.code===307044)this.cooldown=Date.now()+30000;}finally{record.promise=null;}return record;})();return record.promise;
    }
    async list(period='all',force=false){
      if(!['all','day'].includes(period))throw new Error('Invalid period');const saved=this.cache.get(period);if(!force&&saved&&Date.now()-saved.time<30000)return saved.data;if(this.loading.has(period))return this.loading.get(period);if(Date.now()<this.cooldown)throw{code:307044};
      const epoch=this.epoch,promise=(async()=>{try{const sdk=await this.ready();const [rows,mine]=await withTimeout(Promise.allSettled([sdk.getRankList({board:BOARD,period,limit:20}),sdk.getMyRank({board:BOARD,period})]),this.timeout);if(rows.status!=='fulfilled')throw rows.reason;if(!Array.isArray(rows.value))throw{type:'invalid_response'};
        const data={rows:rows.value.filter(r=>Number.isInteger(r.rank)&&r.rank>0&&Number.isInteger(r.score)&&typeof r.nickname==='string').map(r=>({rank:r.rank,score:r.score,nickname:r.nickname,avatar:typeof r.avatar==='string'?(r.avatar.startsWith('//')?'https:'+r.avatar:r.avatar):''})),mine:null,mineError:null};
        if(mine.status==='fulfilled'&&typeof mine.value?.ranked==='boolean'&&Number.isInteger(mine.value.rank)&&mine.value.rank>=0&&Number.isInteger(mine.value.score)&&mine.value.score>=-16777216&&mine.value.score<=MAX_SCORE){data.mine=mine.value;}else data.mineError=mine.status==='rejected'?mine.reason:{type:'invalid_response'};
        if(epoch!==this.epoch)throw{type:'stale'};this.cache.set(period,{time:Date.now(),data});return data;
      }catch(error){if(error?.code===307044)this.cooldown=Date.now()+30000;throw error;}finally{this.loading.delete(period);}})();this.loading.set(period,promise);return promise;
    }
  }
  const api={Leaderboard,message,BOARD,MAX_SCORE};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NaiwaRanks=api;
})(typeof window!=='undefined'?window:globalThis);
