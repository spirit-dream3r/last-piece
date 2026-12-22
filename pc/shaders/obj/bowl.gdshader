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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){vec3 w=vec3(0.9301,0.8388,0.6939),b=vec3(0.0331,0.0887,0.2623),t=vec3(0.5841,0.1590,0.0685);c=w;r=.16;float a=atan(p.x,p.z);float R=length(p.xz);
   if(inner<.5){float s=fract(a/TAU*10.0)-.5;vec2 q=vec2(s*(.63*R+.08),p.y-.58);
     float pet=min(min(ov(q,vec2(0.0,.10),vec2(.045,.11)),ov(rt(q,.8),vec2(0.0,.12),vec2(.04,.1))),ov(rt(q,-.8),vec2(0.0,.12),vec2(.04,.1)));
     c=mix(c,b,st(pet));c=mix(c,t,st(length(q-vec2(0.0,-.02))-.045));
     c=mix(c,b,st(abs(p.y-.93)-.022));c=mix(c,b,st(abs(p.y-.33+.03*cos(a*20.0))-.018));c=mix(c,b,st(p.y-.1));}
   else{float s=fract(a/TAU*8.0)-.5;vec2 q=vec2(s*R*.78,R-.26);c=mix(c,b,st(ov(q,vec2(0.0),vec2(.07,.15))));c=mix(c,t,st(R-.08));c=mix(c,b,st(abs(p.y-.92)-.02));c=mix(c,b,st(abs(p.y-.82+.025*cos(a*24.0))-.012));}
   c=mix(c,vec3(0.5841,0.3095,0.0497),st(1.015-p.y));}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.8963,0.7913,0.6445)
