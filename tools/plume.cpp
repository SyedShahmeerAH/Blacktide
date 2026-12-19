// Offline 3D density bake. No volumetric marching in the browser.
// g++ -O3 -ffast-math -fopenmp tools/plume.cpp -o output/bake && output/bake && node tools/encode.mjs
#include <algorithm>
#include <cmath>
#include <cstdio>
#include <random>
using namespace std;
constexpr int W=192, Z=100, COL=6, ROW=5;
unsigned char atlas[ROW*W][COL*W][4];
float noise[128][128][128];
inline float sat(float x){return clamp(x,0.f,1.f);}
inline float smooth(float x){x=sat(x);return x*x*(3-2*x);}
inline float mix(float a,float b,float f){return a+(b-a)*f;}
float field(float x,float y,float z){
 x+=512;y+=512;z+=512;
 int i=int(x)&127,j=int(y)&127,k=int(z)&127;
 float u=smooth(x-int(x)),v=smooth(y-int(y)),w=smooth(z-int(z));
 auto slice=[&](int z){
 auto interp=[&](int y){auto &a=noise[z][y];return mix(a[i],a[(i+1)&127],u);};
 return mix(interp(j),interp((j+1)&127),v);
 };
 return mix(slice(k),slice((k+1)&127),w);
}
float fbm(float x,float y,float z){
 float f=0,amp=.65;
 for(int i=0;i<6;i++){
 f+=amp*field(x,y,z);
 float u=1.68*y+1.21*z,v=-1.21*y+1.68*z;
 y=u;z=2.06*x+10;x=v;amp*=.54;
 }
 return f;
}
struct Lobe{float x,y,z,r;};
void draw(int frame){
 // Accelerate sampling around ignition, then follow the slower buoyant dust.
 float progress=frame/29.f,t=1.55f*progress*(.28f+.72f*progress);
 float expand=.25+.75*(1-exp(-12*t)),rise=t*.305;
 mt19937 rng(392);
 auto randf=[&](){return rng()/4294967296.f;};
 Lobe blobs[39];
 for(int i=0;i<39;i++){
 float a=i*2.4f,reach=randf(),len=.17+.37*reach;
 float h=(i<9?.45f+.46f*randf():.09f+.51f*randf());
 if(i>=24)len=.5f+.27f*reach; float m=len*sqrt(1-h*h);
 blobs[i]={cos(a)*m+.08f*t,h*len+rise*.21f,sin(a)*m,(i>=24?.061f:.1f)+.085f*randf()+.035f*t};
 }
 const int S=W*W;
 auto cloud=new float[Z*S](),heat=new float[Z*S]();
 // Camera looks into +z. The source is just above the ground in the lower third.
 for(int k=0;k<Z;k++)for(int j=0;j<W;j++)for(int i=0;i<W;i++){
 float x=((i+.5f)/96-1)/expand,y=((159-j)/96.f-rise)/expand,z=(k-50)*.02f/expand;
 if(fabs(x)>.91||fabs(z)>.86||y<-.61||y>.96)continue;
 float r=sqrt(x*x+y*y+z*z);
 float d=.324-r;
 for(auto &l:blobs){
 float u=x-l.x,v=y-l.y,w=z-l.z;
 d=max(d,l.r-sqrt(u*u+v*v+w*w));
 }
 if(d<-.23)continue;
 float a=x*5+7,b=y*5+8,c=z*5+20;
 float curl=field(a*.5,b*.5-t,c*.5);
 float f=fbm(a+.9*curl,b-1.6*t,c+.42*curl+.31*t);
 float wisps=fbm(a*1.74+29,b*1.74-t,c*1.74);
 float density=smooth((d+.21*f+.093*wisps+.068f)*7.f);
 if(density<.001)continue;
 int id=k*S+j*W+i;
 cloud[id]=density*(.40+.17*f)*smooth((1.68-t)*1.08);
 heat[id]=sat(1.43f-2.f*r-3.28f*t+.57f*f+.55f*wisps+.27f*curl);
 }
 for(int j=0;j<W;j++)for(int i=0;i<W;i++){
 float a=0,R=0,G=0,B=0;
 for(int k=0;k<Z&&a<.998;k++){
 int id=k*S+j*W+i;
 float f=cloud[id];
 if(f<=0)continue;
 float shadow=0;
 for(int h=1;h<=47&&i>=h&&j>=h*2&&k>=h/2;h+=2)
 shadow+=cloud[id-h-2*h*W-(h/2)*S];
 float light=expf(-shadow*.7f),up=1.f-j/192.f;
 float lum=21+19*up+126*light+22*t;
 float q=heat[id],alpha=f*(1-a);
 float fire=expf(-t*9.f);
 R+=alpha*(lum*1.03+min(400.f,650*q+120*fire));
 G+=alpha*(lum*.974+min(330.f,355*q*q+39*fire));
 B+=alpha*(lum*.916+min(264.f,251*q*q*q*q+5*fire));
 a+=alpha;
 }
 if(a<.005)continue;
 auto &pix=atlas[frame/COL*W+j][frame%COL*W+i];
 pix[0]=min(255.f,R/a);pix[1]=min(255.f,G/a);pix[2]=min(255.f,B/a);
 pix[3]=255*sat(a)*smooth((1.57f-t)*2.1f)*smooth(min({i,j,W-1-i,W-1-j})/13.f);
 }
 delete[] cloud;delete[] heat;
}
int main(){
 mt19937 rng(197);
 for(auto &q:noise)for(auto &row:q)for(auto &v:row)v=rng()/2147483648.f-1.f;
 #pragma omp parallel for schedule(dynamic)
 for(int i=0;i<COL*ROW;i++)draw(i);
 auto file=fopen("output/burst.rgba","wb");fwrite(atlas,1,sizeof atlas,file);fclose(file);
}
