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

void paint(vec3 p,vec3 n_,float inner,inout vec3 c,inout float r,inout vec3 e_){vec3 w=vec3(0.9647,0.8550,0.7084);float n=ns(p*4.0);c=mix(vec3(0.7682,0.3231,0.0762),vec3(0.8632,0.4564,0.1500),smoothstep(.1,1.2,p.y)+.2*n);r=.3;
     float sx=sin((p.x+.12*n)*13.0+p.y*1.5);if(p.x<.32)c=mix(c,vec3(0.4793,0.1301,0.0284),smoothstep(.35,.6,sx)*smoothstep(.3,.62,p.y));
     vec3 h=p-vec3(.62,1.05,.12);if(p.x>.18&&p.y>.72){float ax=abs(h.x);
      c=mix(c,vec3(0.4793,0.1301,0.0284),st(max(abs(ax-.10)-.028,.2-h.y))*step(h.y,.44)*step(.0,h.z));c=mix(c,vec3(0.4793,0.1301,0.0284),st(max(abs(h.y-.02+ax*.25)-.02,.34-ax))*step(-.1,h.z));
      if(h.z>.1){c=mix(c,w,st(ov(h.xy,vec2(0.0,-.15),vec2(.2,.15))));float e=length(vec2(ax-.2,h.y-.04))-.085;c=mix(c,vec3(0.0685,0.0232,0.0144),st(max(abs(e)-.014,h.y-.04)));
       c=mix(c,vec3(0.6584,0.1651,0.1441),st(ov(h.xy,vec2(0.0,-.065),vec2(.05,.034))));float mo=length(vec2(ax-.045,h.y+.13))-.045;c=mix(c,vec3(0.0685,0.0232,0.0144),st(max(abs(mo)-.009,h.y+.13)));
       c=mix(c,vec3(0.8070,0.2747,0.1878),.45*smoothstep(.1,.03,length(vec2(ax-.3,h.y+.1))));
       c=mix(c,w,st(sg(vec2(ax,h.y),vec2(.24,-.12),vec2(.42,-.09))-.006)*.8+st(sg(vec2(ax,h.y),vec2(.24,-.16),vec2(.41,-.19))-.006)*.8);
       c=mix(c,vec3(0.7835,0.3231,0.2462),st(ov(vec2(ax,h.y),vec2(.27,.42),vec2(.075,.16))));}}
     else if(p.z>.56&&p.y<.3&&p.x>.2)c=mix(c,w,.95);
     c=mix(c,w,st(ov(vec2(p.x,p.y),vec2(.62,.5),vec2(.3,.22)))*step(.3,p.z));if(inner>.5){c=vec3(0.8070,0.5583,0.3095);r=.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.8632,0.6514,0.4072)
