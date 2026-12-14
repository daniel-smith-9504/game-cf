//=============================================================================
// YokoNagasi.js
//=============================================================================

/*:ja
 * @plugindesc ver1.00 大量のアイテムを横流しできるプラグインです。
 * @author まっつＵＰ
 * 
 * @param rate
 * @desc 変数のIDを選択します。要ヘルプ参照。
 * @default 9
 * 
 * @param value
 * @desc 横流しの成果を取得する変数のIDです。
 * @default 10
 * 
 * @param payable
 * @desc 0以外の時は全てのアイテムはこの機能によって失われません。
 * @default 0
 *
 * @help
 * 
 * RPGで笑顔を・・・
 * 
 * このヘルプとパラメータの説明をよくお読みになってからお使いください。
 * 
 * スクリプトコマンドで以下の記述をすることでこの機能を呼び出すことができます。
 * $gameParty.yokonagasi();
 * 
 * パラメータ「rate」によってこの機能の売却価額に比を変更できます。
 * 例えばこの変数のIDに50が入っていれば、通常の売却価額の50%で計算します。
 * 
 * 結果はパラメータ「value」のIDの変数で確認してください。
 * ここには全ての売却価額の合計が代入されます。
 * また、売却価額が0の時にはこの機能によってアイテムは失われません。
 * 
 * このプラグインを利用する場合は
 * readmeなどに「まっつＵＰ」の名を入れてください。
 * また、素材のみの販売はダメです。
 * 上記以外の規約等はございません。
 * もちろんツクールMVで使用する前提です。
 * 何か不具合ありましたら気軽にどうぞ。
 *  
 * 免責事項：
 * このプラグインを利用したことによるいかなる損害も制作者は一切の責任を負いません。
 * 
 */

(function() {
    
    var parameters = PluginManager.parameters('YokoNagasi');
    var YNrate = Number(parameters['rate'] || 9);
    var YNvalue = Number(parameters['value'] || 10);
    var YNpayable = Number(parameters['payable'] || 0);

    Game_Party.prototype.yokonagasi = function() { //新規
    var score = 0;
    this.allItems().forEach(function(item){
      //console.log(item.price);
      if(this.pricecalc(item) == 0) return true; //continue
      score += this.numItems(item) * this.pricecalc(item);
      //console.log(score);
      if(YNpayable == 0){
        this.loseItem(item, this.numItems(item), false);
      }
    }, this)
    $gameVariables.setValue(YNvalue,score);
    };

    Game_Party.prototype.pricecalc = function(item) { //新規
    return item.price * $gameVariables.value(YNrate) / 200; //デフォルトの仕様を尊重
    };
          
})();
