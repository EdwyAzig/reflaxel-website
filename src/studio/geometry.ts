import type { Layer } from './types';
/** Fabric's object matrix is rotation × scale × skewX × skewY, around its centre. */
export function layerBounds(l: Layer) {
  const a=l.rotation*Math.PI/180,sx=(l.scaleX??1)*(l.flipX?-1:1),sy=(l.scaleY??1)*(l.flipY?-1:1),kx=Math.tan((l.skewX??0)*Math.PI/180),ky=Math.tan((l.skewY??0)*Math.PI/180),stroke=l.strokeWidth??0;
  const points=[[-.5,-.5],[.5,-.5],[.5,.5],[-.5,.5]].map(([x,y])=>{const ax=x*(l.width+stroke),ay=y*(l.height+stroke)+ky*ax,bx=(ax+kx*ay)*sx,by=ay*sy;return{x:l.x+l.width/2+bx*Math.cos(a)-by*Math.sin(a),y:l.y+l.height/2+bx*Math.sin(a)+by*Math.cos(a)};});
  const x=Math.min(...points.map(p=>p.x)),y=Math.min(...points.map(p=>p.y)),right=Math.max(...points.map(p=>p.x)),bottom=Math.max(...points.map(p=>p.y));return{x,y,width:right-x,height:bottom-y,right,bottom,cx:(x+right)/2,cy:(y+bottom)/2};
}
