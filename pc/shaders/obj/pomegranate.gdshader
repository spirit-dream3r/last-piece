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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float a=atan(p.x,p.z);c=mix(vec3(0.2705,0.0137,0.0252),vec3(0.5841,0.0423,0.0356),smoothstep(.1,1.5,p.y+.35*ns(p*2.5)));c=mix(c,vec3(0.7835,0.2542,0.0723),.55*smoothstep(1.2,1.62,p.y));r=.15;
   vec2 q=vec2(a*.86,p.y-.82);float wv=.035*sin(atan(q.x,q.y)*7.0+1.0);float f=ov(q,vec2(0.0),vec2(.46+wv,.52+wv));
   if(p.z>0.0&&p.y<1.5){c=mix(c,vec3(0.9047,0.7157,0.4233),st(f-.05));c=mix(c,vec3(0.7454,0.4793,0.1878),st(f));
     vec2 g=q/.155;float row=floor(g.y*1.15);vec2 k=vec2(fract(g.x+mod(row,2.0)*.5)-.5,fract(g.y*1.15)-.5);float s=ov(k,vec2(0.0),vec2(.44,.5));vec3 sc=mix(vec3(0.2051,0.0048,0.0160),vec3(0.6867,0.0212,0.0452),smoothstep(.45,-.35,k.y+.3*k.x));sc=mix(sc,vec3(1.0000,0.4508,0.3813),st(length(k-vec2(-.14,.18))-.09));c=mix(c,sc,st(s)*st(f+.02));}
   if(p.y>1.56){c=mix(vec3(0.4851,0.0513,0.0284),vec3(0.8148,0.4678,0.1022),smoothstep(1.6,1.98,p.y));if(length(p.xz)<.2)c=vec3(0.1946,0.0685,0.0232);r=.3;}
   c=mix(c,vec3(0.8148,0.4678,0.1022),st(abs(p.y-1.6)-.014)*step(1.57,p.y));if(inner>.5){c=vec3(0.7605,0.4793,0.2918);r=.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.6939,0.3278,0.1878)
