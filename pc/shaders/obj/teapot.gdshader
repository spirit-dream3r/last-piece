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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){vec3 q=p/0.86;q.x+=.12;vec3 cr=vec3(0.9216,0.7913,0.5776);c=mix(vec3(0.4793,0.0561,0.0423),vec3(0.3325,0.0319,0.0296),ns(p*2.0));r=.17;
     float body=step(length(q-vec3(0.0,.82,0.0)),1.02);float a=atan(q.x,q.z);float y=(q.y-.3)/.27;float row=floor(y);float R=length(q.xz);
     float cnt=row==1.0||row==2.0?12.0:9.0;float s=(fract(a/TAU*cnt+row*.5)-.5)*TAU/cnt*R;float dd=length(vec2(s,(fract(y)-.5)*.27))-.072;
     if(q.y<1.36&&q.y>.3&&body>.5)c=mix(c,cr,st(dd));
     c=mix(c,cr,st(abs(q.y-1.46)-.05)*step(R,.6));c=mix(c,cr,st(length(q-vec3(0.0,1.75,0.0))-.15));c=mix(c,cr,st(q.y-.13));c=mix(c,cr,st(1.27-q.y)*step(.9,q.x));if(inner>.5)c=cr;}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.8228,0.6445,0.4342)
