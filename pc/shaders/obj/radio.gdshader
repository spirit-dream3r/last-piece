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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){vec3 mt=vec3(0.2122,0.3916,0.2918),cr=vec3(0.9387,0.8308,0.6172),bs=vec3(0.7084,0.3663,0.0630),dk=vec3(0.0595,0.0296,0.0232);c=mix(mt,vec3(0.1470,0.2961,0.2195),ns(p*2.0));r=.22;vec2 q=vec2(p.x,p.y-.68);
   if(p.z>.3&&n.z>.4&&length(q-vec2(.36,-.26))>.13&&length(q-vec2(.72,-.26))>.13){float pn=max(abs(q.x)-.86,abs(q.y)-.41);c=mix(c,cr,st(pn));c=mix(c,bs,st(abs(pn)-.012));
     vec2 s=q-vec2(-.42,0.0);float R=length(s);c=mix(c,bs,st(abs(R-.345)-.016));if(R<.33){vec2 g=fract(s*13.0)-.5;c=mix(vec3(0.4851,0.2542,0.1022),dk,st(length(g)-.27));r=.8;}
     vec2 d=q-vec2(.42,.14);float w=max(abs(d.x)-.36,abs(d.y)-.14);c=mix(c,dk,st(w-.022));if(w<0.0){c=vec3(1.0000,0.7605,0.3712);e=vec3(1.0,.5,.15)*.35;float tk=abs(fract(d.x*14.0)-.5)/14.0;c=mix(c,dk,st(max(tk-.004,abs(d.y+.05)-(abs(fract(d.x*14.0/4.0)-.5)<.14?.05:.028))));c=mix(c,vec3(0.5395,0.0630,0.0467),st(max(abs(d.x-.09)-.009,abs(d.y)-.12)));e*=1.0-st(max(abs(d.x-.09)-.009,abs(d.y)-.12));}
     c=mix(c,vec3(0.5395,0.0630,0.0467),st(length(q-vec2(.54,-.10))-.022));}
   else if(p.z>.34){c=mix(bs,vec3(0.8714,0.5776,0.1878),.5);float k=p.x<.54?.36:.72;c=mix(c,dk,st(sg(vec2(p.x-k,p.y-.42),vec2(0.0),vec2(.05,.075))-.012)*step(.44,p.z));r=.25;}
   if(p.z<-.3&&n.z<-.4){float v=max(abs(abs(q.x)-.42)-.30,abs(q.y)-.26);c=mix(c,dk,st(abs(fract(q.y*11.0)-.5)-.17)*st(v)*.8);c=mix(c,bs,st(min(length(abs(q)-vec2(.84,.38)),9.0)-.022));}
   if(p.y>1.24){c=p.x>.72?mix(vec3(0.5841,0.5395,0.4678),vec3(0.2747,0.2423,0.2016),.3):mix(vec3(0.1946,0.0685,0.0252),vec3(0.3325,0.1221,0.0395),ns(vec3(p.x*3.0,p.y*20.0,p.z*20.0)));r=.35;if(p.y>1.8)c=vec3(0.5395,0.0630,0.0467);}if(p.y<.13){c=vec3(0.1946,0.0685,0.0252);}if(inner>.5){c=vec3(0.6654,0.4342,0.2195);r=.85;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.7157,0.4851,0.2705)
