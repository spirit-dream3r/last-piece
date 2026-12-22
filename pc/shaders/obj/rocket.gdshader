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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float a=atan(p.x,p.z),R=length(p.xz);vec3 cr=vec3(0.9387,0.8388,0.6445),rd=vec3(0.5395,0.0595,0.0423),bs=vec3(0.7084,0.3663,0.0630),bl=vec3(0.0497,0.1590,0.2623);r=.2;float f=length(vec2(p.x,p.y-1.24));float by=R-(.52-.0*p.y);
     if(p.y<.33&&(R>.3||p.y<.2)&&!(R>.68&&p.y>.13&&abs(sin((a-1.0472)*1.5))<.14)){c=mix(vec3(0.9301,0.8228,0.6445),vec3(0.8632,0.5457,0.2831),smoothstep(.75,.3,R)+.25*ns(p*6.0));e=vec3(1.0,.42,.1)*.30*smoothstep(.6,.25,R);r=.8;}
     else if(p.y<.5&&R<.31){c=vec3(0.1441,0.1022,0.0844);r=.35;}
     else if(R>.545||(p.y<.62&&R>.44)){c=rd;c=mix(c,bs,st(abs(R-.72)-.018));}
     else{c=cr;c=mix(c,rd,st(1.66-p.y));c=mix(c,bs,st(abs(p.y-1.64)-.018));c=mix(c,bl,st(abs(p.y-.76)-.06));c=mix(c,bs,st(abs(abs(p.y-.76)-.075)-.010));float s=(fract(a/TAU*16.0)-.5)*TAU/16.0*R;c=mix(c,bs,st(length(vec2(s,p.y-1.55))-.02));
       if(p.z>0.0){c=mix(c,bs,st(f-.225));if(f<.145){c=mix(vec3(0.0168,0.0630,0.1119),vec3(0.2122,0.4564,0.5520),smoothstep(-.12,.14,p.y-1.24+p.x*.6));c=mix(c,vec3(1.0),st(length(vec2(p.x+.05,p.y-1.30))-.028));r=.08;}
         vec2 q=vec2(a*.5,p.y-.98);float an=atan(q.x,q.y),sr=.085*(.72+.28*cos(an*5.0));c=mix(c,rd,st(length(q)-sr));}}
     if(inner>.5){c=vec3(0.6724,0.5089,0.3140);r=.85;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.7157,0.5520,0.3712)
