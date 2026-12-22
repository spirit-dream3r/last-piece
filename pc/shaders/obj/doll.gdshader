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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float a=atan(p.x,p.z);float ax=abs(a);vec3 red=vec3(0.4678,0.0482,0.0369),cr=vec3(0.9473,0.8228,0.6308),gn=vec3(0.0908,0.1620,0.0762),yl=vec3(0.8388,0.4452,0.0802);r=.18;
     vec2 f=vec2(p.x,p.y-1.66);c=red;float dt=length(vec2((fract(a/TAU*14.0)-.5)*.24,(fract(p.y*5.0)-.5)*.2))-.028;if(p.y>1.32)c=mix(c,yl,st(dt));
     if(p.z>0.0){float fc=ov(f,vec2(0.0,0.0),vec2(.36,.34));c=mix(c,yl,st(fc-.045));c=mix(c,vec3(0.1441,0.0423,0.0160),st(fc));float sk=max(ov(f,vec2(0.0,-.02),vec2(.33,.3)),-ov(vec2(abs(f.x),f.y),vec2(.24,.3),vec2(.25,.2)));c=mix(c,vec3(0.9301,0.6939,0.4678),st(sk));
      float m=abs(f.x);c=mix(c,vec3(0.0423,0.0176,0.0144),st(ov(vec2(m,f.y),vec2(.13,.01),vec2(.032,.042))));c=mix(c,vec3(1.0),st(length(vec2(m-.122,f.y-.025))-.011));c=mix(c,vec3(0.1070,0.0331,0.0168),st(abs(length(vec2(m-.13,f.y+.03))-.12)-.01)*step(.06,f.y));
      c=mix(c,vec3(0.8148,0.2270,0.1590),.7*smoothstep(.085,.03,length(vec2(m-.2,f.y+.09))));c=mix(c,vec3(0.4678,0.0343,0.0423),st(ov(f,vec2(0.0,-.14),vec2(.05,.026))));
      if(p.y<1.32){vec2 q=vec2(p.x,p.y-.66);float ap=ov(q,vec2(0.0,-.02),vec2(.52,.6));c=mix(c,cr,st(ap-.03));c=mix(c,yl,st(ap));float an=atan(q.x,q.y),R=length(q);
       float lf=min(ov(rt(vec2(abs(q.x),q.y+.18),.9),vec2(0.0,.2),vec2(.06,.16)),ov(rt(vec2(abs(q.x),q.y-.1),1.5),vec2(0.0,.26),vec2(.05,.12)));c=mix(c,gn,st(lf));
       c=mix(c,red,st(R-.21*(.85+.15*cos(an*7.0))));c=mix(c,vec3(0.7454,0.1845,0.1441),st(R-.13*(.85+.15*cos(an*6.0+1.0))));c=mix(c,cr,st(R-.05));}}
     if(p.y<1.36&&p.y>1.22)c=mix(c,yl,st(abs(p.y-1.29)-.03));c=mix(c,gn,st(p.y-.2));c=mix(c,yl,st(abs(p.y-.21)-.02));if(inner>.5){c=vec3(0.6867,0.4342,0.1946);r=.85;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.7682,0.5210,0.2582)
