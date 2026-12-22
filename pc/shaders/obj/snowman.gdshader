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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float a=atan(p.x,p.z),R=length(p.xz);vec3 w=vec3(0.9647,0.9216,0.8388),dk=vec3(0.0284,0.0176,0.0160),rd=vec3(0.4793,0.0513,0.0423),gr=vec3(0.1095,0.1946,0.0976);c=mix(vec3(0.6514,0.7231,0.7454),w,smoothstep(.0,.9,p.y+.4*ns(p*3.0)));r=.5;float X=p.x+.02+(p.y-1.8)*.14;
   bool ar=abs(p.x)>.72&&p.y>.8&&p.y<1.34&&abs(p.x)>.58+.0*p.y&&length(vec2(p.x/.84,(p.y-.62)/.7))>1.0;bool tail=p.x>.12&&p.y<1.06&&p.y>.42&&p.z>.42&&abs(p.x-.28-(1.04-p.y)*.22)<.14&&length(vec3(p.x/.82,(p.y-.62)/.68,p.z/.8))>1.04;
   if(p.y>1.73&&length(vec2(X,p.z))<.5&&(p.y>1.86||length(vec2(X,p.z))>.3)){c=mix(dk,vec3(0.0612,0.0382,0.0331),ns(p*9.0));r=.7;c=mix(c,rd,st(abs(p.y-1.9)-.05)*step(length(vec2(X,p.z)),.36));}
   else if(ar){c=mix(vec3(0.1470,0.0595,0.0296),vec3(0.2542,0.1070,0.0482),ns(p*14.0));r=.8;}
   else if((abs(p.y-1.1)<.13&&R>.4)||tail){float s=tail?p.y*6.0:a/TAU*18.0;c=mix(rd,vec3(0.8963,0.7157,0.4233),st(abs(fract(s)-.5)-.12));c=mix(c,gr,st(abs(fract(s+.5)-.5)-.05));c*=.86+.2*abs(sin(p.y*70.0));r=.9;}
   else if(p.z>.44&&length(vec2(p.x-.02,p.y-1.38))<.1&&p.z>.5){c=mix(vec3(0.8148,0.2232,0.0331),vec3(0.5841,0.1170,0.0232),.6*st(abs(fract(p.z*13.0)-.5)-.10));r=.45;}
   else if(p.z>0.0){float ax=abs(p.x);c=mix(c,dk,st(length(vec2(ax-.18,p.y-1.55))-.055));c=mix(c,vec3(1.0),st(length(vec2(ax-.165,p.y-1.57))-.015));for(int i=0;i<5;i++){float t=(float(i)-2.0)*.44;c=mix(c,dk,st(length(vec2(p.x-.21*sin(t),p.y-1.48+.21*cos(t)))-.024));}
     c=mix(c,vec3(0.8714,0.3515,0.2705),.6*smoothstep(.1,.03,length(vec2(ax-.31,p.y-1.4))));c=mix(c,dk,st(min(length(vec2(p.x,p.y-.84)),min(length(vec2(p.x,p.y-.6)),length(vec2(p.x,p.y-.36))))-.05));}
   if(inner>.5){c=vec3(0.6514,0.6724,0.6445);r=.85;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.7379,0.7682,0.7605)
