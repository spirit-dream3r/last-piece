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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float az=abs(p.z);vec3 bl=vec3(0.0742,0.2122,0.3419),cr=vec3(0.9301,0.8228,0.6308),dk=vec3(0.0194,0.0343,0.0497);c=mix(vec3(0.0467,0.1384,0.2270),vec3(0.1746,0.3763,0.4969),smoothstep(.3,1.5,p.y+.25*ns(p*3.0)));r=.2;float by=p.y-.5-.10*p.x*step(0.0,p.x)+.22*smoothstep(-.3,-1.1,p.x)*0.0-.02*sin(p.x*4.0);
   bool fin=az>.74-.0*p.x&&p.y<.62&&length(vec2((p.x-.14)/.98,p.z/.74))>1.02;if(p.x>-.86&&!fin){c=mix(c,cr,st(by));c=mix(c,vec3(0.6514,0.5210,0.3467),st(abs(fract(p.y*13.0)-.5)-.09)*st(by+.05)*step(-.55,p.x));}
   float s=1e3;for(int i=0;i<7;i++){float t=float(i);vec2 d=vec2(-.5+.18*t,1.02+.10*sin(t*2.4)+.12*sin(t*.55));s=min(s,length(vec2(p.x-d.x,p.y-d.y-.12))-.028-.012*sin(t*5.0));}if(p.y>.85&&p.x>-.75&&p.x<.8)c=mix(c,vec3(0.5210,0.7231,0.7454),st(s));
   if(p.x>.4&&p.y<1.2){vec3 q=vec3(p.xy,az);c=mix(c,dk,st(length(q-vec3(.82,.84,.52))-.075));c=mix(c,vec3(1.0),st(length(q-vec3(.87,.88,.53))-.026));c=mix(c,vec3(0.8632,0.3372,0.2623),.65*smoothstep(.12,.03,length(q-vec3(.8,.62,.58))));c=mix(c,dk,st(max(abs(length(vec2(p.x-.98,p.y-.73))-.12)-.010,p.y-.70))*step(p.x,1.1)*step(.2,az));}
   if(p.y>1.38&&p.x>-.3&&p.x<.75){c=mix(vec3(0.2747,0.6240,0.6867),vec3(0.7758,0.9131,0.8879),smoothstep(1.45,1.85,p.y));r=.12;}if(p.x<-.85&&p.y>1.36)c=mix(c,vec3(0.0423,0.1274,0.2159),.6);if(inner>.5){c=vec3(0.4851,0.5520,0.5271);r=.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.5841,0.6308,0.6038)
