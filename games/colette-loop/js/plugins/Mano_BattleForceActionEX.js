
//=============================================================================
// Mano_BattleForceActionEX.js
// ----------------------------------------------------------------------------
// Copyright (c) 2022-2022 Sigureya
// This software is released under the MIT License.
// http://opensource.org/licenses/mit-license.php
// ----------------------------------------------------------------------------
// Version
// ver 1.0.0 2022/08/14
// ----------------------------------------------------------------------------
// [Twitter]: https://twitter.com/Sigureya/
//=============================================================================



/*:
 * @plugindesc 戦闘行動の強制で色々と消えるのを対策します。
 * @author しぐれん
 * 
 * @target MZ
 * 
 * 
 * 
 * @help
 * イベントコマンド「戦闘行動の強制」を実行後、
 * 本来設定されていた行動を行うようにします。
 * 
 * 一部、本来の処理を呼び出さずに再定義している場所があります。
 * 競合が発生したら、プラグインを上の方に移動してみてください。
 * 
 * 
*/

(function(){
    'use strict';

    
class ForceActionMemory_T{
    constructor(){
        this.clear();
    }
    /**
     * 
     * @param {Game_Battler} battler 
     */
    save2(battler){
        this._battler=battler;
        this._actions =Array.from(battler._actions);
        this._tpbValue =battler._tpbChargeTime;
    }
    clear(){
        this._battler=null;
        this._tpbValue =0;
        /**
         * @type {Game_Action[]}
         */
        this._actions=[];
    }

    battler(){
        return this._battler;
    }
    restore(){
        if(this._battler){
            this._battler._tpbChargeTime = this._tpbValue;
            this._battler._actions = this._actions;
        }
        this.clear();
    }
}

const ForceActionMemory=new ForceActionMemory_T();
const Game_Battler_forceAction =Game_Battler.prototype.forceAction;
Game_Battler.prototype.forceAction =function(skillId,targetIndex){
    ForceActionMemory.save2(this);
    Game_Battler_forceAction.call(this,skillId,targetIndex);
};

const BattleManager_endAction=BattleManager.endAction;
BattleManager.endAction =function(){
    const forcing = this._action && this._action._forcing;
    if(this._action && forcing){
        if(this._subject ===ForceActionMemory.battler()){
            ForceActionMemory.restore();
        }
    }
    /**
     * @type {Game_Battler}
     */
    const battler =this._subject;
    const change =battler.tpbChargeTime();
    BattleManager_endAction.call(this);
    if(forcing){
        battler._tpbChargeTime =change;
    }
};

BattleManager.forceAction = function(battler) {
    this._actionForcedBattler = battler;
    //this._actionBattlers.remove(battler);
    //行動予定のエネミーから消さないようにする 
}
}())
