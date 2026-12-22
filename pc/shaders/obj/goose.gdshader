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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float az=abs(p.z);vec3 w=vec3(0.9647,0.8963,0.7682),or=vec3(0.8070,0.2502,0.0423),rd=vec3(0.4793,0.0513,0.0423),cr=vec3(0.9216,0.7454,0.4793);c=mix(w,vec3(0.7913,0.6939,0.5520),.7*smoothstep(.6,.1,p.y)+.15*ns(p*5.0));r=.26;
   vec2 q=vec2(p.x+.28,p.y-.74);float wg=ov(q,vec2(0.0),vec2(.66,.36));if(az>.4&&p.x<.45){c=mix(c,vec3(0.6240,0.5457,0.4564),st(wg));float s=fract((q.x+q.y*.5)*6.0);c=mix(c,vec3(0.3372,0.2789,0.2307),st(abs(length(vec2(s-.5,fract(q.y*5.0)-.9))-.42)-.05)*st(wg+.03)*step(q.x,.25));}
   if(p.x<-1.02)c=mix(c,vec3(0.6240,0.5457,0.4564),.8);
   float sc=abs(p.y-1.34);bool tl=p.x>.8&&p.y<1.34&&p.y>.78&&p.z>.06&&length(vec2(p.x-.92,p.z-.2))<.2&&p.x>.78+.0*p.y;if((sc<.1&&p.x>.38)||tl){c=mix(rd,cr,st(abs(fract((tl?p.y*7.0:atan(p.z,p.x-.71)/TAU*14.0))-.5)-.13));if(tl&&p.y<.86)c=cr;r=.75;}
   if(p.x>.98&&p.y>1.66&&p.y<1.96){c=mix(or,vec3(0.5841,0.1301,0.0232),st(abs(p.y-1.8+.02*sin(p.x*9.0))-.008)*step(.06,az));c=mix(c,vec3(0.1529,0.0343,0.0144),st(length(vec2(p.x-1.17,az-.07))-.016)*step(1.82,p.y));}
   if(p.y>1.7&&p.x<1.0){float ey=length(p-vec3(.86,1.96,sign(p.z)*.2))-.062;c=mix(c,vec3(0.0252,0.0116,0.0103),st(ey));c=mix(c,vec3(1.0),st(length(p-vec3(.89,1.99,sign(p.z)*.235))-.022));c=mix(c,vec3(0.8714,0.3763,0.2623),.6*smoothstep(.12,.03,length(p-vec3(.8,1.84,sign(p.z)*.22))));}
   if(p.y<.14&&p.x>-.24&&az<.47)c=mix(or,vec3(0.5841,0.1301,0.0232),st(abs(fract(az*12.0)-.5)-.06)*step(.2,p.x));if(inner>.5){c=vec3(0.7682,0.6240,0.4233);r=.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.8228,0.6939,0.5089)
