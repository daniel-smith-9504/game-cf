(function(root){
  'use strict';
  const VIDEO='BV1eCsk6gECq';
  const blank=()=>({follow:null,liked:null,coins:null,favorite:null,allowed:false,checking:false,issue:''});
  function statusMessage(status){return({unauthorized:'请先登录 B 站账号，再检查。',denied:'未获得互动信息授权，请在 B 站 Toy 中重新打开。',unsupported:'当前环境不支持互动验证，请在 B 站 Toy 中打开。',author_mismatch:'该视频不是本 Toy 作者投稿或共创的视频，无法验证。',video_not_found:'找不到目标视频，可能尚未发布或 BV 号有误。',video_invisible:'目标视频对当前账号不可见，请在视频发布后重试。',unavailable:'B 站暂时无法查询互动状态，请稍后重试。',timeout:'B 站响应超时，请稍后重试。',stale:'账号或页面状态发生变化，请重新检查。',invalid_response:'B 站返回的信息不完整，暂时无法解锁。'})[status]||'互动状态查询失败，请稍后重试。';}
  function timeout(call,ms){let timer;return Promise.race([Promise.resolve().then(call),new Promise((_,reject)=>{timer=setTimeout(()=>reject({type:'timeout'}),ms);})]).finally(()=>clearTimeout(timer));}
  class Gate{
    constructor(options={}){this.getSDK=options.getSDK||(()=>root.toy);this.timeout=options.timeout||10000;this.onChange=options.onChange||(()=>{});this.state=blank();this.epoch=0;this.job=null;}
    publish(){this.onChange({...this.state});}
    invalidate(){this.epoch++;this.job=null;this.state=blank();this.publish();}
    check(){
      if(this.job)return this.job;
      const epoch=this.epoch;this.state=blank();this.state.checking=true;this.publish();
      const job=(async()=>{try{
        const sdk=await timeout(()=>this.getSDK(),this.timeout);if(typeof sdk?.getAuthorRelation!=='function'||typeof sdk?.getVideoUserActions!=='function')throw{type:'unsupported'};
        const [f,v]=await Promise.allSettled([timeout(()=>sdk.getAuthorRelation(),this.timeout),timeout(()=>sdk.getVideoUserActions({videos:[{bvid:VIDEO}]}),this.timeout)]);
        const follow=f.status==='fulfilled'?f.value:null,video=v.status==='fulfilled'?v.value:null;
        const item=Array.isArray(video?.items)?video.items.find(x=>typeof x?.bvid==='string'&&x.bvid.toUpperCase()===VIDEO.toUpperCase()):null;
        const state=blank();state.follow=follow?.status==='ok'&&typeof follow.data?.isFollowing==='boolean'?follow.data.isFollowing:null;
        if((video?.status==='ok'||video?.status==='partial')&&item?.status==='ok'){
          state.liked=typeof item.liked==='boolean'?item.liked:null;state.coins=Number.isInteger(item.coinCount)&&item.coinCount>=0?item.coinCount:null;state.favorite=typeof item.favorited==='boolean'?item.favorited:null;
        }
        const errors=[];if(state.follow===null)errors.push(statusMessage(f.status==='rejected'?(f.reason?.type||f.reason?.code):follow?.status||'invalid_response'));
        if(state.liked===null||state.coins===null||state.favorite===null)errors.push(statusMessage(v.status==='rejected'?(v.reason?.type||v.reason?.code):(item?.status&&item.status!=='ok'?item.status:video?.status==='ok'||video?.status==='partial'?'invalid_response':video?.status||'invalid_response')));
        state.issue=[...new Set(errors)].join(' ');state.allowed=state.follow===true&&state.liked===true&&Number.isInteger(state.coins)&&state.coins>=2&&state.favorite===true;
        if(epoch!==this.epoch)return false;this.state=state;this.publish();return state.allowed;
      }catch(error){if(epoch!==this.epoch)return false;this.state=blank();this.state.issue=statusMessage(error?.type||error?.code);this.publish();return false;}finally{if(this.job===job)this.job=null;}})();
      this.job=job;return job;
    }
    navigate(){const sdk=root.toy;if(typeof sdk?.navigate!=='function')return Promise.reject({type:'unsupported'});try{return Promise.resolve(sdk.navigate({type:'video',id:VIDEO}));}catch(error){return Promise.reject(error);}}
  }
  const api={Gate,VIDEO,statusMessage};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.NaiwaInteractionGate=api;
})(typeof window!=='undefined'?window:globalThis);
