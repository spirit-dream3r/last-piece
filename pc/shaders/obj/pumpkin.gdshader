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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float a=atan(p.x,p.z),R=length(p.xz),l=.5+.5*cos(a*10.0);c=mix(vec3(0.4851,0.0865,0.0137),vec3(0.8550,0.2831,0.0395),smoothstep(0.0,.75,l));c=mix(c,vec3(0.9387,0.4564,0.1070),.5*smoothstep(.75,1.0,l)*smoothstep(.2,1.1,p.y));c*=.93+.12*ns(vec3(a*16.0,p.y*3.0,2.0));r=.24;c=mix(c,vec3(0.9473,0.5776,0.1746),.7*speck(p,22.0));
   vec3 g=mix(vec3(0.1095,0.1590,0.0423),vec3(0.2664,0.3231,0.0844),.5+.5*sin(a*9.0));bool lf=p.x<-.08&&length(vec2((p.x+.44)/.4,(p.z-.3)/.29))<1.0&&p.y>1.12&&abs(p.y-1.42-(p.x+.44)*.34+.25*(p.z-.3))<.1;
   if(R<.34&&p.y>1.32&&!lf)c=mix(g,vec3(0.3968,0.2502,0.0685),smoothstep(1.7,1.95,p.y));if(lf){vec2 q=vec2(p.x+.44,p.z-.3);c=mix(vec3(0.0782,0.1620,0.0513),vec3(0.2122,0.3325,0.0908),ns(p*6.0));c=mix(c,vec3(0.5457,0.6038,0.2384),st(min(abs(q.y)-.010,max(abs(abs(q.y)-fract(q.x*6.0)*.16+.0)-.008,abs(q.y)-.17))));}
   if(p.y<.06)c=vec3(0.5841,0.2542,0.0908);if(inner>.5){c=vec3(0.8879,0.5841,0.2542);r=.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.7605,0.3763,0.1500)
