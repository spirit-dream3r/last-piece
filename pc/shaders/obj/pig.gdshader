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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){c=mix(vec3(0.8469,0.3813,0.3231),vec3(0.9131,0.5395,0.4233),smoothstep(.2,1.5,p.y));r=.2;float z=abs(p.z);
     c=mix(c,vec3(0.6939,0.1845,0.1590),st(length(vec2(p.y-.98,p.z))-.215)*smoothstep(1.17,1.2,p.x)*.75);c=mix(c,vec3(0.2016,0.0423,0.0369),st(ov(vec2(p.y,z),vec2(.98,.075),vec2(.065,.035)))*step(1.2,p.x));
     if(p.x>.6){float ey=length(p-vec3(.96,1.17,sign(p.z)*.27))-.075;c=mix(c,vec3(0.0331,0.0144,0.0130),st(ey));c=mix(c,vec3(1.0),st(length(p-vec3(1.0,1.21,sign(p.z)*.25))-.027));
      c=mix(c,vec3(0.7454,0.1413,0.1144),.6*smoothstep(.17,.03,length(p-vec3(.88,.92,sign(p.z)*.42))));}
     float a=atan(p.y-.86,p.x);vec2 q=vec2(p.x+.25,p.y-.9);float an=atan(q.x,q.y);if(z>.4&&p.x<.4){float f=length(q)-.2*(.75+.25*cos(an*5.0));c=mix(c,vec3(0.9647,0.8550,0.6514),st(f));c=mix(c,vec3(0.7991,0.3916,0.0482),st(length(q)-.06));}
     c=mix(c,vec3(0.5841,0.1470,0.1329),st(p.y-.09));if(inner>.5){c=vec3(0.8070,0.4735,0.3613);r=.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.8714,0.5841,0.4342)
