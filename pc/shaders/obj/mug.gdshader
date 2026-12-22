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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float a=atan(p.x,p.z);float l=.62+.10*sin(a*3.0+1.0)+.13*ns(vec3(a*3.2,0.0,2.0))-.16*pow(max(0.0,sin(a*4.5+.6)),6.0);
   vec3 raw=vec3(0.6240,0.4233,0.2307)*(.92+.16*ns(p*9.0));raw=mix(raw,vec3(0.2016,0.0931,0.0395),speck(p,34.0)*.8);
   vec3 gl=mix(vec3(0.0497,0.1441,0.1022),vec3(0.1590,0.3231,0.2016),smoothstep(l,1.75,p.y)*.8+.25*ns(p*3.0));gl=mix(gl,vec3(0.8148,0.6795,0.4342),smoothstep(1.6,1.69,p.y));
   float g=st(l-p.y);c=mix(raw,gl,g);r=mix(.85,.2,g);c=mix(c,vec3(0.8796,0.7605,0.5520),inner);if(inner>.5){r=.25;c=mix(c,vec3(0.4851,0.2542,0.1022),speck(p,30.0)*.5);}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.6867,0.5089,0.3095)
