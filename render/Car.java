import java.util.*;
/** Elektro-Kombi als implizite Form: Seitenriss, Grundriss und Querschnitt werden weich verschnitten und in ein Abstandsgitter gerechnet.
 *  Maße in Metern, Ursprung: Hinterachse, Fahrzeugmitte, Boden. Fugen, Scheiben und Leuchten entstehen erst beim Schattieren (scharf in jeder Auflösung). */
final class Car{
 static final double WB=2.971,R=.357,HALF=.931;
 /** Abstandsgitter mit weicher Abtastung */
 static final class Vol{int nx,ny,nz;double x0,y0,z0,c;float[] d;boolean mirror;
  Vol(double x0,double y0,double z0,double x1,double y1,double z1,double c){this.x0=x0;this.y0=y0;this.z0=z0;this.c=c;nx=(int)Math.ceil((x1-x0)/c)+1;ny=(int)Math.ceil((y1-y0)/c)+1;nz=(int)Math.ceil((z1-z0)/c)+1;d=new float[nx*ny*nz];}
  double at(double x,double y,double z){if(mirror)z=Math.abs(z);double a=(x-x0)/c,b=(y-y0)/c,e=(z-z0)/c;a=Math.max(0,Math.min(nx-1.001,a));b=Math.max(0,Math.min(ny-1.001,b));e=Math.max(0,Math.min(nz-1.001,e));int i=(int)a,j=(int)b,k=(int)e;a-=i;b-=j;e-=k;int o=(k*ny+j)*nx+i,p=o+nx,q=o+nx*ny,r=q+nx;
   return((d[o]*(1-a)+d[o+1]*a)*(1-b)+(d[p]*(1-a)+d[p+1]*a)*b)*(1-e)+((d[q]*(1-a)+d[q+1]*a)*(1-b)+(d[r]*(1-a)+d[r+1]*a)*b)*e;}
  double march(double x,double y,double z,double dx,double dy,double dz){double hx=x0+(nx-1)*c,hy=y0+(ny-1)*c,hz=z0+(nz-1)*c,lz=mirror?-hz:z0,t0=1e-4,t1=1e9;double[] o={x,y,z},v={dx,dy,dz},lo={x0,y0,lz},hi={hx,hy,hz};
   for(int i=0;i<3;i++){double w=Math.abs(v[i])<1e-9?1e-9:v[i],a=(lo[i]-o[i])/w,b=(hi[i]-o[i])/w;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));}if(t0>=t1)return-1;
   double t=t0,p=at(x+t*dx,y+t*dy,z+t*dz),pt=t;if(p<0&&t0>2e-4)return t;for(int i=0;i<260;i++){t+=Math.max(p*.85,.0016);if(t>t1)return-1;double q=at(x+t*dx,y+t*dy,z+t*dz);if(q<=0){if(p<=0)return-1;return pt+(t-pt)*p/(p-q);}p=q;pt=t;}return-1;}
  double[] grad(double x,double y,double z,double e){double a=at(x+e,y,z)-at(x-e,y,z),b=at(x,y+e,z)-at(x,y-e,z),g=at(x,y,z+e)-at(x,y,z-e),l=Math.sqrt(a*a+b*b+g*g)+1e-12;return new double[]{a/l,b/l,g/l};}}

 // Punkte im Seitenriss (Zeichenraster) -> Meter
 static double[] m(double px,double py){double dx=px-346,dy=py-534,x=(dx-.0252*dy)/240.4,y=R+(-dy-.0252*dx)/240.4;if(x<0)x*=1+.19*Math.min(1,-x);if(x>WB){double d=x-WB;x=WB+d*(1+.19*Math.min(1,d/.66));}return new double[]{x,y};}
 static double[][] pts(double... q){double[][] r=new double[q.length/2][];for(int i=0;i<r.length;i++)r[i]=m(q[2*i],q[2*i+1]);return r;}
 static double[][] raw(double... q){double[][] r=new double[q.length/2][];for(int i=0;i<r.length;i++)r[i]=new double[]{q[2*i],q[2*i+1]};return r;}
 static double[][] curve(double[][] p,boolean closed){int n=p.length,S=8;List<double[]> o=new ArrayList<>();for(int i=0;i<(closed?n:n-1);i++){double[] a=p[closed?(i+n-1)%n:Math.max(0,i-1)],b=p[i],c=p[(i+1)%n],d=p[closed?(i+2)%n:Math.min(n-1,i+2)];for(int k=0;k<S;k++){double t=k/(double)S,t2=t*t,t3=t2*t;double[] r=new double[2];for(int j=0;j<2;j++)r[j]=.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3);o.add(r);}}if(!closed)o.add(p[n-1]);return o.toArray(new double[0][]);}
 static double seg(double x,double y,double[] a,double[] b){double ex=b[0]-a[0],ey=b[1]-a[1],wx=x-a[0],wy=y-a[1],t=Math.max(0,Math.min(1,(wx*ex+wy*ey)/(ex*ex+ey*ey+1e-12)));return Math.hypot(wx-t*ex,wy-t*ey);}
 static double line(double[][] p,double x,double y){double d=1e9;for(int i=1;i<p.length;i++)d=Math.min(d,seg(x,y,p[i-1],p[i]));return d;}
 static double poly(double[][] p,double x,double y){double d=1e9;boolean in=false;for(int i=0,j=p.length-1;i<p.length;j=i++){d=Math.min(d,seg(x,y,p[j],p[i]));if((p[i][1]>y)!=(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])in=!in;}return in?-d:d;}
 static double smax(double a,double b,double k){double h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k/4;}
 static double smin(double a,double b,double k){return-smax(-a,-b,k);}
 static double interp(double[] xs,double[] ys,double x){int n=xs.length;if(x<=xs[0])return ys[0];if(x>=xs[n-1])return ys[n-1];int i=1;while(xs[i]<x)i++;double h=xs[i]-xs[i-1],t=(x-xs[i-1])/h,s0=i>1?(ys[i]-ys[i-2])/(xs[i]-xs[i-2]):(ys[1]-ys[0])/h,s1=i<n-1?(ys[i+1]-ys[i-1])/(xs[i+1]-xs[i-1]):(ys[i]-ys[i-1])/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*ys[i-1]+(t3-2*t2+t)*h*s0+(3*t2-2*t3)*ys[i]+(t3-t2)*h*s1;}

 static final double[][] LOW=curve(pts(250,570, 165,559, 120,532, 107,500, 110,466, 123,436, 128,400, 128,372, 135,352, 165,344, 230,339, 400,345, 620,350, 860,350, 975,348, 1050,352, 1110,364, 1155,379, 1186,398, 1204,422, 1211,452, 1210,485, 1213,512, 1220,529, 1206,545, 1165,560, 1090,563, 900,566, 700,568, 450,570),true);
 static final double[][] TOP=curve(pts(150,352, 184,316, 213,284, 226,272, 300,259, 400,251, 520,248, 640,249, 715,254, 785,268, 850,291, 920,323, 990,354, 990,385, 700,392, 400,392, 170,385),true);
 static final double[][] PLAN=raw(-1.26,0,-1.25,.45,-1.21,.71,-1.09,.845,-.85,.910,-.5,.94,.3,.945,1.5,.945,2.7,.945,3.1,.932,3.4,.885,3.6,.79,3.71,.62,3.765,.35,3.78,0,3.78,-.6,-1.26,-.6);
 static final double[][] PLANT=raw(-1.36,0,-1.34,.62,-1.24,.79,-.65,.862,.2,.875,1.4,.875,1.95,.85,2.3,.76,2.55,.52,2.66,0,2.66,-.6,-1.36,-.6);
 static final double[] WY={.16,.20,.235,.265,.30,.36,.46,.60,.74,.86,.93,.985,1.03,1.10},WZ={.84,.90,.922,.905,.872,.884,.898,.914,.928,.926,.915,.893,.84,.74};
 static Vol body(){Vol v=new Vol(-1.26,.14,0,3.84,1.60,1.0,.0075);v.mirror=true;double[][] pl=curve(PLAN,true),pt=curve(PLANT,true);float[] a=new float[v.nx*v.ny],b=new float[v.nx*v.ny],p=new float[v.nx*v.nz],q=new float[v.nx*v.nz];
  java.util.stream.IntStream.range(0,v.nx).parallel().forEach(i->{double x=v.x0+i*v.c;for(int j=0;j<v.ny;j++){double y=v.y0+j*v.c;a[j*v.nx+i]=(float)poly(LOW,x,y);b[j*v.nx+i]=(float)poly(TOP,x,y);}for(int k=0;k<v.nz;k++){double z=v.z0+k*v.c;p[k*v.nx+i]=(float)poly(pl,x,z);q[k*v.nx+i]=(float)poly(pt,x,z);}});
  java.util.stream.IntStream.range(0,v.nz).parallel().forEach(k->{double z=v.z0+k*v.c;for(int j=0;j<v.ny;j++){double y=v.y0+j*v.c,w=interp(WY,WZ,y),wt=.872-.30*Math.max(0,y-.97)-.42*sq(Math.max(0,y-.97));for(int i=0;i<v.nx;i++){double x=v.x0+i*v.c;
   // Radhäuser leicht ausgestellt, Türen dazwischen eingezogen, Schwelle nur zwischen den Rädern
   double f=.013*(Math.exp(-sq(x/.52))+Math.exp(-sq((x-WB)/.52)))*Math.exp(-sq((y-.62)/.3));double mid=ss(.40,.62,x)*ss(.40,.62,WB-x);double ww=w+f-(1-mid)*Math.max(0,.055*(1-Math.abs(y-.235)/.07));
   double lo=smax(smax(a[j*v.nx+i],p[k*v.nx+i],.075),(z-ww)*.97,.035);
   double hi=smax(smax(b[j*v.nx+i],q[k*v.nx+i],.10),(z-wt)*.93,.085);
   double d=smin(lo,hi,.028);for(int s=0;s<2;s++){double r=Math.hypot(x-s*WB,y-R);d=smax(d,-Math.max(r-.402,.60-z),.010);}
   v.d[(k*v.ny+j)*v.nx+i]=(float)d;}}});return v;}
 static double sq(double x){return x*x;}
 static double ss(double a,double b,double x){double t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}

 // Rad: Reifen, dunkle Felge, fünf helle Klingen
 static final double RIM=.280;
 static final double[][] BL1=scale(raw(-.40,.86,-.02,.985,.16,.955,-.02,.80,-.17,.735,-.255,.27,-.335,.33,-.375,.62)),BL2=scale(raw(.02,.70,.13,.76,.125,.30,.045,.255));
 static double[][] scale(double[][] p){for(double[] q:p){q[0]*=RIM*.965;q[1]*=RIM*.965;}return p;}
 static double blade(double x,double y){double d=1e9;for(int i=0;i<5;i++){double a=i*2*Math.PI/5+.12,c=Math.cos(a),s=Math.sin(a),u=c*x+s*y,w=-s*x+c*y;d=Math.min(d,Math.min(poly(BL1,u,w),poly(BL2,u,w)));}return d;}
 static double gap(double x,double y){double d=1e9;for(int i=0;i<5;i++){double a=i*2*Math.PI/5+.12+.40,c=Math.cos(a),s=Math.sin(a),u=c*x+s*y,w=-s*x+c*y;double[][] g=GAP;d=Math.min(d,poly(g,u,w));}return d;}
 static final double[][] GAP=scale(raw(-.17,.80,.17,.84,.10,.40,-.04,.36));
 static Vol wheel(){Vol v=new Vol(-.372,-.372,-.27,.372,.372,.03,.0035);float[] b=new float[v.nx*v.ny],g=new float[v.nx*v.ny];java.util.stream.IntStream.range(0,v.ny).parallel().forEach(j->{for(int i=0;i<v.nx;i++){double x=v.x0+i*v.c,y=v.y0+j*v.c;b[j*v.nx+i]=(float)blade(x,y);g[j*v.nx+i]=(float)gap(x,y);}});
  java.util.stream.IntStream.range(0,v.nz).parallel().forEach(k->{double z=v.z0+k*v.c;for(int j=0;j<v.ny;j++)for(int i=0;i<v.nx;i++){double x=v.x0+i*v.c,y=v.y0+j*v.c,r=Math.hypot(x,y);
   double qx=Math.abs(r-.3185)-.0385+.026,qz=Math.abs(z+.115)-.115+.026;double ty=Math.hypot(Math.max(qx,0),Math.max(qz,0))+Math.min(0,Math.max(qx,qz))-.026;
   double lip=Math.max(Math.abs(r-.277)-.006,Math.abs(z+.02)-.016)-.002;double dish=-.030-.022*(1-r/RIM);double disc=smax(Math.max(r-.275,-(z-dish+.03)),z-dish,.004);disc=smax(disc,-g[j*v.nx+i],.010);double back=Math.max(r-.275,Math.abs(z+.17)-.02);
   double fz=-.016-.020*(1-r/RIM);double bl=smax(Math.max(b[j*v.nx+i],-(z-dish+.02)),z-fz,.006);double hub=smax(r-.040,z+.030,.008);hub=Math.max(hub,-(z+.08));
   v.d[(k*v.ny+j)*v.nx+i]=(float)Math.min(Math.min(ty,lip),Math.min(Math.min(disc,back),Math.min(bl,hub)));}});return v;}

 // Zeichnung auf der Karosserie
 static final double[][] BELT=curve(pts(120,349, 165,346, 230,344, 272,341, 400,347, 620,351, 905,351, 962,351, 980,344, 988,325, 992,290),false);
 static final double[][][] GAPS={curve(pts(908,352, 922,372, 933,405, 937,445, 935,495, 928,548),false),curve(pts(640,353, 650,385, 658,430, 663,480, 663,512, 652,540),false),curve(pts(402,348, 389,362, 385,385, 389,415, 398,446),false),curve(pts(186,405, 215,419, 255,433, 296,440),false),curve(pts(1128,402, 1118,410, 1108,424),false),curve(pts(985,356, 1050,360, 1110,371, 1150,384, 1172,397),false)};
 static final double[][] FLAPC=pts(320,372),W1=pts(640,269,712,270,785,287,838,311,851,346,668,346),W2=pts(858,318,908,346,860,346),W3=pts(466,271,602,267,616,346,436,343),W4=curve(pts(276,337,300,320,335,301,385,285,444,274,409,342,340,340),true);
 static final double[][] LAMP=pts(1126,399,1181,397,1196,407,1204,430,1190,428,1160,413),TAIL=pts(120,369,204,369,209,377,181,405,120,403),RED=pts(120,373,172,373,178,384,170,399,120,398);
 static final double[][] LIPF=pts(1140,575,1148,547,1188,541,1206,533,1230,522,1230,570),LIPR=pts(90,482,108,485,118,500,150,520,250,536,268,560,268,590,90,590);
 static final double SILL=.322;
 static double[] FLAP(){return FLAPC[0];}
 static double rbox(double x,double y,double hx,double hy,double r){double a=Math.abs(x)-hx+r,b=Math.abs(y)-hy+r;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(0,Math.max(a,b))-r;}
 static double belt(double x){double[] a=BELT[0];for(double[] b:BELT){if(b[0]>=x&&b!=a)return a[1]+(b[1]-a[1])*(x-a[0])/(b[0]-a[0]+1e-9);a=b;}return a[1];}
 /** Material an einer Stelle; m = r,g,b, Rauheit, F0, metallisch; n = Normale (für Fugen leicht gekippt) */
 static void shade(double x,double y,double z,double[] m,double[] n,boolean open){
  double b=belt(x);boolean side=Math.abs(n[2])>.25;
  double r0=Math.min(Math.hypot(x,y-R),Math.hypot(x-WB,y-R));
  if(r0<.4035&&r0>.36&&(Math.abs(n[2])<.6||Math.abs(z)<.8)){RT.set(m,.010,.010,.011,.6,.03,0);return;}
  if(y>b-.002){ // Fensterband, Dach und Säulen schwarz
   RT.set(m,.010,.0105,.012,.07,.05,0);if(!side)return;double w=Math.min(Math.min(poly(W1,x,y),poly(W2,x,y)),Math.min(poly(W3,x,y),poly(W4,x,y)));
   if(w<-.004){double h=Math.max(0,Math.min(1,(y-b)/.4));double front=x>1.17?1:.35;RT.set(m,(.018+.030*front*(1-h)),(.020+.032*front*(1-h)),(.023+.034*front*(1-h)),.03,.055,0);}else if(w<.006)RT.set(m,.006,.006,.006,.5,.03,0);
   if(y<b+.012)RT.set(m,.03,.03,.032,.22,.05,0);return;}
  if(x>3.0&&poly(LAMP,x,y)<0){double d=-poly(LAMP,x,y);double top=line(new double[][]{LAMP[0],LAMP[1],LAMP[2]},x,y);if(top<.016)RT.set(m,.92,.94,.98,.15,.06,0);else if(d<.008)RT.set(m,.02,.02,.022,.1,.06,0);else{double c=.06+.20*Math.abs(Math.sin(x*70));RT.set(m,c,c*1.02,c*1.06,.07,.09,0);}return;}
  if(x<-.4&&poly(TAIL,x,y)<0){if(poly(RED,x,y)<0){double c=Math.abs(Math.sin((x*.9+y*.35)*120));RT.set(m,c>.45?.62:.16,c>.45?.030:.012,c>.45?.035:.014,.08,.07,0);}else RT.set(m,.014,.014,.016,.06,.06,0);return;}
  if((x>2.9&&poly(LIPF,x,y)<0)||(x<-.2&&poly(LIPR,x,y)<0)||(y<SILL&&x>.2&&x<WB-.2)||y<.20){RT.set(m,.014,.014,.015,.20,.05,0);return;}
  RT.set(m,.318,.321,.322,.13,.055,0); // Uni-Lack, helles Mittelgrau mit Klarlack
  if(!side)return;
  double[] f=FLAPC[0];double fd=rbox(x-f[0],y-f[1],.142,.082,.045);
  if(open&&fd<0){RT.set(m,.02,.02,.021,.45,.04,0);return;}
  double g=Math.abs(fd);double[] dir={0,0};double e=.001;
  for(double[][] q:GAPS)g=Math.min(g,line(q,x,y));
  if(g<.0036){RT.set(m,.010,.010,.010,.6,.03,0);return;}
  if(g<.010){double gx=gd(x+e,y)-gd(x-e,y),gy=gd(x,y+e)-gd(x,y-e),l=Math.hypot(gx,gy)+1e-9,k=.38*(1-(g-.0036)/.0064);n[0]-=gx/l*k;n[1]-=gy/l*k;norm(n);}
  // Türgriffe: Mulde mit heller Leiste
  for(double[] c:HAND){double d=rbox(x-c[0],y-c[1],.116,.026,.024);if(d<0){double yy=y-c[1];if(yy<-.003&&yy>-.020&&Math.abs(x-c[0])<.106)RT.set(m,.55,.56,.57,.20,.2,0);else RT.set(m,.05,.052,.055,.3,.04,0);}else if(d<.006)n[1]+=.25*Math.signum(y-c[1]);}
  norm(n);}
 static final double[][] HAND=pts(435,397,695,397);
 static double gd(double x,double y){double[] f=FLAPC[0];double g=Math.abs(rbox(x-f[0],y-f[1],.142,.082,.045));for(double[][] q:GAPS)g=Math.min(g,line(q,x,y));return g;}
 static void norm(double[] n){double l=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);for(int i=0;i<3;i++)n[i]/=l;}
 static void shadeWheel(double x,double y,double z,double[] m){double r=Math.hypot(x,y);if(r>.2815){double s=Math.sin(r*900)*.004;RT.set(m,.020+s,.020+s,.021+s,.62,.035,0);return;}
  if(r<.036){RT.set(m,.03,.03,.032,.12,.05,0);if(r>.031)RT.set(m,.5,.5,.52,.2,0,1);return;}
  if(z<-.10){RT.set(m,.012,.012,.012,.6,.03,0);return;}
  if(blade(x,y)<.0005&&z>-.060){RT.set(m,.60,.605,.615,.24,.10,0);return;}RT.set(m,.013,.013,.014,.13,.05,0);}
}
