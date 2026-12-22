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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float a=atan(p.x,p.z),R=length(p.xz);r=.22;vec3 cr=vec3(0.9647,0.8388,0.6105);bool cp=p.y>.95&&n.y>-.25;
     if(cp){c=mix(vec3(0.3763,0.0319,0.0252),vec3(0.6445,0.0931,0.0482),smoothstep(.9,1.8,p.y)+.15*ns(p*5.0));float f=1e3;
       for(int i=0;i<16;i++){float t=float(i),y=1.0-1.05*(t+.4)/16.0,g=t*2.39996+.5;vec3 d=vec3(sin(g)*sqrt(max(0.0,1.0-y*y)),y,cos(g)*sqrt(max(0.0,1.0-y*y)));vec3 v=normalize(vec3(p.x,(p.y-1.0)*1.22,p.z));f=min(f,acos(clamp(dot(d,v),-1.0,1.0))-.1-.055*fract(t*.37));}c=mix(c,cr,st(f));}
     else if(R>.42&&p.y>.7){c=cr*(.72+.28*smoothstep(-.4,.4,sin(a*52.0)));e=vec3(1.0,.6,.25)*.12;r=.7;}
     else{c=mix(vec3(0.8148,0.6445,0.3916),cr,smoothstep(0.0,1.0,p.y));vec2 q=vec2(a*.45,p.y);if(p.z>0.0){float d=max(abs(q.x)-.11,max(-q.y,q.y-.3));d=min(d,length(q-vec2(0.0,.3))-.11);c=mix(c,vec3(0.1946,0.0685,0.0296),st(d));c=mix(c,vec3(0.3763,0.1441,0.0561),st(d+.025));c=mix(c,vec3(0.7991,0.4564,0.0762),st(length(q-vec2(.055,.22))-.016));float w=length(q-vec2(0.0,.62))-.075;c=mix(c,vec3(0.1946,0.0685,0.0296),st(w-.02));if(w<0.0){c=vec3(1.0000,0.6939,0.2747);e=vec3(1.0,.45,.12)*.5;}c=mix(c,vec3(0.1946,0.0685,0.0296),st(min(abs(q.x),abs(q.y-.62))-.009)*st(w));}}
     c=mix(c,vec3(0.2122,0.2831,0.1170),st(p.y-.05-.05*ns(vec3(a*6.0,1.0,1.0))));if(inner>.5){c=vec3(0.7913,0.5711,0.3005);r=.85;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.8388,0.6654,0.4233)
