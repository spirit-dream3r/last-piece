// Создано tools/pc-gen.mjs, руками не править
shader_type spatial;
render_mode diffuse_burley, specular_schlick_ggx;
uniform vec3 center = vec3(0.0);
uniform float gold = 0.0;
uniform float hi = 0.0;
varying vec3 vI; varying vec3 vR; varying vec3 vRN;
void vertex() { vI = CUSTOM0.xyz; vR = VERTEX + center; vRN = NORMAL; }

float hs(vec3 p){p=fract(p*.3183099+.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float ns(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);return mix(mix(mix(hs(i),hs(i+vec3(1,0,0)),f.x),mix(hs(i+vec3(0,1,0)),hs(i+vec3(1,1,0)),f.x),f.y),mix(mix(hs(i+vec3(0,0,1)),hs(i+vec3(1,0,1)),f.x),mix(hs(i+vec3(0,1,1)),hs(i+vec3(1,1,1)),f.x),f.y),f.z);}
float st(float d){float w=max(fwidth(d),.004);return 1.0-smoothstep(-w,w,d);}
float ov(vec2 p,vec2 c,vec2 r){return (length((p-c)/r)-1.0)*min(r.x,r.y);}
vec2 rt(vec2 p,float a){float c=cos(a),s=sin(a);return vec2(c*p.x-s*p.y,s*p.x+c*p.y);}
float sg(vec2 p,vec2 a,vec2 b){vec2 q=p-a,d=b-a;return length(q-d*clamp(dot(q,d)/dot(d,d),0.0,1.0));}
float speck(vec3 p,float k){return smoothstep(.80,.86,ns(p*k));}

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){vec3 w=vec3(0.9301,0.8632,0.7379),b=vec3(0.0176,0.0865,0.3325),t=vec3(0.0284,0.3419,0.3813),dk=vec3(0.0116,0.0284,0.1170),oc=vec3(0.6867,0.3050,0.0423);float q=p.y-.99,v=q*.9664-p.z*.2571,h=q*.2571+p.z*.9664,R=length(vec2(p.x,v)),a=atan(p.x,v);float u=max(0.0,(R-.5)/.48);
     bool dish=abs(h-.17*u*u)<.085&&R<1.01&&!(p.y<.2&&(h>.23||h<.05));r=.14;c=w;
     if(!dish){c=mix(vec3(0.1946,0.0685,0.0252),vec3(0.3763,0.1441,0.0482),ns(vec3(p.x*3.0,p.y*22.0,p.z*3.0)));r=.5;}
     else if(n.z*.9664+n.y*.2571>-.1){
       float s=fract(a/TAU*8.0+.5)-.5;vec2 k=vec2(s*TAU/8.0*R,R);c=mix(c,b,st(ov(k,vec2(0.0,.2),vec2(.062,.13))));c=mix(c,t,st(ov(k,vec2(0.0,.2),vec2(.03,.085))));c=mix(c,oc,st(R-.075));c=mix(c,dk,st(abs(R-.078)-.008));
       c=mix(c,dk,st(abs(R-.375)-.010));c=mix(c,t,st(abs(R-.405)-.012));
       float s2=fract(a/TAU*12.0)-.5;vec2 m=rt(vec2(s2*TAU/12.0*R,R-.54),.35);float bu=ov(m,vec2(0.0),vec2(.075*(1.0-m.y*3.0),.105));c=mix(c,b,st(bu));c=mix(c,w,st(bu+.018));c=mix(c,t,st(bu+.030));c=mix(c,oc,st(length(m-vec2(0.0,-.03))-.018));
       float s3=fract(a/TAU*12.0+.5)-.5;c=mix(c,dk,st(length(vec2(s3*TAU/12.0*R,R-.60))-.022));
       c=mix(c,dk,st(abs(R-.675)-.010));float s4=abs(fract(a/TAU*24.0)-.5);c=mix(c,b,st((R-.70-.36*s4)*.8)*step(.685,R));c=mix(c,t,st((R-.70-.36*(s4-.17))*.8)*step(.685,R));
       c=mix(c,oc,st(length(vec2((fract(a/TAU*24.0)-.5)*TAU/24.0*R,R-.895))-.016));c=mix(c,t,st(.945-R));c=mix(c,dk,st(abs(R-.94)-.006));}
     else{c=mix(w,b,st(abs(R-.6)-.012));}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.7605,0.4564,0.2623)
