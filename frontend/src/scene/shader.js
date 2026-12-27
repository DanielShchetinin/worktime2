// Blends two photographs of the same view, moves the water, places the sun or the moon.
// A, B: photographs; K: mask (red = sky, green = sea, blue = night lights).
export const VERTEX = "attribute vec2 a;void main(){gl_Position=vec4(a,0,1);}";

export const FRAGMENT = `
precision highp float;
uniform vec2 R,V,S;uniform vec4 P;uniform float T,N,M,HY,SA,X,DAY;uniform vec3 cL;uniform sampler2D A,B,K;
float h2(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+1.),f.x),f.y);}
void main(){
  vec2 q=vec2(gl_FragCoord.x,R.y-gl_FragCoord.y)*V.x/R.x,o=vec2(V.x*.5,HY);
  vec2 u=(o+(q-o)/(1.012+.012*sin(T*.07))-P.xy)/P.zw;           /* very slow camera breathing */
  u.y=u.y>1.?2.-u.y:max(u.y,0.);
  vec3 k=texture2D(K,u).rgb;float sky=k.r,sea=k.g;
  float d=clamp((q.y-HY)/(V.y-HY),0.,1.),z=1./(d+.035);
  vec2 w=vec2((q.x-o.x)*z*.02,z*2.2);                            /* water in perspective */
  vec2 sw=vec2(ns(w*vec2(1.,2.4)+vec2(T*.12,T*.5)),ns(w*vec2(1.3,3.)+vec2(-T*.16,T*.42)))-.5;
  vec2 v=u+sw*vec2(.010,.0065)*sea*smoothstep(0.,.35,d);
  vec3 c=mix(texture2D(A,v).rgb,texture2D(B,v).rgb,X);
  float up=clamp((HY-q.y)/HY,0.,1.);
  float lf=sky*smoothstep(.12,.75,up);c=mix(c,vec3(.93,.97,1.),max(DAY,0.)*lf);c*=1.+min(DAY,0.)*lf;  /* lighter sky under dark text, deeper sky under white text */
  vec2 g=floor(q/2.6);float st=h2(g);
  c+=vec3(.86,.9,1.)*step(.9945,st)*sky*smoothstep(.1,.55,up)*smoothstep(.8,1.05,N)*(.55+.45*sin(T*1.1+st*90.))*(1.-smoothstep(.2,1.35,length(q-(g+.5)*2.6)));
  float el=sqrt(clamp((HY-S.y)/85.,0.,1.)),ds=length(q-S);
  vec3 oc=mix(cL,vec3(.66,.74,1.)*.62,M);
  vec3 gl=oc*SA*(exp(-ds/mix(30.,17.,el))*.62+exp(-ds/88.)*mix(.24,.2,el));
  c=1.-(1.-c)*(1.-min(gl*mix(.4,1.,sky),1.));
  float r=mix(mix(17.,12.,el),11.5,M),edge=mix(mix(1.6,6.,el),.9,M);
  vec2 mo=(q-S)/r;float seas=.55*exp(-dot(mo-vec2(-.3,-.28),mo-vec2(-.3,-.28))*7.)+.45*exp(-dot(mo-vec2(.28,-.08),mo-vec2(.28,-.08))*9.)+.4*exp(-dot(mo-vec2(-.12,.34),mo-vec2(-.12,.34))*11.);
  vec3 disc=mix(mix(vec3(1.,.95,.8),vec3(1.,1.,.985),el),vec3(.97,.96,.93)*(1.-.34*seas)*(1.-.3*pow(min(ds/r,1.),3.)),M);
  c+=(1.-c)*exp(-ds/mix(13.,9.,el))*.75*SA*sky*(1.-M);
  c=mix(c,disc,smoothstep(r+edge,r-edge,ds)*SA*sky);
  float sp=ns(vec2((q.x-o.x)*z*.055+T*.25,z*17.+T*.9))*.62+ns(vec2((q.x-o.x)*z*.13-T*.4,z*31.-T*1.2))*.38;
  float wide=exp(-pow((q.x-S.x)/(9.+d*105.),2.));
  c+=oc*(c*.7+.3)*SA*sea*wide*smoothstep(.46,.8,sp)*mix(1.5,.62,el)*mix(1.,.8,M)*smoothstep(0.,.03,d);  /* path of light on the water */
  c+=c*k.b*N*.75*(ns(vec2(u.x*34.,u.y*76.-T*1.15))-.42);          /* traffic and street lights */
  gl_FragColor=vec4(c+(h2(gl_FragCoord.xy+fract(T))-.5)/255.,1.);
}
`;
