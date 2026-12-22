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

void paint(vec3 p,vec3 n,float inner,inout vec3 c,inout float r,inout vec3 e){vec3 w=vec3(0.9047,0.7605,0.5457);c=w*(.94+.1*ns(p*7.0));r=.6;float ax=abs(p.x);float roof=step(.84,p.y)*step(1.6-p.y*1.0,ax*1.037+.0)*step(.02,n.y);
     bool rf=p.y>.84&&(ax*.72+(p.y-1.72)*.694)>-.06&&!(p.x>.22&&p.x<.5&&p.z<-.04&&p.z>-.32&&p.y>1.5-.0*p.x&&n.y<.6);
     float sl=ax*.694-p.y*.72;float row=floor(sl*9.0);vec2 q=vec2(fract(p.z*6.0+mod(row,2.0)*.5)-.5,fract(sl*9.0));float sc=length(vec2(q.x*1.2,q.y-.1));
     if(rf){c=mix(vec3(0.2705,0.0497,0.0296),vec3(0.5395,0.1329,0.0648),hs(vec3(row,floor(p.z*6.0+mod(row,2.0)*.5),1.0)));c*=1.0-.45*smoothstep(.55,.72,sc)*step(.05,n.y);r=.5;if(abs(p.z)>.66)c=vec3(0.9647,0.8714,0.7157);}
     else if(p.y>1.3&&p.x>.2)c=vec3(0.3916,0.1022,0.0545)*(.8+.3*step(.12,fract(p.y*11.0)));
     else if(p.z>.5){vec2 f=p.xy;float dr=max(abs(f.x)-.15,max(-f.y,f.y-.5));float da=min(dr,length(f-vec2(0.0,.5))-.15);c=mix(c,vec3(0.1529,0.2542,0.1470),st(da));c=mix(c,vec3(0.0742,0.1329,0.0802),st(abs(da+.03)-.008));c=mix(c,vec3(0.7991,0.4564,0.0762),st(length(f-vec2(.08,.32))-.022));
       float wn=max(abs(ax-.4)-.17,abs(f.y-.62)-.21);c=mix(c,vec3(0.2705,0.0685,0.0343),st(wn));vec2 fl=vec2(ax-.4,f.y-.4);c=mix(c,vec3(0.1119,0.2051,0.0931),st(max(abs(fl.x)-.17,abs(fl.y)-.05)));c=mix(c,vec3(0.6724,0.1170,0.1022),st(length(vec2(fract(fl.x*12.0)-.5,fl.y*12.0-.2))-.28)*step(abs(fl.x),.17));
       c=mix(c,vec3(0.2705,0.0685,0.0343),st(abs(length(f-vec2(0.0,1.22))-.14)-.025));}
     else if(abs(p.x)>.6){float wn=max(abs(p.z)-.18,abs(p.y-.66)-.19);c=mix(c,vec3(0.2705,0.0685,0.0343),st(wn));}
     if(p.y<.08)c=vec3(0.4851,0.3050,0.1683);if(inner>.5){c=vec3(1.0000,0.6514,0.2542);r=.9;c=vec3(.8,.4,.1);e=vec3(1.0,.42,.09)*.8;}}
#include "res://shaders/object.gdshaderinc"
// clay vec3(0.7913,0.5711,0.3372)
