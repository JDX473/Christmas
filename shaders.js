const shared=`
uniform float time,age,turn,spread,heart,unit,aspect,scale,base,density;
const float TAU=6.2831853;
`
const snowVertex=shared+`
attribute vec3 tint,params;
varying vec3 col;
varying float kind;
mat2 spin(float a){return mat2(cos(a),sin(a),-sin(a),cos(a));}
void main(){
 float k=params.y,s=params.z,t=time;
 kind=k;
 float size=params.x, phase=s*TAU;
 float power=.78+.22*sin(t*(1.2+s*2.)+phase*12.);
 float intro=1.-smoothstep(.15+s*1.35,2.8+s*.95,age);
 float scatter=max(spread,intro);
 vec3 p=position;
 vec2 rand=fract(vec2(s*723.91,s*162.73));
 col=tint;
 if(k<3.){
  p.xz=spin(turn+intro*4.)*p.xz;
  float front=smoothstep(-.03,.16,p.z+.115*p.y);
  power*=.042+.958*front;
  p.y-=.082*p.z;
  if(k==0.)power*=density;
  if(k==2.)power*=.23+.95*pow(.5+.5*sin(phase*32.+t*2.),3.);
 }else if(k==3.){
  float u=fract(p.x+t*.013);
  float b=TAU*(1.56*u+.486)+.15*sin(turn)+.017*sin(u*47.);
  float rad=min(.535,.46*aspect/scale)-.24*u+p.z;
  p=vec3(rad*cos(b),.004+.92*u-.047*sin(b)+p.y+.013*sin(u*39.+step(.5,s)*3.14),rad*sin(b));
  p.y=max(.002,p.y);
  power*=smoothstep(2.5,3.2,age-u*1.32)*(1.-smoothstep(.81,1.,u));
  power*=.38+1.6*smoothstep(-.14,.035,p.z+abs(p.x)*.63);
 }else if(k>4.){
  float lift=smoothstep(.45,4.32,age);
  float pulse=sin(t*1.9);
  power*=(1.-spread)*(1.-heart);
  vec3 local=p;
  p=vec3(0.,mix((.5-base+.009*pulse)/scale,1.047,lift),0.);
  if(k<7.){
   float zoom=mix(2.18+.052*pulse,1.,lift);
   size*=zoom;
   power*=1.+.8*exp(-9.*(age-.39)*(age-.39))+1.1*exp(-15.*(age-4.45)*(age-4.45));
   if(k==5.){
    vec2 offset=local.xy;
    if(local.z==1.){
     // Travel outward without winding the arms tighter over time.
     float r=fract(s+t*.089);
     float angle=local.x+(2.34+.21*sin(.86*t))*pow(1.-r,3.45);
     angle+=local.y*(.08+.68*(1.-r));
     offset=vec2(sin(angle),cos(angle))*r;
     power*=smoothstep(0.,.2,r)*(1.-smoothstep(.49,.95,r));
     power*=1.48-.92*smoothstep(.02,.34,abs(local.y));
    }else if(local.z==2.){
     float f=fract(s+t*.18);
     offset*=.88+.48*f;
     power*=sin(TAU*.5*f)*.6;
    }
    offset+=.014*vec2(sin(t+phase),cos(t*1.3+phase));
    p.xy+=offset*.081*zoom;
    power*=.81+.33*sin(phase*97.+t*(1.+s*2.));
   }
  }
  if(k==7.){
   float f=clamp((age-4.5)/1.65,0.,1.);
   float angle=phase+t*.25;
   vec2 halo=vec2(sin(angle),.76*cos(angle))*(.108+.2*rand.x*rand.x);
   p.xy+=halo*(1.+smoothstep(0.,1.3,age)*2.)*(1.-lift);
   p.xy+=vec2(sin(phase),cos(phase))*rand.x*(1.-pow(1.-f,3.))*.48;
   p.y-=.28*f*f;
   power*=mix(.31*(1.-smoothstep(.3,1.45,age)),1.-smoothstep(.15,1.,f),smoothstep(4.38,4.6,age));
  }
 }
 p.xy=vec2(p.x*scale,p.y*scale+base);
 if(k<4.){
  vec2 space=spin(t*.058+intro*3.+spread*1.5+TAU*rand.y)*vec2(sqrt(rand.x),0.);
  p.xy=mix(p.xy,space*vec2(aspect,1.)*.81+vec2(0.,.51),scatter);
  power=mix(power,.29*smoothstep(.48,.94,s),scatter);
  power*=smoothstep(.18,1.22,age);
  float b=TAU*rand.y,d=rand.x<.65?1.-rand.x*.085:sqrt((rand.x-.65)/.35);
  float v=sin(b);
  vec2 shape=vec2(.265*v*v*v,.016*(13.*cos(b)-5.*cos(2.*b)-2.*cos(3.*b)-cos(4.*b)));
  p.xy=mix(p.xy,(shape*d+vec2((s-.5)*(1.-d)*.14,.03))*min(1.,aspect*1.46)*(1.+.026*sin(t*5.))+vec2(0.,.5),heart);
  col=mix(col,vec3(1.,.46,.095),heart);
  power=mix(power,.07*power+.012,heart);
 }
 if(k==4.){
  p.xy=vec2((position.x+.018*sin(phase+t*.27))*aspect,fract(position.y-t*(.004+s*.024)));
  power*=.6;
 }
 gl_Position=vec4(p.x*2./aspect,p.y*2.-1.,0.,1.);
 float width=size*unit*(k==4.?1.:scale);
 gl_PointSize=max(1.15,width);
 col*=power*min(1.,width*.92);
}`
const snowFragment=`
varying vec3 col;
varying float kind;
void main(){
 vec2 q=gl_PointCoord*2.-1.;
 float d=length(q);
 if(d>1.)discard;
 float f=exp(-4.5*d*d);
 if(kind==2.||kind==6.){
  vec2 a=abs(q);
  float beam=exp(-min(a.x,a.y)*90.)+.46*exp(-abs(a.x-a.y)*92.);
  f=(beam+exp(-13.*d)*1.6+3.*exp(-390.*d*d))*pow(1.-d,2.);
 }
 gl_FragColor=vec4(col*f,1.);
}`
const quadVertex=`
varying vec2 st;
void main(){st=uv;gl_Position=vec4(position.xy,0.,1.);}
`
const finish=shared+`
varying vec2 st;
uniform sampler2D layer;
float noise(vec2 v){
 vec3 p=fract(v.xyx*vec3(.1031,.103,.0973));
 p+=dot(p,p.yzx+33.33);
 return fract((p.x+p.y)*p.z);
}
vec3 lightAt(vec2 p){
 return texture2D(layer,p).rgb+.52*texture2D(layer,p,2.1).rgb+
 .42*texture2D(layer,p,3.8).rgb+.22*texture2D(layer,p,5.5).rgb;
}
void main(){
 vec2 p=st;
 float y=base-p.y;
 vec3 c=lightAt(p);
 if(y>0.){
  float wave=st.y*unit+.65*sin(st.x*aspect*83.+time*1.3);
  vec2 cell=vec2(st.x*aspect*157.+wave,wave);
  float n=mix(noise(floor(cell)),noise(floor(cell)+vec2(1.,0.)),smoothstep(.0,1.,fract(cell.x)));
  float ripple=sin(770.*y+sin(st.x*aspect*52.+time)*1.75+time*1.3);
  p.y=base+.025+y*.97+(n-.5)*.09+.017*ripple;
  p.x+=(n-.5)*(.012+.15*y)/aspect;
  // Use fixed mip levels so water distortion doesn't smear the entire horizon.
  vec3 reflected=texture2DLodEXT(layer,p,1.2).rgb+.8*texture2DLodEXT(layer,p,3.5).rgb;
  vec3 mirror=reflected*(.23+1.6*pow(n,4.)+.15*ripple)*exp(-10.*y);
  c+=mirror*smoothstep(0.,.009,y)*(1.-max(heart,spread))*smoothstep(1.8,3.9,age);
 }
 c*=.86;
 vec3 mapped=clamp((c*(2.51*c+.03))/(c*(2.43*c+.59)+.14),0.,1.);
 mapped=pow(mapped,vec3(.56));
 gl_FragColor=vec4(mapped,max(max(mapped.r,mapped.g),mapped.b));
}`
