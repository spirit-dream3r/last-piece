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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float a=atan(p.x,p.z),R=length(p.xz);bool pt=p.y<.9&&(p.y<.62||R>.62);r=.45;
     if(pt){c=vec3(0.5841,0.1620,0.0648)*(.92+.14*ns(p*8.0));vec3 w=vec3(0.9387,0.7913,0.5647);float z=abs(fract(a/TAU*12.0)-.5)*.2;c=mix(c,w,st(abs(p.y-.3-z)-.022));c=mix(c,vec3(0.1946,0.0437,0.0232),st(abs(p.y-.2-z)-.012));c=mix(c,w,st(length(vec2((fract(a/TAU*12.0+.5)-.5)*.32,p.y-.5))-.03));if(p.y>.66)c=mix(c,w,st(abs(p.y-.76)-.03));r=.7;}
     else if(p.y>1.96&&R<.34){c=mix(vec3(0.8963,0.5333,0.0762),vec3(0.7835,0.1683,0.2086),smoothstep(.06,.12,R));c=mix(c,vec3(0.9301,0.4342,0.4072),smoothstep(.17,.28,R));}
     else{c=mix(vec3(0.0782,0.1946,0.0723),vec3(0.2664,0.4342,0.1651),.5+.5*cos(a*11.0));if(p.x>.64)c=mix(vec3(0.1144,0.2542,0.0908),vec3(0.2664,0.4342,0.1651),ns(p*7.0));float s=fract(a/TAU*11.0+.0);vec2 q=vec2((s>.5?s-1.0:s)*TAU/11.0*max(R,.2),(fract(p.y*7.0)-.5)/7.0);c=mix(c,vec3(0.9647,0.8963,0.6867),st(min(abs(q.x)-.004+abs(q.y)*.25,max(length(q)-.016,-1.0))+.0)*.0+st(length(q)-.02));c=mix(c,vec3(0.9647,0.8963,0.6867),st(max(length(q)-.05,min(abs(abs(q.x)-abs(q.y)),9.0)-.004)));}
     if(inner>.5){c=vec3(0.4851,0.2423,0.1070);r=.85;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.6240,0.2747,0.1221)
