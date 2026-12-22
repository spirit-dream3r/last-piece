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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float az=abs(p.z);vec2 q=vec2(p.x+.14,p.y-.96);float R=length(q),k=log(max(R,.07))*10.2-atan(q.y,q.x);bool sh=length(vec3(q/vec2(.86,.84),p.z/.52))<1.02&&!(p.y<.3&&az<.24);
     c=mix(vec3(0.8148,0.6240,0.3325),vec3(0.6939,0.4452,0.1946),ns(p*4.0));r=.3;c=mix(c,vec3(0.4851,0.2542,0.0976),st(abs(fract(p.x*9.0)-.5)-.10)*step(p.y,.12));
     if(sh){float v=.5+.5*cos(k);c=mix(vec3(0.1981,0.0437,0.0844),vec3(0.6939,0.1845,0.1946),smoothstep(.0,.9,v));c=mix(c,vec3(0.9047,0.5457,0.2542),smoothstep(.82,.97,v)*.8);float tu=floor((k+3.14159)/TAU);c=mix(c,vec3(0.9473,0.7913,0.5520),st(length(vec2(fract(atan(q.y,q.x)/TAU*14.0+.5*tu)-.5,(fract((k+3.14159)/TAU)-.5)*1.2))-.13)*step(.2,R));r=.16;}
     if(p.x>.9&&p.y>1.3){c=mix(c,vec3(0.0252,0.0116,0.0103),st(length(p-vec3(1.16,1.41,sign(p.z)*.22))-.062));c=mix(c,vec3(1.0),st(length(p-vec3(1.185,1.45,sign(p.z)*.235))-.02));}
     if(p.x>.9&&p.y<1.05&&p.y>.7){c=mix(c,vec3(0.8070,0.2789,0.1946),.7*smoothstep(.1,.03,length(p-vec3(1.13,.88,sign(p.z)*.17))));float m=length(vec2(p.y-.9,p.z))-.09;c=mix(c,vec3(0.1946,0.0513,0.0296),st(max(abs(m)-.010,p.y-.86))*step(1.1,p.x));}if(inner>.5){c=vec3(0.7157,0.5089,0.2747);r=.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.7454,0.5271,0.3050)
