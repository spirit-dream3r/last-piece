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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float ax=abs(p.x);vec3 br=vec3(0.2542,0.1022,0.0482),cr=vec3(0.9216,0.7758,0.5520),oc=vec3(0.7605,0.3613,0.0497),dk=vec3(0.0704,0.0262,0.0160);r=.24;c=mix(br,vec3(0.3916,0.1746,0.0802),ns(p*3.0));
   float row=floor(p.y*7.0),s=fract(p.x*5.5+mod(row,2.0)*.5)-.5;vec2 k=vec2(s,fract(p.y*7.0));float sc=length(vec2(s*1.05,k.y-1.0))-.62;
   if(p.z>0.0){float bl=ov(p.xy,vec2(0.0,.72),vec2(.52,.66));c=mix(c,cr,st(bl));c=mix(c,vec3(0.5841,0.2747,0.1144),st(abs(sc)-.055)*st(bl+.03)*step(p.y,1.24));}
   if(ax>.72&&p.y<1.55){float w=fract(p.y*5.0+.25*sin(p.z*7.0));c=mix(vec3(0.1470,0.0529,0.0296),vec3(0.2831,0.1170,0.0497),st(abs(w-.5)-.28));}
   if(p.y>1.98&&ax>.3)c=mix(c,vec3(0.8148,0.4564,0.2747),st(ov(vec2(ax,p.y),vec2(.5,2.06),vec2(.06,.13)))*step(0.0,p.z));
   if(p.z>.38&&p.y>1.24){float R=length(vec2(ax-.27,p.y-1.55));float sp=abs(fract(atan(ax-.27,p.y-1.55)/TAU*18.0)-.5);c=mix(c,cr,st(R-.27));c=mix(c,vec3(0.6939,0.3916,0.1620),st(sp-.12)*st(R-.255)*st(.19-R));c=mix(c,oc,st(R-.185));c=mix(c,vec3(0.0252,0.0103,0.0091),st(R-.13));c=mix(c,vec3(1.0),st(length(vec2(ax-.225,p.y-1.61))-.036)+st(length(vec2(ax-.31,p.y-1.50))-.016));
     if(p.z>.6&&ax<.1&&p.y<1.52){c=oc;}}
   if(p.y<.17&&p.z>.4&&ax<.48){c=mix(oc,dk,st(abs(fract((ax-.27)*11.0+.5)-.5)-.07)*step(.6,p.z)*.6);}if(inner>.5){c=vec3(0.6867,0.4342,0.2462);r=.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.7157,0.4564,0.2542)
