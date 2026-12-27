// La laque: reflet réel de la scène, vagues d'or, lumière des lanternes et faisceaux.
import * as THREE from 'three';
import{Reflector}from'three/examples/jsm/objects/Reflector.js';
export const makeTable=res=>{
  const shader={name:'Laque',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},time:{value:0},hype:{value:0},refl:{value:1},beat:{value:0},ring_:{value:1},dim:{value:1}},
  vertexShader:`uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vP;void main(){vUv=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float time,hype,refl,beat,ring_,dim;varying vec4 vUv;varying vec3 vP;
  float ring(vec2 p,float r,float w,float a){float d=abs(length(p)-r);return 1.-smoothstep(w,w+a*1.2,d);}
  // vagues en écailles: la rangée la plus proche cache les autres
  float waves(vec2 p){float R=.62,a=length(fwidth(p));float v=0.;bool hit=false;for(int k=0;k<5&&!hit;k++){float row=floor(p.y/(R*.5))+2.-float(k);float ox=mod(row,2.)*R;vec2 c=vec2((floor((p.x-ox)/(2.*R))+.5)*2.*R+ox,row*R*.5);vec2 q=p-c;if(length(q)<R){hit=true;v=ring(q,R*.95,.010,a)+ring(q,R*.68,.007,a)+ring(q,R*.41,.007,a);}}return clamp(v,0.,1.);}
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  float beam(vec2 p,vec2 o,float a,float w){vec2 d=vec2(sin(a),cos(a)),q=p-o;float t=dot(q,d),s=abs(q.x*d.y-q.y*d.x);return smoothstep(w*(.25+t*.13),0.,s)*smoothstep(0.,1.5,t)*smoothstep(13.,3.,t);}
  void main(){vec2 p=vP.xz;vec3 V=normalize(cameraPosition-vP);float fres=pow(1.-max(V.y,0.),2.);
    vec3 acid=vec3(.578,1.,.027),pink=vec3(1.,.047,.258),gold=vec3(.74,.4,.05);
    vec3 col=mix(vec3(.026,.007,.055),vec3(.006,.002,.012),smoothstep(-4.,6.,p.y));
    float g=waves(p+vec2(0.,.1));float spark=step(.93,hash(floor(p*46.)))*pow(max(0.,sin(time*1.3+hash(floor(p*46.))*40.)),8.);
    col+=gold*g*(.03+.34*smoothstep(-1.,5.,p.y))*(1.+spark*3.);
    float n=2.+refl*0.;vec4 uv=vUv;float bl=.0016+.0011*clamp(p.y+4.2,0.,8.);vec3 r=vec3(0.);if(refl>.5){vec2 q=uv.xy/uv.w;for(int i=-2;i<=2;i++)for(int j=-1;j<=1;j++)r+=texture2D(tDiffuse,q+vec2(float(j)*.7,float(i))*bl*(1.+.0*n)).rgb;r/=15.;}
    col+=r*(.30+.55*fres);
    float la=exp(-dot(p-vec2(-2.5,-3.),p-vec2(-2.5,-3.))*.34),lb=exp(-dot(p-vec2(2.5,-3.),p-vec2(2.5,-3.))*.34);
    col+=(acid*la+pink*lb)*(.085+.05*beat);
    float k=.05+.035*hype;col+=acid*beam(p,vec2(-1.2,-5.5),sin(time*.33)*.5+.12,1.2)*k+pink*beam(p,vec2(1.2,-5.5),sin(time*.27+2.)*.5-.12,1.2)*k;
    vec2 b=p-vec2(0.,-.3);col=mix(col,vec3(1.,.48,.66)*.8,ring(b,.72,.012,length(fwidth(p)))*.8*ring_);
    col*=1.-.55*smoothstep(4.5,9.,length(p*vec2(.8,1.)));
    gl_FragColor=vec4(col*dim,1.);
    #include <colorspace_fragment>
  }`};
  const m=new Reflector(new THREE.PlaneGeometry(70,16),{textureWidth:res,textureHeight:res,clipBias:.002,multisample:0,shader});m.rotation.x=-Math.PI/2;m.position.set(0,0,3.8);
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(70,16),new THREE.ShadowMaterial({opacity:.62,depthWrite:false}));shade.rotation.x=-Math.PI/2;shade.position.set(0,.002,3.8);shade.receiveShadow=true;
  return{m,shade,u:m.material.uniforms}};
