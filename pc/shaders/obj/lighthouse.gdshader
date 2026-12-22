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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){float a=atan(p.x,p.z),R=length(p.xz);vec3 w=vec3(0.9387,0.8388,0.6584),rd=vec3(0.4851,0.0578,0.0423),gr=vec3(0.2664,0.2307,0.1878),bl=vec3(0.0762,0.1590,0.2086);r=.4;vec2 h=vec2(p.x-.56,p.z-.26);bool hut=abs(h.x)<.33&&abs(h.y)<.28&&p.y>.3&&p.y<.92&&p.x>.34&&R>.44;
     if(hut){if(p.y>.5&&abs(h.x)*.76+(p.y-.86)*.65>-.05){c=mix(vec3(0.0723,0.1441,0.1878),vec3(0.1529,0.2664,0.3095),step(.5,fract(p.y*14.0)));}else{c=w;if(h.y>.17){float d=max(abs(h.x)-.07,abs(p.y-.44)-.075);c=mix(c,vec3(0.1946,0.0685,0.0296),st(d-.02));if(d<0.0){c=vec3(1.0000,0.6939,0.2747);e=vec3(1.0,.45,.12)*.5;}}}}
     else if(p.y>1.94){c=rd;r=.25;if(p.y>2.17)c=vec3(0.7835,0.4342,0.0802);}
     else if(p.y>1.6&&R<.3){c=vec3(1.0000,0.7682,0.3515);float s=abs(fract(a/TAU*8.0)-.5);e=vec3(1.0,.58,.18)*1.1;if(s>.45||p.y<1.64||p.y>1.9){c=vec3(0.1022,0.0513,0.0395);e=vec3(0.0);}}
     else if(p.y>1.48){c=vec3(0.1022,0.0513,0.0395);if(p.y<1.6)c=w;r=.45;}
     else if(R<.56-.1*p.y+.03&&p.y>.3){float s=step(.5,fract((p.y-.02)*1.9));c=mix(w,rd,s);c*=.96+.06*ns(p*18.0);r=.3;vec2 q=vec2(a*.45,p.y);if(p.z>0.0){float d=max(abs(q.x)-.1,max(.3-q.y,q.y-.66));d=min(d,length(q-vec2(0.0,.66))-.1);c=mix(c,vec3(0.8963,0.7157,0.4233),st(d-.025));c=mix(c,vec3(0.1119,0.2122,0.2384),st(d));c=mix(c,vec3(0.7991,0.4564,0.0762),st(length(q-vec2(.055,.52))-.016));}
       float d2=length(vec2(p.x,p.y-1.14)*vec2(1.0,.8))-.062;if(p.z>0.0){c=mix(c,vec3(0.1022,0.0513,0.0395),st(d2-.02));if(d2<0.0){c=vec3(1.0000,0.6939,0.2747);e=vec3(1.0,.45,.12)*.5;}}}
     else{c=mix(gr,vec3(0.1144,0.0976,0.0844),ns(p*7.0));c=mix(c,vec3(0.2122,0.2831,0.1170),smoothstep(.25,.4,p.y+.18*ns(p*5.0)));c=mix(c,vec3(0.7084,0.7913,0.7305),st(p.y-.075-.045*ns(vec3(a*7.0,1.0,2.0))));c=mix(c,bl,st(p.y-.035-.02*ns(vec3(a*9.0,3.0,2.0))));r=.65;}
     if(inner>.5){c=vec3(0.7157,0.5333,0.3231);r=.85;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.7758,0.5972,0.3813)
