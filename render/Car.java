import java.util.*;
/** Elektro-Kombi als implizite Form: Seitenriss, Grundriss und Querschnitt werden weich verschnitten und in ein Abstandsgitter gerechnet.
 *  Maße in Metern, Ursprung: Hinterachse, Fahrzeugmitte, Boden. Fugen, Scheiben und Leuchten entstehen erst beim Schattieren (scharf in jeder Auflösung). */
final class Car{
 static final double WB=2.971,R=.362,ARCH=.437;
 /** Abstandsgitter mit weicher Abtastung */
 static final class Vol{int nx,ny,nz;double x0,y0,z0,c;float[] d;boolean mirror;
  Vol(double x0,double y0,double z0,double x1,double y1,double z1,double c){this.x0=x0;this.y0=y0;this.z0=z0;this.c=c;nx=(int)Math.ceil((x1-x0)/c)+1;ny=(int)Math.ceil((y1-y0)/c)+1;nz=(int)Math.ceil((z1-z0)/c)+1;d=new float[nx*ny*nz];}
  double at(double x,double y,double z){if(mirror)z=Math.abs(z);double a=(x-x0)/c,b=(y-y0)/c,e=(z-z0)/c;a=Math.max(0,Math.min(nx-1.001,a));b=Math.max(0,Math.min(ny-1.001,b));e=Math.max(0,Math.min(nz-1.001,e));int i=(int)a,j=(int)b,k=(int)e;a-=i;b-=j;e-=k;int o=(k*ny+j)*nx+i,p=o+nx,q=o+nx*ny,r=q+nx;
   return((d[o]*(1-a)+d[o+1]*a)*(1-b)+(d[p]*(1-a)+d[p+1]*a)*b)*(1-e)+((d[q]*(1-a)+d[q+1]*a)*(1-b)+(d[r]*(1-a)+d[r+1]*a)*b)*e;}
  double march(double x,double y,double z,double dx,double dy,double dz){double hx=x0+(nx-1)*c,hy=y0+(ny-1)*c,hz=z0+(nz-1)*c,lz=mirror?-hz:z0,t0=1e-4,t1=1e9;double[] o={x,y,z},v={dx,dy,dz},lo={x0,y0,lz},hi={hx,hy,hz};
   for(int i=0;i<3;i++){double w=Math.abs(v[i])<1e-9?1e-9:v[i],a=(lo[i]-o[i])/w,b=(hi[i]-o[i])/w;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));}if(t0>=t1)return-1;
   double t=t0,p=at(x+t*dx,y+t*dy,z+t*dz),pt=t;if(p<0&&t0>2e-4)return t;for(int i=0;i<260;i++){t+=Math.max(p*.85,.0016);if(t>t1)return-1;double q=at(x+t*dx,y+t*dy,z+t*dz);if(q<=0){if(p<=0)return-1;return pt+(t-pt)*p/(p-q);}p=q;pt=t;}return-1;}
  /** Strecke im Inneren bis zur Außenhaut */
  double exit(double x,double y,double z,double dx,double dy,double dz){double t=0;for(int i=0;i<400;i++){double q=at(x+t*dx,y+t*dy,z+t*dz);if(q>0&&t>.01)return t;t+=Math.max(-q*.85,.002);}return t;}
  double[] grad(double x,double y,double z,double e){double a=at(x+e,y,z)-at(x-e,y,z),b=at(x,y+e,z)-at(x,y-e,z),g=at(x,y,z+e)-at(x,y,z-e),l=Math.sqrt(a*a+b*b+g*g)+1e-12;return new double[]{a/l,b/l,g/l};}}

 // Punkte im Seitenriss (Zeichenraster 3261 breit) -> Meter
 static double[] m(double X,double Y){double px=X*.39252,py=Y*.39252+3.4,dx=px-345.7,dy=py-536,x=(dx-.0269*dy)/237.9,y=R+(-dy-.0269*dx)/237.9;if(x<0)x*=1+.17*Math.min(1,-x);if(x>WB){double d=x-WB;x=WB+d*(1+.17*Math.min(1,d/.66));}return new double[]{x,y};}
 static double[][] pts(double... q){double[][] r=new double[q.length/2][];for(int i=0;i<r.length;i++)r[i]=m(q[2*i],q[2*i+1]);return r;}
 static double[][] raw(double... q){double[][] r=new double[q.length/2][];for(int i=0;i<r.length;i++)r[i]=new double[]{q[2*i],q[2*i+1]};return r;}
 static double[][] curve(double[][] p,boolean closed){int n=p.length,S=8;List<double[]> o=new ArrayList<>();for(int i=0;i<(closed?n:n-1);i++){double[] a=p[closed?(i+n-1)%n:Math.max(0,i-1)],b=p[i],c=p[(i+1)%n],d=p[closed?(i+2)%n:Math.min(n-1,i+2)];for(int k=0;k<S;k++){double t=k/(double)S,t2=t*t,t3=t2*t;double[] r=new double[2];for(int j=0;j<2;j++)r[j]=.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3);o.add(r);}}if(!closed)o.add(p[n-1]);return o.toArray(new double[0][]);}
 static double seg(double x,double y,double[] a,double[] b){double ex=b[0]-a[0],ey=b[1]-a[1],wx=x-a[0],wy=y-a[1],t=Math.max(0,Math.min(1,(wx*ex+wy*ey)/(ex*ex+ey*ey+1e-12)));return Math.hypot(wx-t*ex,wy-t*ey);}
 static double line(double[][] p,double x,double y){double d=1e9;for(int i=1;i<p.length;i++)d=Math.min(d,seg(x,y,p[i-1],p[i]));return d;}
 static double poly(double[][] p,double x,double y){double d=1e9;boolean in=false;for(int i=0,j=p.length-1;i<p.length;j=i++){d=Math.min(d,seg(x,y,p[j],p[i]));if((p[i][1]>y)!=(p[j][1]>y)&&x<(p[j][0]-p[i][0])*(y-p[i][1])/(p[j][1]-p[i][1])+p[i][0])in=!in;}return in?-d:d;}
 static double smax(double a,double b,double k){double h=Math.max(k-Math.abs(a-b),0)/k;return Math.max(a,b)+h*h*k/4;}
 static double smin(double a,double b,double k){return-smax(-a,-b,k);}
 static double interp(double[] xs,double[] ys,double x){int n=xs.length;if(x<=xs[0])return ys[0];if(x>=xs[n-1])return ys[n-1];int i=1;while(xs[i]<x)i++;double h=xs[i]-xs[i-1],t=(x-xs[i-1])/h,s0=i>1?(ys[i]-ys[i-2])/(xs[i]-xs[i-2]):(ys[1]-ys[0])/h,s1=i<n-1?(ys[i+1]-ys[i-1])/(xs[i+1]-xs[i-1]):(ys[i]-ys[i-1])/h,t2=t*t,t3=t2*t;return(2*t3-3*t2+1)*ys[i-1]+(t3-2*t2+t)*h*s0+(3*t2-2*t3)*ys[i]+(t3-t2)*h*s1;}

 static final double[][] LOW=curve(pts(640,1448, 420,1412, 340,1392, 300,1354, 275,1302, 267,1232, 277,1212, 280,1172, 300,1150, 336,1124, 349,1066, 350,1018, 331,1002, 326,940, 334,912, 396,880, 560,862, 1010,872, 1510,888, 2155,886, 2440,874, 2560,876, 2700,893, 2830,914, 2950,948, 3018,984, 3054,1036, 3079,1085, 3089,1166, 3072,1238, 3074,1268, 3104,1336, 3098,1362, 3040,1396, 2960,1424, 2700,1436, 2200,1440, 1700,1444, 1100,1448),true);
 static final double[][] TOP=curve(pts(385,884, 470,800, 545,728, 552,708, 575,700, 740,674, 900,655, 1110,640, 1500,626, 1740,630, 1860,646, 1960,668, 2100,714, 2250,772, 2370,823, 2470,868, 2530,890, 2530,980, 1500,1000, 420,980),true);
 static final double[][] PLAN=raw(-1.262,0,-1.25,.46,-1.21,.71,-1.10,.845,-.86,.910,-.5,.945,.3,.955,1.5,.955,2.7,.955,3.1,.940,3.4,.890,3.60,.79,3.72,.62,3.785,.35,3.80,0,3.80,-.6,-1.262,-.6);
 static final double[][] PLANT=raw(-1.36,0,-1.34,.60,-1.22,.775,-.65,.862,.2,.885,1.4,.885,1.95,.865,2.3,.79,2.58,.55,2.70,0,2.70,-.6,-1.36,-.6);
 static final double[][] CREASE=curve(pts(200,924, 335,922, 530,920, 1010,923, 1510,944, 1650,943, 2370,942, 2680,949, 2860,976, 3000,1010, 3150,1050),false);
 static double at(double[][] p,double x){double[] a=p[0];for(double[] b:p){if(b[0]>=x&&b!=a)return a[1]+(b[1]-a[1])*Math.max(0,Math.min(1,(x-a[0])/(b[0]-a[0]+1e-9)));a=b;}return a[1];}
 /** Halbe Breite an einer Stelle der Flanke: Schwelle, eingezogener Türfuß, Bauch, Sicke, Schulter */
 static double flank(double x,double y){double c=at(CREASE,x),b=Math.max(c+.055,belt(x));
  double[] Y={.15,.195,.235,.275,.325,.355,.436,.452,.60,.76,c-.14,c-.013,c+.011,(c+b)/2+.004,b,b+.05},Z={.83,.885,.921,.913,.868,.880,.9115,.9145,.924,.931,.9285,.9185,.9125,.892,.868,.83};
  return interp(Y,Z,y);}
 static Vol body(){Vol v=new Vol(-1.32,.13,0,3.88,1.60,1.0,.0052);v.mirror=true;double[][] pl=curve(PLAN,true),pt=curve(PLANT,true);float[] a=new float[v.nx*v.ny],b=new float[v.nx*v.ny],w=new float[v.nx*v.ny],wt=new float[v.nx*v.ny],p=new float[v.nx*v.nz],q=new float[v.nx*v.nz];
  java.util.stream.IntStream.range(0,v.nx).parallel().forEach(i->{double x=v.x0+i*v.c,bl=belt(x),mid=ss(.45,.62,x)*ss(.45,.62,WB-x);for(int j=0;j<v.ny;j++){double y=v.y0+j*v.c;int o=j*v.nx+i;a[o]=(float)poly(LOW,x,y);b[o]=(float)poly(TOP,x,y);
    double r=Math.min(Math.hypot(x,y-R),Math.hypot(x-WB,y-R));double z=flank(x,y);
    z+=.0065*ss(.64,.50,r)*ss(1.06,.90,y);                                   // flacher Kragen um die Radhäuser
    z-=(1-mid)*Math.max(0,.055*(1-Math.abs(y-.235)/.075));                     // Schwelle nur zwischen den Rädern
    z+=.010*Math.exp(-sq((y-.60)/.16))*ss(-.62,-.80,x);                        // Stoßfänger hinten voller
    w[o]=(float)z;double u=Math.max(0,y-bl);wt[o]=(float)(.868-.34*u-.55*u*u);}
   for(int k=0;k<v.nz;k++){double z=v.z0+k*v.c;p[k*v.nx+i]=(float)poly(pl,x,z);q[k*v.nx+i]=(float)poly(pt,x,z);}});
  java.util.stream.IntStream.range(0,v.nz).parallel().forEach(k->{double z=v.z0+k*v.c;for(int j=0;j<v.ny;j++){double y=v.y0+j*v.c;for(int i=0;i<v.nx;i++){double x=v.x0+i*v.c;int o=j*v.nx+i;
   double lo=smax(smax(a[o],p[k*v.nx+i],.055),(z-w[o])*.95,.018),hi=smax(smax(b[o],q[k*v.nx+i],.07),(z-wt[o])*.92,.06),d=smin(lo,hi,.012);
   for(int s=0;s<2;s++)d=smax(d,-Math.max(Math.hypot(x-s*WB,y-R)-ARCH,.58-z),.006);
   v.d[(k*v.ny+j)*v.nx+i]=(float)d;}}});return v;}
 static double sq(double x){return x*x;}
 static double ss(double a,double b,double x){double t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);}

 // Rad: Reifen mit Profil, dunkle Felge mit fünf hellen Schlaufen, dahinter Bremsscheibe
 static final double RIM=.292;
 static final double[][] LOOP=scale(raw(-.442,.900,-.270,.985,-.335,.609,-.292,.560,-.043,1.0,.094,.985,-.318,.435,-.472,.572)),HOLE=scale(raw(.185,.865,.29,.875,.405,.80,.35,.60,.125,.205,.095,.25));
 static double[][] scale(double[][] p){for(double[] q:p){q[0]*=RIM;q[1]*=RIM;}return p;}
 static double five(double[][] p,double x,double y){double d=1e9;for(int i=0;i<5;i++){double a=i*2*Math.PI/5+.05,c=Math.cos(a),s=Math.sin(a);d=Math.min(d,poly(p,c*x+s*y,-s*x+c*y));}return d;}
 static Vol wheel(){Vol v=new Vol(-.372,-.372,-.262,.372,.372,.012,.0026);float[] b=new float[v.nx*v.ny],g=new float[v.nx*v.ny];java.util.stream.IntStream.range(0,v.ny).parallel().forEach(j->{for(int i=0;i<v.nx;i++){double x=v.x0+i*v.c,y=v.y0+j*v.c;b[j*v.nx+i]=(float)five(LOOP,x,y);g[j*v.nx+i]=(float)five(HOLE,x,y);}});
  java.util.stream.IntStream.range(0,v.nz).parallel().forEach(k->{double z=v.z0+k*v.c;for(int j=0;j<v.ny;j++)for(int i=0;i<v.nx;i++){double x=v.x0+i*v.c,y=v.y0+j*v.c,r=Math.hypot(x,y),an=Math.atan2(y,x);
   double hw=.036,qx=Math.abs(r-.3275)-hw+.024,qz=Math.abs(z+.128)-.122+.030;double ty=Math.hypot(Math.max(qx,0)/.024,Math.max(qz,0)/.030);ty=(ty-1)*.024;if(qx<0&&qz<0)ty=Math.max(qx,qz)-.024;
   if(r>.340){double t=(an/(2*Math.PI)*78)%1;if(t<0)t+=1;double gr=(Math.abs(t-.5)*2*Math.PI*r/78)-.0016;double sh=Math.max(-(gr),0);if(z>-.050)ty+=Math.min(.004,sh*2.2)*ss(.340,.350,r);}
   double lip=Math.max(Math.abs(r-.291)-.0045,Math.abs(z+.018)-.012)-.002;double f=r/RIM,face=-.012-.030*(1-f)*(1-f)-.010*(1-f);
   double plate=smax(Math.max(r-.288,-(z-face+.020)),z-face+.006+Math.max(0,Math.min(.030,.17*b[j*v.nx+i])),.004);plate=smax(plate,-g[j*v.nx+i],.006);
   double loop=smax(Math.max(smax(b[j*v.nx+i],-g[j*v.nx+i],.002),-(z-face+.045)),z-face,.003);loop=Math.max(loop,r-.289);
   double hub=Math.max(smax(r-.066,z-face+.004,.006),-(z+.10));for(int n=0;n<5;n++){double q=n*2*Math.PI/5+.66,h=Math.hypot(x-.0555*Math.cos(q),y-.0555*Math.sin(q));hub=smax(hub,-Math.max(h-.0095,-.058-z),.002);}
   hub=Math.min(hub,smax(r-.030,z-face-.004,.004)<0?Math.max(r-.030,z-face-.004):Math.max(r-.030,z-face-.004));
   double bar=Math.max(Math.abs(r-.284)-.003,Math.abs(z+.13)-.11);double disc=Math.max(Math.max(r-.178,.075-r),Math.abs(z+.150)-.012),hat=Math.max(r-.078,Math.abs(z+.135)-.02);
   double cx=x+.150,cal=rbox(Math.hypot(x,y)-.165,an>0?(Math.PI-an)*.16:(-Math.PI-an)*.16,.034,.075,.014);cal=Math.max(cal,Math.abs(z+.140)-.036);double back=Math.max(r-.284,Math.abs(z+.235)-.012);
   v.d[(k*v.ny+j)*v.nx+i]=(float)Math.min(Math.min(Math.min(ty,lip),Math.min(plate,loop)),Math.min(Math.min(hub,bar),Math.min(Math.min(disc,hat),Math.min(cal,back))));}});return v;}

 // Zeichnung auf der Karosserie
 static final double[][] BELT=curve(pts(150,880, 330,872, 470,865, 655,860, 1010,870, 1510,888, 1620,886, 2155,885, 2400,888, 2468,886, 2492,868, 2500,800, 2504,700),false);
 static final double[][][] GAPS={
  curve(pts(1166,672, 1150,690, 1030,866, 992,898, 980,935, 986,1010, 1004,1122),false),
  curve(pts(1565,655, 1590,760, 1625,880, 1655,940, 1678,1040, 1682,1160, 1683,1260, 1690,1310, 1676,1378),false),
  curve(pts(2290,830, 2325,885, 2368,940, 2388,1020, 2393,1160, 2391,1320, 2366,1382),false),
  curve(pts(465,1028, 500,1050, 630,1088, 775,1121),false),curve(pts(2873,1008, 2840,1035, 2800,1064),false),curve(pts(2938,1004, 2958,956),false),
  curve(pts(480,866, 665,745, 735,682),false),pts(1676,1376,1150,1372),pts(2366,1382,1676,1378)};
 static final double[][] FLAPC=pts(818,941),W1=curve3(1605,664,1770,673,1900,696,2030,733,2140,775,2166,824,2152,878,1688,878),W2=curve3(2160,785,2280,833,2318,876,2175,878),W3=curve3(1184,680,1525,664,1565,878,1118,867),W4=curve3(668,855,735,804,822,752,912,717,1030,692,1140,679,1038,861);
 static double[][] curve3(double... q){return pts(q);}
 static final double[][] LAMP=curve(pts(2866,1009,2925,1005,2985,1006,3030,1018,3056,1046,3063,1084,3022,1078,2962,1050),true),DRL=curve(pts(2868,1009,2985,1007,3030,1018,3046,1032,2990,1028),false),
  TAIL=curve(pts(318,932,410,931,505,932,534,950,500,990,462,1029,390,1022,318,1008),true),RED=pts(318,943,432,944,455,985,318,985),CLR=pts(318,990,458,990,452,1010,330,1008);
 static final double[][] LIPF=pts(2940,1382,2972,1378,3040,1370,3130,1338,3130,1470,2900,1470),LIPR=pts(230,1228,268,1230,290,1250,340,1295,410,1325,520,1345,625,1360,640,1470,230,1470);
 static final double[][] HREC=raw(-.052,-.020,-.026,-.004,.062,-.004,.064,-.014,.054,-.021);
 static final double[][] SENS=pts(407,1260,2980,1212);
 static double sillTop(double x){return x>.3&&x<WB-.3?at(new double[][]{m(1150,1372),m(1676,1377),m(2470,1385)},x):-1;}
 static double[] FLAP(){return FLAPC[0];}
 static double rbox(double x,double y,double hx,double hy,double r){double a=Math.abs(x)-hx+r,b=Math.abs(y)-hy+r;return Math.hypot(Math.max(a,0),Math.max(b,0))+Math.min(0,Math.max(a,b))-r;}
 static double belt(double x){return at(BELT,x);}
 /** Lichtdurchlass: 0 = keine Scheibe, vorn klar getönt, hinten dunkel */
 static double tint(double x,double y){if(y<belt(x))return 0;if(poly(W1,x,y)<-.004||poly(W2,x,y)<-.004)return.72;return poly(W3,x,y)<-.004||poly(W4,x,y)<-.004?.20:0;}
 static void paint(double[] m){RT.set(m,.375,.378,.377,.09,.05,0);}
 /** Material an einer Stelle; m = r,g,b, Rauheit, F0, metallisch (2 = Scheibe); n = Normale (für Fugen leicht gekippt) */
 static void shade(double x,double y,double z,double[] m,double[] n,boolean open){
  double b=belt(x);boolean side=Math.abs(n[2])>.25;double r0=Math.min(Math.hypot(x,y-R),Math.hypot(x-WB,y-R));
  if(r0<ARCH+.0015&&y<1.0){RT.set(m,.010,.010,.011,.6,.03,0);return;}
  if(y>b-.002){RT.set(m,.011,.0115,.0125,.06,.045,0);if(!side)return;double t=tint(x,y);
   if(t>0){RT.set(m,t,t,t*1.01,.02,.045,2);return;}
   double w=Math.min(Math.min(poly(W1,x,y),poly(W2,x,y)),Math.min(poly(W3,x,y),poly(W4,x,y)));if(w<.005){RT.set(m,.006,.006,.006,.55,.03,0);return;}
   if(y<b+.011){RT.set(m,.035,.035,.037,.20,.05,0);n[1]+=.35*((y-b)/.0055-1);norm(n);return;}
   double g=1e9;for(double[][] q:GAPS)g=Math.min(g,line(q,x,y));if(g<.003)RT.set(m,.002,.002,.002,.7,.02,0);return;}
  if(x>2.9){double d=-poly(LAMP,x,y);if(d>0){double q=line(DRL,x,y),L0=m(2868,1009)[0],L1=m(3046,1032)[0],u=Math.max(0,Math.min(1,(x-L0)/(L1-L0))),w=.0095-.0015*u;
    if(q<w&&d>.0008)RT.set(m,.95,.97,1.0,.12,.06,0);else if(d<.0035)RT.set(m,.012,.012,.013,.3,.04,0);else if(q<w+.0035)RT.set(m,.10,.105,.11,.08,.08,0);
    else{double[] o=m(3022,1058);double k=.055+.10*ss(.25,.9,u)+.03*Math.sin(y*1400);boolean hit=false;for(int i=0;i<2&&!hit;i++){double px=x-o[0]+i*.066,py=y-o[1]-i*.012,e=rbox(px+py*.25,py,.027,.019,.008);if(e<.005){hit=true;if(e>.0005)k=.62;else{double v=Math.hypot(px+.008,py-.006);k=.05+.55*Math.exp(-v*v/.00003)+.16*ss(-.004,-.016,py)+.10*Math.exp(-sq((py+.002)/.0016));}}}RT.set(m,k,k*1.02,k*1.07,.05,.10,0);}return;}}
  if(x<-.4){double d=-poly(TAIL,x,y);if(d>0){if(poly(RED,x,y)<0){double u=((x-.30*(y-1.0))*1/.0385)%1;if(u<0)u+=1;boolean rib=u<.13;double dot=.75+.25*Math.sin(x*900)*Math.sin(y*900);if(rib)RT.set(m,.62,.50,.50,.08,.08,0);else RT.set(m,.70*dot,.030,.055,.05,.07,0);}else if(poly(CLR,x,y)<0)RT.set(m,.30,.30,.32,.06,.09,0);else RT.set(m,.014,.014,.016,.05,.06,0);return;}}
  double st=sillTop(x);
  if((x>2.9&&poly(LIPF,x,y)<0)||(x<-.2&&poly(LIPR,x,y)<0)||y<st||y<.20){RT.set(m,.016,.016,.017,.16,.05,0);return;}
  paint(m);m[3]+=.27*ss(.34,.27,y);if(!side)return;
  double[] f=FLAPC[0];if(open&&rbox(x-f[0],y-f[1],.143,.080,.040)<0){RT.set(m,.02,.02,.021,.45,.04,0);return;}
  for(double[] c:SENS){double r=Math.hypot(x-c[0],y-c[1]);if(r<.0115){if(r>.0092)RT.set(m,.02,.02,.02,.5,.03,0);return;}}
  double e=.001,g=gd(x,y);
  if(g<.0027){RT.set(m,.006,.006,.006,.7,.02,0);return;}
  if(g<.009){double gx=gd(x+e,y)-gd(x-e,y),gy=gd(x,y+e)-gd(x,y-e),l=Math.hypot(gx,gy)+1e-9,k=.45*sq(1-(g-.0027)/.0063);n[0]-=gx/l*k;n[1]-=gy/l*k;norm(n);}
  // Türgriffe: bündige Klappe, darunter die dunkle Griffmulde
  for(double[] c:HAND){double u=x-c[0],w=y-c[1];if(Math.abs(u)>.15||Math.abs(w)>.05)continue;double d=grip(u,w);if(d<0){if(poly(HREC,u*.52,w*.80)<0)RT.set(m,.006,.006,.007,.35,.04,0);else{n[1]+=.30*ss(-.02,.02,w);norm(n);}}}
 }
 static double grip(double u,double w){return rbox(u+w*.35,w,.127,.0335,.022);}
 static final double[][] HAND=pts(1110,1002,1771,1007);
 static double gd(double x,double y){double[] f=FLAPC[0];double g=Math.abs(rbox(x-f[0],y-f[1],.143,.080,.040));for(double[][] q:GAPS)g=Math.min(g,line(q,x,y));for(double[] c:HAND)g=Math.min(g,Math.abs(grip(x-c[0],y-c[1]))+.0006);return g;}
 static void norm(double[] n){double l=Math.sqrt(n[0]*n[0]+n[1]*n[1]+n[2]*n[2]);for(int i=0;i<3;i++)n[i]/=l;}
 static void shadeWheel(double x,double y,double z,double[] m,double[] n){double r=Math.hypot(x,y),f=r/RIM,face=-.012-.030*(1-f)*(1-f)-.010*(1-f);
  if(r>.2955){{double t=r>.340?.058:.070;RT.set(m,t,t,t*1.03,.55,.04,0);}if(r<.345){double k=0;for(double q:new double[]{.303,.309,.334,.340})k+=.45*Math.exp(-sq((r-q)/.0011))*Math.signum(r-q);double a=Math.atan2(y,x);if(r>.314&&r<.327){double c=Math.sin(a*62)*Math.sin(a*23+1);if(Math.abs(a-1.9)<.36||Math.abs(a+1.25)<.36)k+=c>.25?.10:0;if((Math.abs(a-1.9)<.36||Math.abs(a+1.25)<.36)&&c>.25)RT.set(m,.105,.105,.107,.52,.045,0);}n[0]+=x/r*k;n[1]+=y/r*k;norm(n);}return;}
  if(r>.2865&&z>-.034){RT.set(m,.62,.625,.635,.22,.10,0);return;}
  if(r<.0305&&z>face-.006){RT.set(m,.02,.02,.021,.08,.05,0);if(r>.0255)RT.set(m,.55,.555,.565,.2,.1,0);return;}
  if(z<-.115&&r<.180){if(z>-.139&&r>.075&&r<.179){double c=.40+.05*Math.sin(r*2600);RT.set(m,c,c,c*1.01,.30,0,1);return;}RT.set(m,.10,.10,.105,.45,.04,0);return;}
  if(z<-.060){RT.set(m,.014,.014,.015,.45,.03,0);return;}
  double l=Math.max(five(LOOP,x,y),-five(HOLE,x,y));if(l<.0012&&z>face-.0035&&n[2]>.6){double br=.60+.03*Math.sin(r*5200);RT.set(m,br*1.01,br,br*.985,.20,.12,0);return;}
  if(five(HOLE,x,y)<.0015||l<.002)RT.set(m,.012,.012,.013,.12,.05,0);else RT.set(m,.040,.040,.042,.15,.06,0);}
}
