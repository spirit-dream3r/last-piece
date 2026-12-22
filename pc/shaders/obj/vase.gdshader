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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e_){float a=atan(p.x,p.z);c=mix(vec3(0.7913,0.4508,0.3231),vec3(0.6654,0.2747,0.1878),smoothstep(.0,2.2,p.y));r=.55;
     float k=a/TAU*9.0,id=floor(k),R=max(.3,length(p.xz));vec2 q=vec2((fract(k)-.5)*TAU/9.0*R,p.y);float hh=.95+.38*fract(sin(id*12.9+3.0)*43.7);q.x+=.035*sin(q.y*5.0+id*2.0);
     vec3 lf=vec3(0.1144,0.1714,0.0802);float e=max(abs(q.x)-.011,max(.14-q.y,q.y-hh));
     for(int i=0;i<4;i++){float y=.3+.17*float(i),s=mod(float(i),2.0)<.5?1.0:-1.0;vec2 v=rt(q-vec2(0.0,y),s*.8);e=min(e,ov(v,vec2(0.0,.09),vec2(.03,.085)));}
     c=mix(c,lf,st(e));vec2 f=q-vec2(0.0,hh+.04);float an=atan(f.x,f.y),pt=length(f)-.082*(.72+.28*cos(an*6.0));
     vec3 fc=mod(id,3.0)<.5?vec3(0.9647,0.8550,0.6514):mod(id,3.0)<1.5?vec3(0.3916,0.0529,0.0452):vec3(0.8550,0.4342,0.0782);c=mix(c,fc,st(pt));c=mix(c,vec3(0.2542,0.0685,0.0232),st(length(f)-.026));
     c=mix(c,vec3(0.9647,0.8550,0.6514),st(abs(p.y-1.62)-.014)+st(abs(p.y-1.70)-.008));c=mix(c,vec3(0.3916,0.0529,0.0452),st(.09-(2.2-p.y))*0.0+st(2.13-p.y));c*=.95+.1*ns(p*14.0);
     if(inner>.5){c=vec3(0.5841,0.2159,0.1144);r=.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.6939,0.3325,0.1878)
