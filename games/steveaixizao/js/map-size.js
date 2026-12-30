const MIN_MAP_WIDTH=16,MIN_MAP_HEIGHT=12,MAX_MAP_SIDE=128;
function validateMapSize(width,height){
 if(!Number.isInteger(width)||!Number.isInteger(height)||width<MIN_MAP_WIDTH||height<MIN_MAP_HEIGHT||width>MAX_MAP_SIDE||height>MAX_MAP_SIDE)throw Error('地图宽度需要16～128格，高度需要12～128格，且必须为整数');
 return{width,height,size:width*height};
}
