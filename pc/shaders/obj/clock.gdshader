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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){vec3 tl=vec3(0.0467,0.2122,0.2016),bs=vec3(0.7084,0.3663,0.0630),cr=vec3(0.9647,0.8714,0.6867),dk=vec3(0.0423,0.0194,0.0160);vec2 q=vec2(p.x,p.y-.92);float R=length(q),ax=abs(p.x);c=mix(tl,vec3(0.0284,0.1329,0.1274),ns(p*2.5)*.7);r=.2;
   if(p.z<-.28){c=mix(c,bs,st(abs(R-.6)-.022));c=mix(c,bs,st(min(length(q-vec2(-.24,.0)),length(q-vec2(.24,.0)))-.10));c=mix(c,dk,st(min(sg(q,vec2(-.31,0.0),vec2(-.17,0.0)),sg(q,vec2(.24,-.07),vec2(.24,.07)))-.016));}
   if(p.z>.24&&R>.62&&R<.8){c=bs;r=.28;}
   if(p.z>.2&&R<.66&&n.z>.5){c=cr;r=.35;float a=atan(q.x,q.y);float s=fract(a/TAU*60.0+.5)-.5;c=mix(c,dk,st(max(abs(s)*TAU/60.0*R-.004,abs(R-.585)-.018)));float s2=fract(a/TAU*12.0+.5)-.5;c=mix(c,dk,st(max(abs(s2)*TAU/12.0*R-.016,abs(R-.555)-.052)));
     float s4=fract(a/TAU*4.0+.5)-.5;c=mix(c,vec3(0.5395,0.0630,0.0467),st(length(vec2(s4*TAU/4.0*R,R-.45))-.026));
     vec2 h=vec2(sin(-.96),cos(-.96)),m=vec2(sin(1.05),cos(1.05)),al=vec2(sin(3.75),cos(3.75));c=mix(c,vec3(0.5395,0.0630,0.0467),st(sg(q,vec2(0.0),al*.26)-.012));c=mix(c,dk,st(sg(q,-h*.06,h*.29)-.030));c=mix(c,dk,st(sg(q,-m*.07,m*.44)-.021));c=mix(c,bs,st(R-.045));
     c=mix(c,vec3(0.8148,0.3231,0.2384),.55*smoothstep(.07,.02,length(vec2(ax-.27,q.y+.16))));c=mix(c,dk,st(max(abs(length(vec2(q.x,q.y+.13))-.09)-.011,q.y+.165)));}
   if(p.y>1.62&&(R>.84)){c=mix(bs,vec3(0.8714,0.5776,0.1878),smoothstep(1.7,2.1,p.y));r=.22;if(ax<.13&&p.y<2.1)c=vec3(0.5395,0.0630,0.0467);}
   if(p.y<.3&&ax>.4&&R>.79){c=bs;r=.28;}if(inner>.5){c=vec3(0.6105,0.4564,0.2623);r=.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.6867,0.5457,0.3515)
