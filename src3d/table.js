// La laque: reflet réel de la scène, vagues d'or, lumière des lanternes et faisceaux.
import * as THREE from 'three';
import{Reflector}from'three/examples/jsm/objects/Reflector.js';
export const makeTable=res=>{
  const shader={name:'Laque',uniforms:{color:{value:null},tDiffuse:{value:null},textureMatrix:{value:null},time:{value:0},hype:{value:0},refl:{value:1},beat:{value:0},ring_:{value:1},dim:{value:1},cloth:{value:0},rain:{value:0},snow:{value:0},pool:{value:1},few:{value:0},few2:{value:0},c1:{value:new THREE.Color()},c2:{value:new THREE.Color()},c3:{value:new THREE.Color()},la_:{value:new THREE.Color()},lb_:{value:new THREE.Color()}},
  vertexShader:`uniform mat4 textureMatrix;varying vec4 vUv;varying vec3 vP;void main(){vUv=textureMatrix*vec4(position,1.);vec4 w=modelMatrix*vec4(position,1.);vP=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`uniform sampler2D tDiffuse;uniform float time,hype,refl,beat,ring_,dim,cloth,rain,snow,pool,few,few2;uniform vec3 c1,c2,c3,la_,lb_;varying vec4 vUv;varying vec3 vP;
  float ring(vec2 p,float r,float w,float a){float d=abs(length(p)-r);return 1.-smoothstep(w,w+a*1.2,d);}
  // vagues en écailles: la rangée la plus proche cache les autres
  float waves(vec2 p){float R=.62,a=length(fwidth(p));float v=0.;bool hit=false;for(int k=0;k<5&&!hit;k++){float row=floor(p.y/(R*.5))+2.-float(k);float ox=mod(row,2.)*R;vec2 c=vec2((floor((p.x-ox)/(2.*R))+.5)*2.*R+ox,row*R*.5);vec2 q=p-c;if(length(q)<R){hit=true;v=ring(q,R*.95,.010,a)+ring(q,R*.68,.007,a)+ring(q,R*.41,.007,a);}}return clamp(v,0.,1.);}
  float hash(vec2 p){return fract(sin(dot(p,vec2(12.98,78.23)))*43758.5);}
  float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y);}
  // ronds dans la fine couche d'eau: une goutte par case, à un moment au hasard
  vec3 drops(vec2 p){vec3 o=vec3(0.);for(int l=0;l<2;l++){float s=l==0?1.15:.8;vec2 g=p*s+float(l)*3.7,c=floor(g);for(int x=-1;x<=1;x++)for(int y=-1;y<=1;y++){vec2 k=c+vec2(float(x),float(y));float h=hash(k+float(l)*17.),t=time*.75+h*9.,n=floor(t),u=fract(t);vec2 q=g-k-vec2(hash(k+n),hash(k-n+3.1));float d=length(q),w=u*.85,e=smoothstep(.09,0.,abs(d-w))*(1.-u)*(1.-u);o.xy+=q/max(d,.01)*e;o.z+=e;}}return o;}
  float beam(vec2 p,vec2 o,float a,float w){vec2 d=vec2(sin(a),cos(a)),q=p-o;float t=dot(q,d),s=abs(q.x*d.y-q.y*d.x);return smoothstep(w*(.25+t*.13),0.,s)*smoothstep(0.,1.5,t)*smoothstep(13.,3.,t);}
  void main(){vec2 p=vP.xz;vec3 V=normalize(cameraPosition-vP);float fres=pow(1.-max(V.y,0.),2.);
    vec3 acid=la_,pink=lb_,gold=vec3(.74,.4,.05);
    vec3 col=mix(vec3(.026,.007,.055),vec3(.006,.002,.012),smoothstep(-4.,6.,p.y));
    float g=waves(p+vec2(0.,.1));float spark=step(.93,hash(floor(p*46.)))*pow(max(0.,sin(time*1.3+hash(floor(p*46.))*40.)),8.);
    col+=gold*g*(.03+.34*smoothstep(-1.,5.,p.y))*(1.+spark*(3.-2.4*few2));
    if(cloth>.5){float rr=length((p-vec2(0.,.2))*vec2(.85,.7));col=mix(c1,c2,smoothstep(0.,3.2,rr));col=mix(col,c3,smoothstep(2.6,7.5,rr));
      // feutre: fibres croisées, petits poils pris dans la lumière rasante
      float fa=1./(1.+length(fwidth(p))*60.);float w1=noise(p*vec2(210.,34.)),w2=noise(p*vec2(38.,190.)),fz=noise(p*330.);col*=.84+.17*noise(p*90.)+.08*noise(p*vec2(17.,23.))+fa*(.26*(w1+w2-1.)+.12*(fz-.5));col+=c1*(.05+.1*fres)*w1*w2;}
    vec3 dr=rain>.5?drops(p):vec3(0.);
    float n=2.+refl*0.;vec4 uv=vUv;float bl=(cloth>.5?.004:.0011)+.0008*clamp(p.y+4.2,0.,8.);vec3 r=vec3(0.);if(refl>.5){vec2 q=uv.xy/uv.w+dr.xy*.03;if(few>.5){for(int i=-1;i<=1;i++)r+=texture2D(tDiffuse,q+vec2(float(i)*.5,float(i)*1.6)*bl).rgb;r/=3.;}else{for(int i=-2;i<=2;i++)for(int j=-1;j<=1;j++)r+=texture2D(tDiffuse,q+vec2(float(j)*.7,float(i))*bl*(1.+.0*n)).rgb;r/=15.;}}
    col+=r*(cloth>.5?.045:.32+.55*fres);col+=(la_+lb_)*.10*dr.z;
    float la=exp(-dot(p-vec2(-2.5,-3.),p-vec2(-2.5,-3.))*.34),lb=exp(-dot(p-vec2(2.5,-3.),p-vec2(2.5,-3.))*.34);
    col+=(acid*la+pink*lb)*(cloth>.5?.05:.085+.05*beat);
    float k=cloth>.5?0.:.05+.035*hype;col+=acid*beam(p,vec2(-1.2,-5.5),sin(time*(few2>.5?.12:.33))*.5+.12,1.2)*k+pink*beam(p,vec2(1.2,-5.5),sin(time*(few2>.5?.1:.27)+2.)*.5-.12,1.2)*k;
    vec2 b=p-vec2(0.,-.3);col=mix(col,vec3(1.,.48,.66)*.8,ring(b,.72,.012,length(fwidth(p)))*.8*ring_);
    if(snow>0.){float far=max(smoothstep(1.9,3.6,abs(p.x)),smoothstep(-2.7,-3.9,p.y)),f=noise(p*2.3)*.6+noise(p*7.)*.3+noise(p*31.)*.1;float a=smoothstep(1.-far*snow*1.05,1.12-far*snow*1.05,f+.12);col=mix(col,vec3(.72,.66,.86)*(.85+.25*noise(p*50.)),clamp(a,0.,1.)*.92);}
    col*=1.-.55*smoothstep(4.5,9.,length(p*vec2(.8,1.)));
    // lampe suspendue: un rond de lumière chaude au centre de la table
    if(pool>.5){float L=length((p-vec2(0.,.1))*vec2(.92,.7));float h=exp(-L*L*.16);col=col*(.74+.62*h)+vec3(1.,.72,.42)*h*(cloth>.5?.035:.028);}
    gl_FragColor=vec4(col*dim,1.);
    #include <colorspace_fragment>
  }`};
  const m=new Reflector(new THREE.PlaneGeometry(70,16),{textureWidth:res,textureHeight:res,clipBias:.002,multisample:0,shader});m.rotation.x=-Math.PI/2;m.position.set(0,0,3.8);
  const shade=new THREE.Mesh(new THREE.PlaneGeometry(70,16),new THREE.ShadowMaterial({opacity:.62,depthWrite:false}));shade.rotation.x=-Math.PI/2;shade.position.set(0,.002,3.8);shade.receiveShadow=true;
  return{m,shade,u:m.material.uniforms}};
