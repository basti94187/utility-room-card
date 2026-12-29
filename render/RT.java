import java.util.*;import java.util.concurrent.*;import java.util.concurrent.atomic.*;import java.awt.image.BufferedImage;import javax.imageio.*;import javax.imageio.stream.*;import java.io.*;
public class RT{
 static final int WHITE=0,DARK=1,WALL=2,FLOOR=3,PV=4,STEEL=5,COPPER=6,GLASS=7,GREY=8,RUBBER=9,LCD=10,BLACKM=11,FRAME=12,BLADE=13,BRASS=14,CAR=20,WHEEL=21,GLOSS=22;
 static class P{int type,mat,turn;Car.Vol vol;double cx,cy,cz,hx,hy,hz,r;double[] m;double bx,by,bz;double[] lo=new double[3],hi=new double[3];}
 static double ANG=0;static int X0,Y0,X1,Y1;
 static List<P> L=new ArrayList<>();
 static double[] rotX(double a){double c=Math.cos(a),s=Math.sin(a);return new double[]{1,0,0,0,c,-s,0,s,c};}
 static double[] rotZ(double a){double c=Math.cos(a),s=Math.sin(a);return new double[]{c,-s,0,s,c,0,0,0,1};}
 static double[] mul(double[] a,double[] b){double[] r=new double[9];for(int i=0;i<3;i++)for(int j=0;j<3;j++)for(int k=0;k<3;k++)r[i*3+j]+=a[i*3+k]*b[k*3+j];return r;}
 static P box(int mat,double x,double y,double z,double w,double h,double d,double r){return box(mat,x,y,z,w,h,d,r,null);}
 static P box(int mat,double x,double y,double z,double w,double h,double d,double r,double[] m){P p=new P();p.type=0;p.mat=mat;p.cx=x;p.cy=y;p.cz=z;r=Math.min(r,Math.min(w,Math.min(h,d))/2-1e-5);p.hx=w/2-r;p.hy=h/2-r;p.hz=d/2-r;p.r=r;p.m=m;double[] H={w/2,h/2,d/2},C={x,y,z};for(int i=0;i<3;i++){double e=m==null?H[i]:Math.abs(m[i*3])*H[0]+Math.abs(m[i*3+1])*H[1]+Math.abs(m[i*3+2])*H[2];p.lo[i]=C[i]-e;p.hi[i]=C[i]+e;}L.add(p);return p;}
 static P cap(int mat,double ax,double ay,double az,double bx,double by,double bz,double r){P p=new P();p.type=1;p.mat=mat;p.cx=ax;p.cy=ay;p.cz=az;p.bx=bx;p.by=by;p.bz=bz;p.r=r;double[] A={ax,ay,az},B={bx,by,bz};for(int i=0;i<3;i++){p.lo[i]=Math.min(A[i],B[i])-r;p.hi[i]=Math.max(A[i],B[i])+r;}L.add(p);return p;}
 static P cylZ(int mat,double x,double y,double z,double rad,double halfLen){P p=new P();p.type=2;p.mat=mat;p.cx=x;p.cy=y;p.cz=z;p.r=rad;p.hz=halfLen;p.lo=new double[]{x-rad,y-rad,z-halfLen};p.hi=new double[]{x+rad,y+rad,z+halfLen};L.add(p);return p;}
 static P cylY(int mat,double x,double y,double z,double rad,double halfLen){P p=cylZ(mat,x,y,z,rad,halfLen);p.type=3;p.lo=new double[]{x-rad,y-halfLen,z-rad};p.hi=new double[]{x+rad,y+halfLen,z+rad};return p;}
 static void ring(int mat,double x,double y,double z,double R,double r){int n=48;for(int i=0;i<n;i++){double a=2*Math.PI*i/n,b=2*Math.PI*(i+1)/n;cap(mat,x+R*Math.cos(a),y+R*Math.sin(a),z,x+R*Math.cos(b),y+R*Math.sin(b),z,r);}}
 static void pipe(int mat,double r,double bend,double[]... q){for(int i=1;i<q.length;i++){double[] a=q[i-1].clone(),b=q[i].clone();
   if(i>1)a=toward(q[i-1],q[i],bend);if(i<q.length-1)b=toward(q[i],q[i-1],bend);cap(mat,a[0],a[1],a[2],b[0],b[1],b[2],r);
   if(i<q.length-1){double[] c=toward(q[i],q[i+1],bend),pr=b;for(int k=1;k<=10;k++){double t=k/10.0;double[] n=new double[3];for(int j=0;j<3;j++)n[j]=(1-t)*(1-t)*b[j]+2*t*(1-t)*q[i][j]+t*t*c[j];cap(mat,pr[0],pr[1],pr[2],n[0],n[1],n[2],r);pr=n;}}}}
 static double[] toward(double[] f,double[] t,double d){double l=Math.sqrt(sq(t[0]-f[0])+sq(t[1]-f[1])+sq(t[2]-f[2]));double[] r=new double[3];for(int i=0;i<3;i++)r[i]=f[i]+(t[i]-f[i])*d/l;return r;}
 static double sq(double x){return x*x;}
 static void clamp(double x,double y,boolean vert){if(vert)box(STEEL,x,y,.04,.075,.022,.062,.004);else box(STEEL,x,y,.04,.022,.075,.062,.004);}
 static final boolean PHONE=System.getProperty("scene","").startsWith("phone");static int DEV;
 static final boolean BL=!"0".equals(System.getProperty("blades")),SL=!"0".equals(System.getProperty("slats")),WP="wp".equals(System.getProperty("scene")),EV=System.getProperty("scene","").endsWith("ev"),PARKED=!"0".equals(System.getProperty("car")),PLUG="1".equals(System.getProperty("cable"));
 static double[] v(double x,double y,double z){return new double[]{x,y,z};}
 static String PT2="b1 1.24 1.075 .13;b2 1.46 1.075 .13;bR 1.605 .30 .32;bL 1.095 .25 .32;gT 1.35 .80 .59;gB 1.35 .24 .59;x1 1.90 1.6 .13;x2 2.17 1.6 .13;y1 1.71 .30 .13;y2 1.71 .98 .13;fb -2.92 .70 .577;sa -2.92 .135 .632;sb -2.92 1.2666 .632;u1 -1.50 .92 .13;u2 -1.50 .80 .13;r1 -1.05 .92 .13;v1 -1.05 1.17 .13;v2 -1.05 1.33 .13;v3 -.96 1.25 .13;t1 -.12 1.25 .13;t2 -.12 .50 .13;j1 -.70 .80 .13;j2 -.70 .50 .13;j3 -.70 .25 .13;t3 -.12 .25 .13;t4 .82 .25 .13;s0 1.35 .25 .13;s1 1.35 .40 .13;h1 -1.05 2.50 .13;h2 1.35 2.50 .13;s2 1.35 2.04 .13;s3 1.52 1.60 .13;s4 1.52 .98 .13;m1 1.80 1.60 .13;m2 1.80 .98 .13;p1 2.10 1.60 .13;q1 2.36 1.60 .13;q2 2.36 .98 .13;fan -2.92 .70 .66;fanR -2.45 .70 .66;wTL .07 1.80 .5;wBR .63 .35 .5;cTL -.05 2.10 .5;cBR .75 .05 .5;k1 -1.80 .76 .40;k2 -1.80 1.12 .40;k3 -2.08 1.12 .40;k4 -2.08 1.00 .40;k5 -2.08 .46 .40;k6 -2.08 .34 .40;k7 -2.24 .34 .40;k8 -2.24 .22 .40;k9 -1.80 .22 .40;k10 -1.80 .32 .40;w1 -1.98 .92 .50;w2 -1.55 .92 .50;w3 -1.98 .80 .50;w4 -1.55 .80 .50;comp -1.80 .53 .50;uTL -3.55 1.35 .56;uBR -1.55 .05 .56;rTL 2.42 1.73 .14;rBR 3.52 .88 .14;coT .35 1.28 .28;coB .35 .47 .28;coR .56 .9 .28;sepT 1.35 1.98 .24;lcd .35 1.95 .51;bayTL -2.26 1.26 .5;bayBR -1.60 .14 .5";
 static P vol(int mat,Car.Vol v,double x,double y,double z){P p=new P();p.type=4;p.mat=mat;p.vol=v;p.cx=x;p.cy=y;p.cz=z;double hz=v.z0+(v.nz-1)*v.c;p.lo=new double[]{x+v.x0,y+v.y0,z+(v.mirror?-hz:v.z0)};p.hi=new double[]{x+v.x0+(v.nx-1)*v.c,y+v.y0+(v.ny-1)*v.c,z+hz};L.add(p);return p;}
 // Ladeplatz: Wallbox an der Wand, Kombi davor, Kabel dazwischen
 static final double EX=-.33,EZ=1.22,BX=-3.02,BY=1.52;static List<double[]> CABLE=new ArrayList<>();
 static double[][] spline(int S,double[]... p){List<double[]> o=new ArrayList<>();for(int i=0;i<p.length-1;i++){double[] a=p[Math.max(0,i-1)],b=p[i],c=p[i+1],d=p[Math.min(p.length-1,i+2)];for(int k=0;k<S;k++){double t=k/(double)S,t2=t*t,t3=t2*t;double[] r=new double[3];for(int j=0;j<3;j++)r[j]=.5*(2*b[j]+(c[j]-a[j])*t+(2*a[j]-5*b[j]+4*c[j]-d[j])*t2+(3*b[j]-a[j]-3*c[j]+d[j])*t3);o.add(r);}}o.add(p[p.length-1]);return o.toArray(new double[0][]);}
 static void cable(double r,double[][] q){for(int i=1;i<q.length;i++)cap(RUBBER,q[i-1][0],q[i-1][1],q[i-1][2],q[i][0],q[i][1],q[i][2],r);Collections.addAll(CABLE,q);}
 static void scene3(){double z=.06,x=BX,y=BY;
  box(WHITE,x,y,.12,.70,.92,.21,.10);box(DARK,x,y+.055,.2235,.53,.62,.014,.07);ring(GLASS,x,y+.10,.2325,.15,.007);box(DARK,x,y-.475,.12,.17,.07,.13,.02);
  pipe(STEEL,.022,.12,v(4.9,3.12,z),v(x,3.12,z),v(x,y+.46,z));gland(BLACKM,STEEL,x,y+.465,z,1,1,1.25);
  for(double k:new double[]{-1.7,-.2,1.3,2.8})box(STEEL,k,3.12,.05,.026,.092,.075,.005);box(STEEL,x,2.45,.05,.092,.026,.075,.005);
  if(!PARKED){for(int i=0;i<4;i++){double R=.27-.012*i;double[][] c=new double[49][];for(int k=0;k<=48;k++){double a=k*Math.PI/24+Math.PI/2;c[k]=v(x+R*Math.cos(a)+.006*i,y-.50+R*1.1*Math.sin(a)-.20,.07+.036*i);}cable(.017,c);}
   cable(.017,spline(10,v(x+.0,y-.49,.13),v(x-.03,y-.58,.16),v(x-.15,y-.52,.19)));box(DARK,x+.45,y-.02,.09,.085,.20,.14,.03);box(BLACKM,x+.45,y-.13,.10,.055,.10,.09,.02);cable(.017,spline(10,v(x+.45,y-.17,.10),v(x+.43,y-.40,.12),v(x+.27,y-.62,.16)));CABLE.clear();return;}
  Car.Vol b=Car.body(),w=Car.wheel();vol(CAR,b,EX,0,EZ);for(int k=0;k<2;k++)vol(WHEEL,w,EX+k*Car.WB,Car.R,EZ+.905);
  // Spiegel, Dachreling, Antenne
  double[] a=Car.m(2222,866);double mx=EX+a[0],my=a[1];CAR0=L.size();
  box(GLOSS,mx-.004,my+.018,EZ+1.01,.262,.128,.150,.058,rotZ(-.05));box(CARMIR,mx-.006,my+.006,EZ+1.012,.270,.012,.156,.005,rotZ(-.05));box(GLOSS,mx+.055,my-.052,EZ+.925,.150,.040,.15,.018,rotZ(-.02));
  double[][] rail={Car.m(778,668),Car.m(860,650),Car.m(1110,628),Car.m(1510,609),Car.m(1700,615),Car.m(1790,630),Car.m(1826,643)};for(int s=-1;s<=1;s+=2){double[][] rr=new double[rail.length][];for(int i=0;i<rail.length;i++)rr[i]=v(EX+rail[i][0],rail[i][1]-.006,EZ+s*.60);double[][] c=spline(8,rr);for(int i=1;i<c.length;i++)cap(GLOSS,c[i-1][0],c[i-1][1],c[i-1][2],c[i][0],c[i][1],c[i][2],.0125);}
  double[] fin=Car.m(870,640);for(int i=0;i<7;i++)cap(GLOSS,EX+fin[0]-.035+i*.016,fin[1]-.02,EZ,EX+fin[0]-.055+i*.014,fin[1]+.046-i*.0085,EZ,.010-.0008*i);
  // Innenraum (nur durch die Scheiben sichtbar)
  List<P> keep=L;L=new ArrayList<>();double e=EX;for(int s=-1;s<=1;s+=2){double z0=EZ+s*.37;box(SEAT,e+1.30,.98,z0,.15,.62,.46,.06,rotZ(.24));box(SEAT,e+1.205,1.335,z0,.10,.17,.27,.045,rotZ(.18));for(int k=-1;k<=1;k+=2)cap(STEEL,e+1.235,1.20,z0+k*.05,e+1.21,1.30,z0+k*.05,.006);box(SEAT,e+1.55,.72,z0,.50,.16,.48,.06,rotZ(.10));
   box(SEAT,e+.36,1.24,z0-.02*s,.10,.13,.26,.04,rotZ(.2));}
  box(SEAT,e+.42,.95,EZ,.16,.60,1.30,.06,rotZ(.26));box(TRIM,e+2.42,1.045,EZ,.62,.13,1.42,.05,rotZ(-.03));box(TRIM,e+2.10,.96,EZ-.37,.10,.10,.10,.03);box(LCDC,e+2.06,1.10,EZ,.014,.20,.36,.006,rotZ(.16));
  {double q=.38;double[] c={e+1.93,1.045,EZ-.37};double[] pr=null;for(int k=0;k<=40;k++){double wa=k*Math.PI/20,u=.182*Math.cos(wa),t=.182*Math.sin(wa);double[] n={c[0]-u*Math.sin(q),c[1]+u*Math.cos(q),c[2]+t};if(pr!=null)cap(TRIM,pr[0],pr[1],pr[2],n[0],n[1],n[2],.0155);pr=n;}box(TRIM,c[0]+.01,c[1],c[2],.05,.13,.15,.02,rotZ(q));}
  box(TRIM,e+2.08,1.36,EZ,.03,.06,.22,.015);CABIN=L.toArray(new P[0]);L=keep;BODY=b;
  // Ladeanschluss: offene Klappe, Dose, Stecker
  double[] f=Car.FLAP();double fx=EX+f[0],fy=f[1],fz=EZ+.915;box(CARLACK,fx+.150,fy,fz+.085,.012,.160,.17,.005,rotY(.18));
  box(DARK,fx-.02,fy,fz+.012,.125,.125,.05,.055);box(DARK,fx-.02,fy-.004,fz+.085,.088,.098,.16,.034);box(BLACKM,fx-.02,fy-.052,fz+.165,.060,.13,.062,.026,rotX(-.35));
  cable(.017,spline(14,v(fx-.02,fy-.115,fz+.185),v(fx-.07,fy-.21,fz+.235),v(fx-.27,fy-.50,fz+.27),v(fx-.58,.20,fz+.26),v(fx-.98,.025,fz+.14),v(-2.05,.018,1.75),v(-2.62,.018,1.25),v(-2.86,.05,.62),v(x-.03,.40,.24),v(x,.80,.14),v(x,y-.49,.12)));
 }
 static P[] CABIN;static Car.Vol BODY;static int CAR0;static final int SEAT=24,TRIM=25,LCDC=26,CARMIR=27;
 /** Gedachtes Studio auf der Kameraseite: weiches Oberlicht und ein schmales Lichtband für ruhige Spiegelungen */
 static double studio(double dx,double dy,double dz){if(PHONE){double q=Math.abs(dx);return dy<0?.02:.020+.26*Car.ss(.05,.8,dy)+1.7*Car.ss(.235,.275,dy)*(1-Car.ss(.29,.34,dy))*(1-Car.ss(.10,.62,q))+1.3*Car.ss(.46,.54,dy)*(1-Car.ss(.76,.88,dy))*(1-Car.ss(.25,.85,q));}if(dy<0)return.02;double q=Math.abs(dx+.1),k=.020+.26*Car.ss(.05,.8,dy);k+=4.2*Car.ss(.245,.262,dy)*(1-Car.ss(.300,.320,dy))*(1-Car.ss(.55,.85,q));k+=1.9*Car.ss(.47,.52,dy)*(1-Car.ss(.80,.88,dy))*(1-Car.ss(.60,.90,q));return k;}
 /** Blick durch die Scheibe: trifft Sitze, Lenkrad oder Verkleidung oder verlässt den Wagen durch das Fenster gegenüber. Liefert Lichtdurchlass, 0 = Treffer (Farbe in col) */
 static double cabin(double x,double y,double z,double dx,double dy,double dz,H h,double[] m,double[] col,double[] ex){double te=BODY.exit(x-EX,y,z-EZ,dx,dy,dz),t=te;P q=null;for(P p:CABIN){double u=hit(p,x,y,z,dx,dy,dz);if(u>1e-4&&u<t){t=u;q=p;}}
  h.x=x+t*dx;h.y=y+t*dy;h.z=z+t*dz;ex[0]=h.x;ex[1]=h.y;ex[2]=h.z;ex[3]=t;double lx=h.x-EX,ly=h.y;if(q==null){double w=Car.tint(lx,ly);if(w>0&&Math.abs(h.z-EZ)>.45)return w;h.nx=0;h.ny=0;h.nz=1;set(m,.05,.05,.052,.8,.03,0);}else{h.p=q;normal(h);if(q.mat==SEAT)set(m,.085,.085,.09,.7,.04,0);else if(q.mat==LCDC)set(m,.03,.035,.05,.2,.04,0);else if(q.mat==STEEL)set(m,.4,.4,.42,.3,.04,0);else set(m,.045,.045,.048,.5,.04,0);}
  double a=2.0*(.40+.42*Math.max(0,h.ny)+.34*Math.abs(h.nz)+.18*Math.max(0,h.nx))*Car.ss(.70,1.32,ly)+.02;for(int i=0;i<3;i++)col[i]=(m[i]+.012)*a;return 0;}
 static final int CARLACK=23;static double[] rotY(double a){double c=Math.cos(a),s=Math.sin(a);return new double[]{c,0,s,0,1,0,-s,0,c};}
 static void scene2(){double z=.12;
  // Außengerät, rechts aufgeschnitten
  double fx=-2.92,fy=.70;box(DARK,-2.905,.70,.34,1.26,1.26,.42,.03);box(WHITE,-2.55,1.36,.34,2.02,.055,.46,.018);box(WHITE,-3.545,.70,.34,.05,1.32,.46,.018);box(WHITE,-1.565,.70,.34,.05,1.32,.46,.018);box(WHITE,-2.55,.07,.34,2.0,.05,.44,.012);box(WHITE,-2.26,.70,.545,.045,1.26,.04,.01);
  for(int s=-1;s<=1;s+=2)box(RUBBER,-2.55+s*.75,.022,.34,.16,.045,.38,.01);
  cylZ(BLACKM,fx,fy,.553,.47,.010);if(SL)ring(STEEL,fx,fy,.572,.485,.011);if(BL)for(int k=0;k<5;k++){double a=k*2*Math.PI/5+.3-ANG;double[] m=mul(rotZ(a),rotX(.45));box(BLADE,fx+Math.cos(a)*.24,fy+Math.sin(a)*.24,.575,.385,.185,.009,.003,m);}if(BL)cylZ(DARK,fx,fy,.590,.08,.014);
  if(SL)for(int i=0;i<24;i++)box(BLACKM,-2.90,.135+i*.0492,.622,1.22,.0095,.020,.004);
  box(BLACKM,-1.91,.70,.12,.66,1.24,.02,.004);box(DARK,-1.60,.70,.32,.012,1.22,.40,.003);box(DARK,-2.27,.70,.32,.012,1.22,.40,.003);
  cap(DARK,-1.80,.42,.36,-1.80,.64,.36,.115);box(STEEL,-1.80,.53,.36,.236,.018,.236,.112);box(RUBBER,-1.80,.135,.36,.22,.05,.22,.01);cap(STEEL,-1.80,.16,.36,-1.80,.34,.36,.03);box(BRASS,-1.80,.765,.36,.05,.03,.05,.008);
  box(STEEL,-2.08,.73,.36,.17,.52,.11,.012);for(int i=0;i<16;i++)box(RUBBER,-2.08,.50+i*.0307,.4155,.166,.004,.003,.001);box(STEEL,-2.08,.73,.42,.10,.46,.008,.003);
  box(BRASS,-2.165,.34,.38,.055,.055,.055,.01);box(BLACKM,-2.165,.40,.38,.045,.07,.045,.012);
  double q=.38,rr=.0165;pipe(COPPER,rr,.05,v(-1.80,.76,q),v(-1.80,1.12,q),v(-2.08,1.12,q),v(-2.08,.98,q));pipe(COPPER,rr,.05,v(-2.08,.47,q),v(-2.08,.34,q),v(-2.27,.34,q));pipe(COPPER,rr,.05,v(-2.27,.22,q),v(-1.88,.22,q),v(-1.80,.22,q),v(-1.80,.32,q));
  for(double y:new double[]{.92,.80}){pipe(COPPER,.021,.05,v(-2.0,y,.47),v(-1.59,y,.47));pipe(COPPER,.021,.05,v(-1.60,y,z),v(-1.44,y,z));gland(STEEL,COPPER,-1.54,y,z,0,1,1.15);}
  // Wasserleitungen
  double w=.022;pipe(COPPER,w,.09,v(-1.5,.92,z),v(-1.05,.92,z),v(-1.05,1.20,z));pipe(COPPER,w,.09,v(-1.05,1.3,z),v(-1.05,2.50,z),v(1.24,2.50,z),v(1.24,1.0,z));pipe(COPPER,w,.09,v(-1.0,1.25,z),v(-.02,1.25,z));
  pipe(COPPER,w,.09,v(-1.5,.80,z),v(-.70,.80,z),v(-.70,.25,z),v(-.02,.25,z));pipe(COPPER,w,.09,v(-.70,.50,z),v(-.02,.50,z));pipe(COPPER,w,.09,v(.70,.25,z),v(1.30,.25,z));box(BRASS,-.70,.50,z,.062,.062,.062,.012);
  pipe(COPPER,w,.09,v(1.46,1.0,z),v(1.46,1.60,z),v(2.45,1.60,z));pipe(COPPER,w,.09,v(1.40,.30,z),v(1.71,.30,z),v(1.71,.98,z),v(2.45,.98,z));pipe(COPPER,w,.09,v(1.90,.98,z),v(1.90,1.60,z));box(BRASS,1.90,.98,z,.062,.062,.062,.012);
  for(double y:new double[]{1.25,.50,.25})gland(STEEL,COPPER,-.055,y,z,0,-1,1.15);gland(STEEL,COPPER,.755,.25,z,0,1,1.15);gland(STEEL,COPPER,1.24,1.008,z,1,1,1.15);gland(STEEL,COPPER,1.46,1.008,z,1,1,1.15);gland(STEEL,COPPER,2.42,1.60,z,0,-1,1.1);gland(STEEL,COPPER,2.42,.98,z,0,-1,1.1);
  // Umschaltventil und Mischer: Messingkörper mit Stellantrieb
  for(double[] m:new double[][]{{-1.05,1.25},{1.90,1.60}}){box(BRASS,m[0],m[1],z,.10,.10,.085,.02);cylZ(BRASS,m[0],m[1],z+.05,.032,.02);box(DARK,m[0],m[1],z+.115,.135,.115,.09,.02);box(GLASS,m[0],m[1]+.03,z+.1625,.05,.010,.006,.002);cylZ(GREY,m[0],m[1]-.022,z+.163,.017,.005);}
  // Heizkreispumpe
  box(STEEL,2.10,1.60,z,.022,.085,.085,.008);box(STEEL,2.24,1.60,z,.022,.085,.085,.008);cylZ(GREY,2.17,1.60,z,.075,.05);cylZ(DARK,2.17,1.60,z+.09,.068,.055);cylZ(GREY,2.17,1.60,z+.147,.052,.004);box(GLASS,2.17,1.60,z+.152,.05,.022,.004,.003);
  // Speicherturm mit Einblick
  double tx=.35;box(WHITE,tx,1.955,.28,.80,.29,.44,.028);box(WHITE,tx,.205,.28,.80,.29,.44,.028);box(WHITE,-.0025,1.075,.28,.095,1.50,.44,.02);box(WHITE,.7025,1.075,.28,.095,1.50,.44,.02);box(BLACKM,tx,.03,.28,.74,.06,.40,.008);box(DARK,tx,1.075,.075,.66,1.50,.02,.004);
  for(int s=-1;s<=1;s+=2)box(DARK,tx+s*.301,1.075,.27,.008,1.46,.38,.002);box(DARK,tx,1.808,.27,.60,.008,.38,.002);box(DARK,tx,.342,.27,.60,.008,.38,.002);
  double hw=.28,yb=.35,yt=1.80,c=.07,zf=.500;double[][] rim={v(tx,yt,zf),v(tx+hw,yt,zf),v(tx+hw,yb,zf),v(tx-hw,yb,zf),v(tx-hw,yt,zf),v(tx,yt,zf)};pipe(STEEL,.013,c,rim);
  box(DARK,tx,1.96,.5025,.26,.13,.010,.012);box(LCD,tx,1.96,.5085,.13,.055,.004,.003);
  double[] pr=null;int n=9*40;for(int i=0;i<=n;i++){double t=i/(double)n,a=t*9*2*Math.PI;double[] h=v(tx+.195*Math.cos(a),.50+.75*t,.28+.13*Math.sin(a));if(pr!=null)cap(COPPER,pr[0],pr[1],pr[2],h[0],h[1],h[2],.0165);pr=h;}
  pipe(COPPER,.0165,.03,v(.05,1.25,.28),v(tx+.195,1.25,.28));pipe(COPPER,.0165,.03,v(.05,.50,.28),v(tx+.195,.50,.28));cap(STEEL,tx,1.35,.12,tx,1.35,.30,.012);
  // Trennspeicher
  {double bx=1.35,bz=.32,R=.26;cylY(BLACKM,bx,.025,bz,R-.03,.025);cylY(WHITE,bx,.52,bz,R,.47);for(int k=1;k<=6;k++){double a=k*Math.PI/12;cylY(WHITE,bx,.99+.018*Math.sin(a),bz,R-.018*(1-Math.cos(a)),.002+.004);}cylY(WHITE,bx,.995,bz,R-.02,.013);cylY(RUBBER,bx,.93,bz,R+.0012,.0022);cylY(RUBBER,bx,.10,bz,R+.0012,.0022);box(DARK,bx,.52,bz+R+.002,.05,.56,.012,.02);}
  // Heizkörper
  double hx=2.97,hy=1.305;box(WHITE,hx,hy,.115,1.10,.85,.045,.02);for(int i=0;i<27;i++)box(WHITE,hx+(i-13)*.0385,hy,.142,.027,.77,.022,.010);box(WHITE,hx,hy+.42,.09,1.11,.03,.12,.01);for(int i=0;i<40;i++)box(RUBBER,hx+(i-19.5)*.026,hy+.436,.09,.012,.004,.07,.001);
  cap(WHITE,3.56,hy+.30,.115,3.62,hy+.30,.115,.032);box(STEEL,3.53,hy+.30,.115,.03,.04,.04,.008);
  double[][] cl={{-1.05,1.7,1},{-1.05,2.2,1},{-.5,2.5,0},{.35,2.5,0},{.95,2.5,0},{-.5,1.25,0},{-1.22,.92,0},{-.9,.8,0},{.93,.25,0},{2.33,1.6,0},{2.2,.98,0},{1.24,1.75,1},{1.71,.62,1}};for(double[] k:cl){if(k[2]==1)box(STEEL,k[0],k[1],.075,.085,.022,.14,.004);else box(STEEL,k[0],k[1],.075,.022,.085,.14,.004);}
 }
 static void scene(){
  // PV: vier gerahmte Module auf Schienen, leicht nach hinten gekippt
  double tilt=-.13;double[] R=rotX(tilt);double pcx=-2.72,pcy=2.52,pcz=.36;
  for(int i=0;i<4;i++){double x=pcx+(i-1.5)*.395;double[] f=off(R,0,0,0);
   box(FRAME,x,pcy,pcz,.385,.92,.032,.004,R);double[] o=off(R,0,0,.0125);box(PV,x,pcy+o[1],pcz+o[2],.367,.902,.012,.002,R);}
  for(int s=-1;s<=1;s+=2){double[] o=off(R,0,s*.27,-.035);box(STEEL,pcx,pcy+o[1],pcz+o[2],1.66,.035,.035,.004,R);for(int k=-1;k<=1;k+=2){double z=pcz+o[2];cap(STEEL,pcx+k*.62,pcy+o[1],0,pcx+k*.62,pcy+o[1],z,.013);box(STEEL,pcx+k*.62,pcy+o[1],.008,.09,.09,.014,.004);}}
  // Wechselrichter
  box(WHITE,-1.0,2.57,.125,.66,.50,.17,.028);box(DARK,-1.0,2.285,.115,.60,.07,.14,.012);box(BLACKM,-1.0,2.57,.03,.5,.4,.05,.01);box(RUBBER,-1.0,2.425,.2105,.60,.004,.004,.001);box(GLASS,-1.0,2.735,.2085,.16,.018,.008,.003);
  for(int i=0;i<26;i++)box(STEEL,-1.0+(i-12.5)*.022,2.826,.115,.006,.03,.12,.002);
  for(int i=-2;i<=2;i++)cap(RUBBER,-1.0+i*.09,2.26,.115,-1.0+i*.09,2.225,.115,.016);
  // Speicher: Leistungsteil + 3 Module auf Sockel
  double bx=-1.0;box(BLACKM,bx,.03,.17,.60,.06,.18,.008);double y=.06;for(int i=0;i<3;i++){box(WHITE,bx,y+.165,.18,.68,.322,.21,.02);box(RUBBER,bx,y+.333,.18,.655,.012,.19,.002);box(GLASS,bx,y+.165,.2855,.50,.262,.006,.012);y+=.336;}
  box(WHITE,bx,y+.10,.18,.68,.196,.21,.02);box(GLASS,bx,y+.10,.2865,.012,.11,.006,.002);
  // Notstrom-Umschalter
  box(WHITE,.85,2.57,.12,.50,.62,.17,.03);box(DARK,.85,2.79,.2055,.40,.07,.006,.003);box(GLASS,.85,2.79,.2105,.10,.012,.005,.002);box(RUBBER,.85,2.40,.2055,.46,.004,.004,.001);cylZ(STEEL,.85,2.33,.207,.018,.006);
  // Netz: Zählerschrank mit Fenster und Zähler
  double nx=2.75;box(GREY,nx,2.55,.10,.62,.80,.20,.012);box(RUBBER,nx,2.55,.2005,.575,.755,.004,.001);box(GREY,nx,2.55,.206,.565,.745,.012,.006);
  box(DARK,nx,2.68,.2125,.36,.40,.010,.012);box(WHITE,nx,2.68,.2165,.20,.27,.014,.012);box(LCD,nx,2.745,.2245,.14,.055,.004,.003);box(DARK,nx,2.63,.2245,.05,.02,.004,.002);box(GLASS,nx-.045,2.63,.2245,.012,.012,.004,.002);box(GLASS,nx+.045,2.63,.2245,.012,.012,.004,.002);
  cylZ(STEEL,nx+.235,2.42,.214,.017,.008);box(DARK,nx+.235,2.42,.2225,.006,.02,.003,.001);
  // Haus: Verteiler mit Sicherungsreihen
  double hx=.85,hy=1.27;box(WHITE,hx,hy+.305,.075,.56,.05,.15,.012);box(WHITE,hx,hy-.305,.075,.56,.05,.15,.012);box(WHITE,hx-.255,hy,.075,.05,.66,.15,.012);box(WHITE,hx+.255,hy,.075,.05,.66,.15,.012);box(GREY,hx,hy,.05,.47,.57,.07,.004);
  for(int r=0;r<3;r++){double ry=hy+(1-r)*.185;box(DARK,hx,ry,.087,.43,.095,.006,.002);for(int i=0;i<14;i++){double x=hx+(i-6.5)*.0295;if(r==2&&i>9)continue;box(WHITE,x,ry,.10,.0275,.083,.035,.003);box(r==0&&i<3?STEEL:DARK,x,ry+.004,.1235,.013,.026,.022,.003);}}
  // Steckdosen
  box(WHITE,-.12,1.27,.012,.27,.095,.022,.010);for(int i=-1;i<=1;i++){cylZ(GREY,-.12+i*.082,1.27,.022,.030,.0035);cylZ(DARK,-.12+i*.082,1.27,.0235,.0265,.0028);for(int s=-1;s<=1;s+=2)cylZ(BLACKM,-.12+i*.082+s*.009,1.27,.025,.0032,.003);}
  // Wallbox mit Kabel
  double wx=.85;box(WHITE,wx,.47,.075,.27,.37,.13,.045);box(DARK,wx,.50,.1395,.20,.22,.012,.03);ring(GLASS,wx,.52,.1465,.045,.0035);box(DARK,wx,.285,.075,.10,.05,.08,.012);
  if(PLUG){cable(.011,spline(12,v(wx,.265,.08),v(wx-.005,.15,.13),v(wx-.03,.035,.27),v(wx-.075,.012,.62),v(wx-.13,.012,1.3),v(wx-.16,.012,2.2),v(wx-.15,.012,3.4)));StringBuilder q=new StringBuilder(PT);int i=0;for(double[] c:CABLE)q.append(String.format(Locale.US,";w%d %f %f %f",i++,c[0],c[1],c[2]));PT=q.toString();}
  double[] pr=null;for(int i=0;!PLUG&&i<=60;i++){double t=i/60.0,a=t*Math.PI*2*1.0;double[] c={wx+.02+.0*t+Math.sin(a)*.115*(t<.02?0:1),.275-.09*(1-Math.cos(a)) ,.10+.05*t};if(pr!=null)cap(RUBBER,pr[0],pr[1],pr[2],c[0],c[1],c[2],.011);pr=c;}
  // Speicherturm (Warmwasser/Hydraulik)
  double tx=1.68;box(WHITE,tx,.80,.24,.46,1.52,.42,.03);box(BLACKM,tx,.025,.24,.42,.05,.38,.006);box(DARK,tx,1.30,.4525,.24,.14,.010,.012);box(LCD,tx,1.30,.4585,.12,.06,.004,.003);box(RUBBER,tx,1.08,.4505,.425,.004,.004,.001);
  // Wärmepumpe außen
  double px=2.88;box(DARK,px,.50,.34,.98,.86,.40,.035);box(WHITE,px,.955,.34,1.0,.05,.42,.018);for(int s=-1;s<=1;s+=2){box(WHITE,px+s*.475,.50,.34,.05,.90,.42,.018);box(RUBBER,px+s*.33,.035,.34,.10,.07,.36,.012);}
  cylZ(BLACKM,px,.51,.535,.335,.010);if(SL)ring(STEEL,px,.51,.552,.345,.010);if(BL)for(int k=0;k<5;k++){double a=k*2*Math.PI/5+.3-ANG;double[] m=mul(rotZ(a),rotX(.45));box(BLADE,px+Math.cos(a)*.17,.51+Math.sin(a)*.17,.553,.27,.13,.008,.003,m);}if(BL)cylZ(DARK,px,.51,.565,.06,.012);
  if(SL)for(int i=0;i<17;i++)box(BLACKM,px,.12+i*.0488,.592,.90,.0095,.020,.004);
  DEV=L.size();if(PHONE)return;
  // Leitungen
  double z=.05,r=.017;
  pipe(STEEL,r,.07,new double[]{-1.96,2.57,z},new double[]{-1.30,2.57,z});
  pipe(STEEL,r,.07,new double[]{-1.0,2.24,z},new double[]{-1.0,1.2,z});
  pipe(STEEL,r,.07,new double[]{-.70,2.57,z},new double[]{.62,2.57,z});
  pipe(STEEL,r,.07,new double[]{1.08,2.57,z},new double[]{2.46,2.57,z});
  pipe(STEEL,r,.07,new double[]{.85,2.28,z},new double[]{.85,1.56,z});
  pipe(STEEL,r,.07,new double[]{.60,1.27,z},new double[]{-.0,1.27,z});
  pipe(STEEL,r,.07,new double[]{.85,.98,z},new double[]{.85,.63,z});
  pipe(STEEL,r,.09,new double[]{1.10,1.27,z},new double[]{1.27,1.27,z},new double[]{1.27,1.92,z},new double[]{2.88,1.92,z},new double[]{2.88,.9,z});
  pipe(COPPER,.022,.07,new double[]{1.88,.62,.30},new double[]{2.42,.62,.30});pipe(COPPER,.022,.07,new double[]{1.88,.50,.30},new double[]{2.42,.50,.30});
  box(DARK,-1.885,2.57,.045,.085,.13,.075,.012);gland(BLACKM,STEEL,-1.843,2.57,z,0,1,1);
  gland(BLACKM,STEEL,-1.33,2.57,z,0,-1,1);gland(BLACKM,STEEL,-.67,2.57,z,0,1,1);gland(BLACKM,STEEL,.60,2.57,z,0,-1,1);gland(BLACKM,STEEL,1.10,2.57,z,0,1,1);gland(BLACKM,STEEL,2.44,2.57,z,0,-1,1);
  gland(BLACKM,STEEL,-1.0,2.235,z+.03,1,-1,1);gland(BLACKM,STEEL,-1.0,1.275,z+.01,1,1,1);gland(BLACKM,STEEL,.85,2.255,z,1,-1,1);gland(BLACKM,STEEL,.85,1.60,z,1,1,1);
  gland(BLACKM,STEEL,.57,1.27,z,0,-1,1);gland(BLACKM,STEEL,.015,1.27,z,0,1,1);gland(BLACKM,STEEL,1.13,1.27,z,0,1,1);gland(BLACKM,STEEL,.85,.94,z,1,-1,1);gland(BLACKM,STEEL,.85,.655,z,1,1,1);gland(BLACKM,STEEL,2.88,1.005,z,1,1,1);
  for(double yy:new double[]{.62,.50}){gland(STEEL,COPPER,1.91,yy,.30,0,1,1.05);gland(STEEL,COPPER,2.38,yy,.30,0,-1,1.05);}
  double[][] cl={{-1.6,2.57,0},{-.25,2.57,0},{.2,2.57,0},{1.5,2.57,0},{2.05,2.57,0},{-1.0,1.75,1},{.85,1.92,1},{.35,1.27,0},{.85,.8,1},{1.27,1.6,1},{1.75,1.92,0},{2.35,1.92,0},{2.88,1.45,1}};for(double[] c:cl)clamp(c[0],c[1],c[2]==1);
  if(WATER)water();
 }
 // Hauswasserstation unter den PV-Modulen: Absperrhahn, Wasseruhr, Filter, Rohr nach unten
 static final boolean WATER="1".equals(System.getProperty("water"));static final int BLUE=30;
 static void water(){double y=PHONE?1.144:1.0,z=.13,r=.023,mx=-2.985,fx=-2.575,vx=-3.425,ex=-2.36;
  pipe(STEEL,r,.075,v(-4.1,y,z),v(ex,y,z),v(ex,-.05,z));
  box(STEEL,-3.60,y,z/2,.024,.090,z+.03,.004);box(STEEL,ex,.46,z/2,.090,.024,z+.03,.004);cylY(STEEL,ex,.008,z,.056,.008);cylY(STEEL,ex,.022,z,.036,.008);
  // Hahn mit Hebel in Rohrrichtung (offen)
  cap(BRASS,vx-.05,y,z,vx+.05,y,z,.043);for(int s=-1;s<=1;s+=2)box(BRASS,vx+s*.090,y,z,.038,.090,.090,.014);cylZ(BRASS,vx,y,z+.052,.025,.026);box(BLUE,vx+.060,y,z+.088,.20,.038,.016,.007);cylZ(STEEL,vx,y,z+.099,.014,.005);
  // Wasseruhr: Messinggehäuse, blauer Ring, weißes Zifferblatt
  for(int s=-1;s<=1;s+=2){box(BRASS,mx+s*.245,y,z,.044,.100,.100,.016);cap(BRASS,mx+s*.12,y,z,mx+s*.225,y,z,.040);}
  cylZ(BRASS,mx,y,z,.172,.060);cylZ(BRASS,mx,y,z+.066,.184,.012);cylZ(BLUE,mx,y,z+.092,.194,.020);cylZ(WHITE,mx,y,z+.1065,.166,.0085);ring(BLUE,mx,y,z+.113,.180,.013);
  box(DARK,mx,y+.045,z+.1155,.232,.062,.004,.004);
  // Filter: Kopf und dunkle Glastasse
  box(BRASS,fx-.106,y,z,.036,.092,.092,.014);box(BRASS,fx+.106,y,z,.036,.092,.092,.014);cylY(BRASS,fx,y+.005,z,.078,.058);cylY(DARK,fx,y+.082,z,.058,.020);cylY(BRASS,fx,y-.070,z,.087,.020);cylY(GLASS,fx,y-.215,z,.071,.126);cylY(STEEL,fx,y-.215,z,.0716,.004);cylY(BRASS,fx,y-.350,z,.046,.014);cylY(BRASS,fx,y-.376,z,.016,.016);
  PT+=String.format(Locale.US,";q0 -3.75 %f %f;qh0 %f %f %f;qh1 %f %f %f;qm %f %f .245;qmR %f %f .245;qw %f %f .247;qwR %f %f .247;qmL %f %f .20;qmO %f %f .20;qf0 %f %f %f;qf1 %f %f %f;qg0 %f %f .19;qg1 %f %f .19;qe %f %f %f;qd %f .03 %f",y,z,vx-.11,y,z,vx+.11,y,z,mx,y,mx+.166,y,mx,y+.045,mx+.116,y+.076,mx-.267,y,mx+.267,y,fx-.124,y,z,fx+.124,y,z,fx,y-.09,fx,y-.341,ex,y,z,ex,z);}
 static void gland(int m1,int m2,double x,double y,double z,int ax,int dir,double k){ // Verschraubung: Mutter am Gerät, schmalere Hülse zur Leitung
  double a=.062*k,b=.048*k,l1=.026*k,l2=.030*k;for(int i=0;i<2;i++){double w=i==0?a:b,l=i==0?l1:l2,o=dir*(i==0?l1/2:l1+l2/2-.002);if(ax==0)box(i==0?m1:m2,x+o,y,z,l,w,w,.006*k);else box(i==0?m1:m2,x,y+o,z,w,l,w,.006*k);}}
 static double[] off(double[] m,double x,double y,double z){return new double[]{m[0]*x+m[1]*y+m[2]*z,m[3]*x+m[4]*y+m[5]*z,m[6]*x+m[7]*y+m[8]*z};}
 // --- BVH
 static P[] A;static double[] nb;static int[] nl,nr,ns,nc;static int nn;
 static int build(int s,int e){int id=nn++;double[] lo={1e9,1e9,1e9},hi={-1e9,-1e9,-1e9};for(int i=s;i<e;i++)for(int k=0;k<3;k++){lo[k]=Math.min(lo[k],A[i].lo[k]);hi[k]=Math.max(hi[k],A[i].hi[k]);}
  for(int k=0;k<3;k++){nb[id*6+k]=lo[k]-1e-4;nb[id*6+3+k]=hi[k]+1e-4;}if(e-s<=3){ns[id]=s;nc[id]=e-s;return id;}
  int ax=0;for(int k=1;k<3;k++)if(hi[k]-lo[k]>hi[ax]-lo[ax])ax=k;final int f=ax;Arrays.sort(A,s,e,Comparator.comparingDouble(p->p.lo[f]+p.hi[f]));int m=(s+e)/2;nl[id]=build(s,m);nr[id]=build(m,e);return id;}
 static class H{double t;P p;double nx,ny,nz,x,y,z;int light=-1;int mat;double u,v;int[] st=new int[64];}
 static double hit(P p,double ox,double oy,double oz,double dx,double dy,double dz){if(p.type==4&&p.turn!=0)return p.vol.march(oz-p.cz,oy-p.cy,-(ox-p.cx)*p.turn,dz,dy,-dx*p.turn);
  if(p.type==4)return p.vol.march(ox-p.cx,oy-p.cy,oz-p.cz,dx,dy,dz);
  if(p.type==0){double x=ox-p.cx,y=oy-p.cy,z=oz-p.cz;if(p.m!=null){double[] m=p.m;double a=m[0]*x+m[3]*y+m[6]*z,b=m[1]*x+m[4]*y+m[7]*z,c=m[2]*x+m[5]*y+m[8]*z;x=a;y=b;z=c;a=m[0]*dx+m[3]*dy+m[6]*dz;b=m[1]*dx+m[4]*dy+m[7]*dz;c=m[2]*dx+m[5]*dy+m[8]*dz;dx=a;dy=b;dz=c;}
   if(Math.abs(dx)<1e-9)dx=1e-9;if(Math.abs(dy)<1e-9)dy=1e-9;if(Math.abs(dz)<1e-9)dz=1e-9;
   double ix=1/dx,iy=1/dy,iz=1/dz,kx=Math.abs(ix)*(p.hx+p.r),ky=Math.abs(iy)*(p.hy+p.r),kz=Math.abs(iz)*(p.hz+p.r);double tn=Math.max(-ix*x-kx,Math.max(-iy*y-ky,-iz*z-kz)),tf=Math.min(-ix*x+kx,Math.min(-iy*y+ky,-iz*z+kz));if(tn>tf||tf<0)return -1;
   double qx=x+tn*dx,qy=y+tn*dy,qz=z+tn*dz;if(qx<0){x=-x;dx=-dx;qx=-qx;}if(qy<0){y=-y;dy=-dy;qy=-qy;}if(qz<0){z=-z;dz=-dz;qz=-qz;}
   qx-=p.hx;qy-=p.hy;qz-=p.hz;double a=Math.max(qx,qy),b=Math.max(qy,qz),c=Math.max(qz,qx);if(Math.min(a,Math.min(b,c))<0)return tn;
   double cx=x-p.hx,cy=y-p.hy,cz=z-p.hz,r2=p.r*p.r,t=1e20;double B=cx*dx+cy*dy+cz*dz,C=cx*cx+cy*cy+cz*cz-r2,h=B*B-C;if(h>0)t=-B-Math.sqrt(h);
   double aa=dy*dy+dz*dz;B=cy*dy+cz*dz;C=cy*cy+cz*cz-r2;h=B*B-aa*C;if(h>0){h=(-B-Math.sqrt(h))/aa;if(h>0&&h<t&&Math.abs(x+dx*h)<p.hx)t=h;}
   aa=dz*dz+dx*dx;B=cz*dz+cx*dx;C=cz*cz+cx*cx-r2;h=B*B-aa*C;if(h>0){h=(-B-Math.sqrt(h))/aa;if(h>0&&h<t&&Math.abs(y+dy*h)<p.hy)t=h;}
   aa=dx*dx+dy*dy;B=cx*dx+cy*dy;C=cx*cx+cy*cy-r2;h=B*B-aa*C;if(h>0){h=(-B-Math.sqrt(h))/aa;if(h>0&&h<t&&Math.abs(z+dz*h)<p.hz)t=h;}
   return t>1e19?-1:t;}
  if(p.type==1){double bx=p.bx-p.cx,by=p.by-p.cy,bz=p.bz-p.cz,ax=ox-p.cx,ay=oy-p.cy,az=oz-p.cz;double baba=bx*bx+by*by+bz*bz,bard=bx*dx+by*dy+bz*dz,baoa=bx*ax+by*ay+bz*az,rdoa=dx*ax+dy*ay+dz*az,oaoa=ax*ax+ay*ay+az*az;double a=baba-bard*bard,b=baba*rdoa-baoa*bard,c=baba*oaoa-baoa*baoa-p.r*p.r*baba,h=b*b-a*c;
   if(h>=0){double t=(-b-Math.sqrt(h))/a;double y=baoa+t*bard;if(y>0&&y<baba)return t;double qx,qy,qz;if(y<=0){qx=ax;qy=ay;qz=az;}else{qx=ax-bx;qy=ay-by;qz=az-bz;}b=dx*qx+dy*qy+dz*qz;c=qx*qx+qy*qy+qz*qz-p.r*p.r;h=b*b-c;if(h>0)return -b-Math.sqrt(h);}return -1;}
  if(p.type==3){double t=dy;dy=dz;dz=t;t=oy-p.cy;oy=oz-p.cz+p.cy;oz=t+p.cz;}
  double x=ox-p.cx,y=oy-p.cy,z=oz-p.cz,best=1e20;double a=dx*dx+dy*dy,b=x*dx+y*dy,c=x*x+y*y-p.r*p.r,h=b*b-a*c;if(h>0&&a>1e-12){double t=(-b-Math.sqrt(h))/a;if(t>1e-5&&Math.abs(z+t*dz)<p.hz)best=t;}
  if(Math.abs(dz)>1e-9)for(int s=-1;s<=1;s+=2){double t=(s*p.hz-z)/dz;if(t>1e-5&&t<best&&sq(x+t*dx)+sq(y+t*dy)<p.r*p.r)best=t;}return best>1e19?-1:best;}
 // Lichter: Rechtecke {cx,cy,cz, ux,uy,uz, vx,vy,vz, r,g,b}
 static double[][] LT={{-2.6,5.6,4.6, 1.9,0,0, 0,-.55,.75, 9,8.8,8.5},{3.4,5.2,3.6, 1.1,0,.35, 0,-.5,.6, 7.5,7.9,8.8},{0,4.35,.55, 3.6,0,0, 0,0,.10, 13,12.2,11}};
 static{if(EV)LT=new double[][]{{-2.6,7.4,4.2,1.9,0,0,0,-.35,.85,15,14.7,14.2},LT[1],{-.2,4.45,.55,4.6,0,0,0,0,.10,13,12.2,11}};}
 static{if(PHONE)LT=Phone.LIGHTS;}
 static double[][] LN;static double[] LA;
 static boolean isect(double ox,double oy,double oz,double dx,double dy,double dz,double max,H h,boolean shadow){
  h.t=max;h.p=null;h.light=-1;h.mat=-1;
  if(!shadow){if(dz<0){double t=-oz/dz;if(t>1e-5&&t<h.t){h.t=t;h.mat=WALL;h.nx=0;h.ny=0;h.nz=1;}}if(dy<0){double t=-oy/dy;if(t>1e-5&&t<h.t){h.t=t;h.mat=FLOOR;h.nx=0;h.ny=1;h.nz=0;}}
   for(int i=0;i<LT.length;i++){double[] l=LT[i],n=LN[i];double dn=dx*n[0]+dy*n[1]+dz*n[2];if(dn>=0)continue;double t=((l[0]-ox)*n[0]+(l[1]-oy)*n[1]+(l[2]-oz)*n[2])/dn;if(t<1e-4||t>h.t)continue;double x=ox+t*dx-l[0],y=oy+t*dy-l[1],z=oz+t*dz-l[2];double u=(x*l[3]+y*l[4]+z*l[5])/(l[3]*l[3]+l[4]*l[4]+l[5]*l[5]),v=(x*l[6]+y*l[7]+z*l[8])/(l[6]*l[6]+l[7]*l[7]+l[8]*l[8]);if(Math.abs(u)<1&&Math.abs(v)<1){h.t=t;h.light=i;h.u=u;h.v=v;}}}
  double ix=1/dx,iy=1/dy,iz=1/dz;int sp=0;h.st[sp++]=0;while(sp>0){int n=h.st[--sp];int o=n*6;double a=(nb[o]-ox)*ix,b=(nb[o+3]-ox)*ix,t0=Math.min(a,b),t1=Math.max(a,b);a=(nb[o+1]-oy)*iy;b=(nb[o+4]-oy)*iy;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));a=(nb[o+2]-oz)*iz;b=(nb[o+5]-oz)*iz;t0=Math.max(t0,Math.min(a,b));t1=Math.min(t1,Math.max(a,b));if(t1<Math.max(t0,0)||t0>h.t)continue;
   if(nc[n]>0){for(int i=ns[n];i<ns[n]+nc[n];i++){double t=hit(A[i],ox,oy,oz,dx,dy,dz);if(t>1e-5&&t<h.t){if(shadow)return true;h.t=t;h.p=A[i];h.light=-1;}}}else{h.st[sp++]=nl[n];h.st[sp++]=nr[n];}}
  if(shadow)return false;if(h.t>=max)return false;h.x=ox+h.t*dx;h.y=oy+h.t*dy;h.z=oz+h.t*dz;if(h.p!=null)normal(h);return true;}
 static void normal(H h){P p=h.p;h.mat=p.mat;double x=h.x-p.cx,y=h.y-p.cy,z=h.z-p.cz;if(p.type==4&&p.turn!=0){double[] n=p.vol.grad(z,y,-x*p.turn,p.mat==CAR?(h.y>1.36?.017:.0062):.0022);h.nx=-n[2]*p.turn;h.ny=n[1];h.nz=n[0];return;}if(p.type==4){double[] n=p.vol.grad(x,y,z,p.mat==CAR?(h.y>1.36?.017:.0062):.0022);h.nx=n[0];h.ny=n[1];h.nz=n[2];return;}if(p.type==0){double[] m=p.m;if(m!=null){double a=m[0]*x+m[3]*y+m[6]*z,b=m[1]*x+m[4]*y+m[7]*z,c=m[2]*x+m[5]*y+m[8]*z;x=a;y=b;z=c;}h.u=x/(p.hx+p.r);h.v=y/(p.hy+p.r);double a=Math.max(Math.abs(x)-p.hx,0)*Math.signum(x),b=Math.max(Math.abs(y)-p.hy,0)*Math.signum(y),c=Math.max(Math.abs(z)-p.hz,0)*Math.signum(z);double l=Math.sqrt(a*a+b*b+c*c)+1e-12;a/=l;b/=l;c/=l;if(m!=null){double[] w=off(m,a,b,c);a=w[0];b=w[1];c=w[2];}h.nx=a;h.ny=b;h.nz=c;}
  else if(p.type==1){double bx=p.bx-p.cx,by=p.by-p.cy,bz=p.bz-p.cz;double t=Math.max(0,Math.min(1,(x*bx+y*by+z*bz)/(bx*bx+by*by+bz*bz)));h.nx=(x-t*bx)/p.r;h.ny=(y-t*by)/p.r;h.nz=(z-t*bz)/p.r;}
  else if(p.type==3){if(Math.abs(Math.abs(y)-p.hz)<1e-5){h.nx=h.nz=0;h.ny=Math.signum(y);}else{double l=Math.sqrt(x*x+z*z);h.nx=x/l;h.nz=z/l;h.ny=0;}}
  else{if(Math.abs(Math.abs(z)-p.hz)<1e-5){h.nx=h.ny=0;h.nz=Math.signum(z);}else{double l=Math.sqrt(x*x+y*y);h.nx=x/l;h.ny=y/l;h.nz=0;}}}
 static double hash(int x,int y){int n=x*374761393+y*668265263;n=(n^(n>>>13))*1274126177;return((n^(n>>>16))&0xffffff)/16777215.0;}
 static double noise(double x,double y){int i=(int)Math.floor(x),j=(int)Math.floor(y);double f=x-i,g=y-j;f=f*f*(3-2*f);g=g*g*(3-2*g);return(hash(i,j)*(1-f)+hash(i+1,j)*f)*(1-g)+(hash(i,j+1)*(1-f)+hash(i+1,j+1)*f)*g;}
 static double fbm(double x,double y){return .5*noise(x,y)+.27*noise(x*2.1+7,y*2.1+3)+.15*noise(x*4.3+1,y*4.3)+.08*noise(x*9.1,y*9.1);}
 // Material: r,g,b, Rauheit, F0, metallisch
 static void mat(H h,double[] m){if(h.p!=null&&h.p.turn!=0){int q=h.p.turn;double[] n={h.nz,h.ny,-h.nx*q};double x=h.z-h.p.cz,y=h.y-h.p.cy,z=-(h.x-h.p.cx)*q;if(h.mat==CAR){Car.shade(x,y,z,m,n,PARKED);if(m[5]==2)set(m,.011,.0115,.0125,.06,.045,0);}else Car.shadeWheel(x,y,z,m,n);h.nx=-n[2]*q;h.ny=n[1];h.nz=n[0];return;}
 switch(h.mat){
  case BLUE:set(m,.022,.12,.36,.30,.045,0);break;case WHITE:set(m,.74,.745,.74,.32,.045,0);break;case DARK:set(m,.020,.021,.023,.28,.045,0);break;case BLACKM:set(m,.012,.012,.013,.5,.04,0);break;case RUBBER:set(m,.02,.02,.02,.6,.035,0);break;case GREY:set(m,.42,.435,.44,.42,.04,0);break;case FRAME:set(m,.03,.03,.032,.3,.05,0);break;case BLADE:set(m,.34,.35,.365,.36,.04,0);break;
  case STEEL:set(m,.52,.53,.54,.32,0,1);break;case COPPER:set(m,.86,.47,.30,.25,0,1);break;case BRASS:set(m,.80,.60,.28,.28,0,1);break;case GLASS:set(m,.05,.055,.06,.06,.06,0);break;case LCD:set(m,.30,.36,.30,.15,.05,0);break;
  case WALL:{double n=fbm(h.x*2.2,h.y*2.2),e=.004;double c=.098*(.86+.28*n);set(m,c*1.0,c*1.01,c*1.045,.75,.03,0);double s=38,a=fbm(h.x*s,h.y*s),bx=fbm((h.x+e)*s,h.y*s)-a,by=fbm(h.x*s,(h.y+e)*s)-a;bump(h,-bx*.55,-by*.55,0);break;}
  case FLOOR:{double n=fbm(h.x*1.3+4,h.z*1.3),k=fbm(h.x*9,h.z*9);double c=.075*(.75+.5*n);set(m,c,c*1.0,c*1.03,.20+.22*k,.05,0);break;}
  case PV:{double cx=(h.u*.5+.5)*3,cy=(h.v*.5+.5)*7,fx=cx-Math.floor(cx),fy=cy-Math.floor(cy);double g=Math.min(Math.min(fx,1-fx)*.122,Math.min(fy,1-fy)*.129);double bus=(fx*9)%1;if(g<.0011)set(m,.085,.088,.095,.12,.05,0);else{double v=.8+.4*hash((int)cx+(int)Math.floor(h.p.cx*50),(int)cy);double b=Math.abs(bus-.5)<.03?.05:0;set(m,.008*v+b,.011*v+b,.022*v+b,.10,.05,0);}break;}
  case CARMIR:set(m,.60,.61,.62,.2,.08,0);break;case GLOSS:set(m,.012,.012,.013,.10,.05,0);break;case CARLACK:Car.paint(m);break;
  case CAR:{double[] n={h.nx,h.ny,h.nz};Car.shade(h.x-h.p.cx,h.y-h.p.cy,h.z-h.p.cz,m,n,PARKED);h.nx=n[0];h.ny=n[1];h.nz=n[2];break;}case WHEEL:{double[] n={h.nx,h.ny,h.nz};Car.shadeWheel(h.x-h.p.cx,h.y-h.p.cy,h.z-h.p.cz,m,n);h.nx=n[0];h.ny=n[1];h.nz=n[2];break;}
  default:set(m,.5,.5,.5,.5,.04,0);}}
 static void set(double[] m,double r,double g,double b,double ro,double f,double me){m[0]=r;m[1]=g;m[2]=b;m[3]=ro;m[4]=f;m[5]=me;}
 static void bump(H h,double x,double y,double z){h.nx+=x;h.ny+=y;h.nz+=z;double l=Math.sqrt(h.nx*h.nx+h.ny*h.ny+h.nz*h.nz);h.nx/=l;h.ny/=l;h.nz/=l;}
 static double D(double nh,double a2){double d=nh*nh*(a2-1)+1;return a2/(Math.PI*d*d);}
 static double G1(double nv,double a2){return 2*nv/(nv+Math.sqrt(a2+(1-a2)*nv*nv));}
 static void brdf(double[] m,double nx,double ny,double nz,double vx,double vy,double vz,double lx,double ly,double lz,double[] o){double nl=nx*lx+ny*ly+nz*lz,nv=nx*vx+ny*vy+nz*vz;o[0]=o[1]=o[2]=o[3]=0;if(nl<=0||nv<=0)return;double hx=vx+lx,hy=vy+ly,hz=vz+lz,l=Math.sqrt(hx*hx+hy*hy+hz*hz);hx/=l;hy/=l;hz/=l;double nh=Math.max(0,nx*hx+ny*hy+nz*hz),vh=Math.max(1e-4,vx*hx+vy*hy+vz*hz),a=m[3]*m[3],a2=a*a,d=D(nh,a2),g=G1(nl,a2)*G1(nv,a2),fc=Math.pow(1-vh,5),s=d*g/(4*nl*nv);double ps=pspec(m,nv);for(int i=0;i<3;i++){double f0=m[5]>0?m[i]:m[4],F=f0+(1-f0)*fc;o[i]=s*F+(m[5]>0?0:(1-F)*m[i]/Math.PI);}o[3]=ps*d*nh/(4*vh)+(1-ps)*nl/Math.PI;}
 static double pspec(double[] m,double nv){if(m[5]>0)return 1;double F=m[4]+(1-m[4])*Math.pow(1-Math.max(0,nv),5);double al=(m[0]+m[1]+m[2])/3;return Math.max(.12,Math.min(.9,F/(F+al*(1-F))));}
 static double lpdf(int i,double t,double cos){return t*t/(cos*LA[i])/LT.length;}
 static void trace(double ox,double oy,double oz,double dx,double dy,double dz,SplittableRandom R,H h,double[] m,double[] f,double[] out,double[] aux){double tr=1,tg=1,tb=1,pdf=-1;out[0]=out[1]=out[2]=0;H sh=SH.get();
  double[] ex=new double[4];boolean first=true;for(int d=0;d<8;d++){if(!isect(ox,oy,oz,dx,dy,dz,1e9,h,false)){double k=.018+.16*Math.pow(Math.max(0,Math.min(1,dy*1.6+.12)),2);out[0]+=tr*k;out[1]+=tg*k*1.03;out[2]+=tb*k*1.12;return;}
   if(h.light>=0){double[] l=LT[h.light],n=LN[h.light];double w=1;if(pdf>0){double q=lpdf(h.light,h.t,-(dx*n[0]+dy*n[1]+dz*n[2]));w=pdf*pdf/(pdf*pdf+q*q);}if(d>0||!first){out[0]+=tr*l[9]*w;out[1]+=tg*l[10]*w;out[2]+=tb*l[11]*w;}return;}
   mat(h,m);double nx=h.nx,ny=h.ny,nz=h.nz;if(nx*dx+ny*dy+nz*dz>0){if(h.mat==WALL||h.mat==FLOOR){nx=0;ny=h.mat==FLOOR?1:0;nz=h.mat==WALL?1:0;}else{nx=-nx;ny=-ny;nz=-nz;}}
   if(m[5]==2){double c=Math.abs(dx*nx+dy*ny+dz*nz),F=.045+.955*Math.pow(1-c,5);F=Math.min(1,F*1.8);
    if(first){double q=2*(dx*nx+dy*ny+dz*nz),rx=dx-q*nx,ry=dy-q*ny,rz=dz-q*nz;double k=isect(h.x+nx*3e-3,h.y+ny*3e-3,h.z+nz*3e-3,rx,ry,rz,1e9,sh,false)?(sh.light>=0?.5:.03):.42*studio(rx,ry,rz);out[0]+=F*k;out[1]+=F*k*1.03;out[2]+=F*k*1.10;tr=tg=tb=1-F;}
    else if(R.nextDouble()<F){double q=2*(dx*nx+dy*ny+dz*nz);dx-=q*nx;dy-=q*ny;dz-=q*nz;ox=h.x+nx*3e-3;oy=h.y+ny*3e-3;oz=h.z+nz*3e-3;pdf=-1;if(first){first=false;aux[0]+=nx;aux[1]+=ny;aux[2]+=nz;aux[3]+=.04;aux[4]+=.04;aux[5]+=.04;aux[6]+=h.t;}continue;}
    double t1=m[0],dep=h.t;tr*=t1;tg*=t1;tb*=t1;double w=cabin(h.x+dx*.004,h.y+dy*.004,h.z+dz*.004,dx,dy,dz,sh,m,f,ex);
    if(w==0){out[0]+=tr*f[0];out[1]+=tg*f[1];out[2]+=tb*f[2];if(first){aux[0]+=sh.nx;aux[1]+=sh.ny;aux[2]+=sh.nz;aux[3]+=m[0];aux[4]+=m[1];aux[5]+=m[2];aux[6]+=dep+ex[3];}return;}
    tr*=w;tg*=w;tb*=w;ox=ex[0]+dx*.006;oy=ex[1]+dy*.006;oz=ex[2]+dz*.006;pdf=-1;continue;}
   if(EV&&d==0&&m[3]<.17&&m[5]==0&&(h.mat==CAR||h.mat==GLOSS||h.mat==WHEEL||h.mat==CARLACK||h.mat==CARMIR)){double c=-(dx*nx+dy*ny+dz*nz),q=-2*c,rx=dx-q*nx,ry=dy-q*ny,rz=dz-q*nz,F=m[4]+(1-m[4])*Math.pow(1-Math.max(0,c),5);
    double k=isect(h.x+nx*3e-3,h.y+ny*3e-3,h.z+nz*3e-3,rx,ry,rz,1e9,sh,false)?.0:studio(rx,ry,rz);F=Math.min(F,.35);if(h.mat==CAR)k*=(PHONE?(1-Car.ss(.16,.34,ny))*(h.y<.42?.30:1-Car.ss(.72,.80,h.y)*(1-Car.ss(1.12,1.28,h.y))):1-Car.ss(.50,.75,ny))*(.08+.92*Car.ss(.27,.36,h.y))*(.30+.70*Car.ss(.56,.74,PHONE?1:Math.min(Math.hypot(h.x-EX,h.y-Car.R),Math.hypot(h.x-EX-Car.WB,h.y-Car.R))));out[0]+=F*k;out[1]+=F*k*1.02;out[2]+=F*k*1.06;}
   if(EV&&d==0&&h.mat==WHEEL&&m[3]>.5){double k=.34*(.25+.75*Math.max(0,.62*nz+.62*ny+.25*nx));for(int i=0;i<3;i++)out[i]+=m[i]*k;} // weiches Fülllicht auf dem Reifen
   if(first){first=false;aux[0]+=nx;aux[1]+=ny;aux[2]+=nz;aux[3]+=m[0];aux[4]+=m[1];aux[5]+=m[2];aux[6]+=h.t;}
   double px=h.x+nx*2e-4,py=h.y+ny*2e-4,pz=h.z+nz*2e-4;
   {int i=R.nextInt(LT.length);double[] l=LT[i],n=LN[i];double u=R.nextDouble()*2-1,v=R.nextDouble()*2-1;double x=l[0]+u*l[3]+v*l[6]-px,y=l[1]+u*l[4]+v*l[7]-py,z=l[2]+u*l[5]+v*l[8]-pz,t=Math.sqrt(x*x+y*y+z*z);x/=t;y/=t;z/=t;double cl=-(x*n[0]+y*n[1]+z*n[2]),nl=x*nx+y*ny+z*nz;if(cl>0&&nl>0){brdf(m,nx,ny,nz,-dx,-dy,-dz,x,y,z,f);if(f[0]+f[1]+f[2]>0&&!isect(px,py,pz,x,y,z,t-1e-3,sh,true)){double q=lpdf(i,t,cl),w=q*q/(q*q+f[3]*f[3])*nl/q;out[0]+=Math.min(12,tr*f[0]*l[9]*w);out[1]+=Math.min(12,tg*f[1]*l[10]*w);out[2]+=Math.min(12,tb*f[2]*l[11]*w);}}}
   double nv=-(dx*nx+dy*ny+dz*nz);double u1=R.nextDouble(),u2=R.nextDouble()*2*Math.PI;double tx,ty,tz;if(Math.abs(ny)<.99){double q=Math.sqrt(nx*nx+nz*nz);tx=nz/q;ty=0;tz=-nx/q;}else{tx=1;ty=0;tz=0;double q=nx;tx-=nx*q;ty-=ny*q;tz-=nz*q;q=Math.sqrt(tx*tx+ty*ty+tz*tz);tx/=q;ty/=q;tz/=q;}double bx=ny*tz-nz*ty,by=nz*tx-nx*tz,bz=nx*ty-ny*tx;double lx,ly,lz;
   if(R.nextDouble()<pspec(m,nv)){double a=m[3]*m[3],a2=a*a,ct=Math.sqrt((1-u1)/(1+(a2-1)*u1)),st=Math.sqrt(Math.max(0,1-ct*ct)),cx=Math.cos(u2)*st,cy=Math.sin(u2)*st;double hx=cx*tx+cy*bx+ct*nx,hy=cx*ty+cy*by+ct*ny,hz=cx*tz+cy*bz+ct*nz;double vh=-(dx*hx+dy*hy+dz*hz);lx=dx+2*vh*hx;ly=dy+2*vh*hy;lz=dz+2*vh*hz;}
   else{double s=Math.sqrt(u1),c=Math.sqrt(1-u1),cx=Math.cos(u2)*s,cy=Math.sin(u2)*s;lx=cx*tx+cy*bx+c*nx;ly=cx*ty+cy*by+c*ny;lz=cx*tz+cy*bz+c*nz;}
   double nl=lx*nx+ly*ny+lz*nz;if(nl<=0)return;brdf(m,nx,ny,nz,-dx,-dy,-dz,lx,ly,lz,f);if(f[3]<=1e-9)return;double w=nl/f[3];tr*=f[0]*w;tg*=f[1]*w;tb*=f[2]*w;pdf=f[3];double mx=Math.max(tr,Math.max(tg,tb));if(mx<=0)return;if(d>1){double q=Math.min(.95,mx);if(R.nextDouble()>q)return;tr/=q;tg/=q;tb/=q;}
   ox=px;oy=py;oz=pz;dx=lx;dy=ly;dz=lz;}}
 static final ThreadLocal<H> SH=ThreadLocal.withInitial(H::new);
 // Kamera
 static final double CX=0,CY=PHONE?Phone.CY:EV?2.2:2.35,CZ=PHONE?Phone.CZ:EV?16:13.5,TY=PHONE?Phone.TY:EV?1.72:1.63,FW=PHONE?Phone.FW:EV?8.75:7.42,AR=PHONE?Phone.H/390:9/16.;static double cp,spt,dist;
 static double[] proj(double x,double y,double z){double ry=y-CY,rz=z-CZ;double f=-(ry*-spt+rz*cp),u=ry*cp+rz*-spt*-1*-1;double fy=-spt,fz=-cp;f=ry*fy+rz*fz;double uy=cp,uz=-spt;u=ry*uy+rz*uz;double s=dist/f*(PHONE?390:1600)/FW;return new double[]{(PHONE?195:800)+(x-CX)*s,(PHONE?Phone.H/2:450)-u*s};}
 public static void main(String[] a)throws Exception{int W=Integer.parseInt(a[0]),HH=(int)Math.round(W*AR),S=Integer.parseInt(a[1]);dist=Math.sqrt(sq(CZ)+sq(CY-TY));cp=CZ/dist;spt=(CY-TY)/dist;X1=W;Y1=HH;if(a.length>5)ANG=Math.toRadians(Double.parseDouble(a[5]));if(a.length>9){X0=Integer.parseInt(a[6]);Y0=Integer.parseInt(a[7]);X1=Integer.parseInt(a[8]);Y1=Integer.parseInt(a[9]);}if(PHONE)PT=Phone.scene();else if(WP){scene2();PT=PT2;}else if(EV){scene3();PT=PT3();}else scene();A=L.toArray(new P[0]);nb=new double[A.length*12];nl=new int[A.length*2];nr=new int[A.length*2];ns=new int[A.length*2];nc=new int[A.length*2];build(0,A.length);
  LN=new double[LT.length][];LA=new double[LT.length];for(int i=0;i<LT.length;i++){double[] l=LT[i];double x=l[4]*l[8]-l[5]*l[7],y=l[5]*l[6]-l[3]*l[8],z=l[3]*l[7]-l[4]*l[6],q=Math.sqrt(x*x+y*y+z*z);LA[i]=4*q;x/=q;y/=q;z/=q;double tz=.1-l[2],ty=1.5-l[1];if(y*ty+z*tz<0){x=-x;y=-y;z=-z;}LN[i]=new double[]{x,y,z};}
  double[] anch={0,0};PrintWriter pw=new PrintWriter(a[2]+".pts");for(String s:PT.split(";")){String[] q=s.trim().split(" ");double[] r=proj(Double.parseDouble(q[1]),Double.parseDouble(q[2]),Double.parseDouble(q[3]));pw.printf(Locale.US,"%s %.2f %.2f%n",q[0],r[0],r[1]);}pw.close();
  float[] img=new float[W*HH*3],ax=new float[W*HH*7];AtomicInteger row=new AtomicInteger(Y0);int T=Math.max(1,Runtime.getRuntime().availableProcessors()-2);long t0=System.currentTimeMillis();Thread[] th=new Thread[T];for(int t=0;t<T;t++){th[t]=new Thread(()->{H h=new H();double[] m=new double[6],f=new double[4],o=new double[3],au=new double[7];int y;while((y=row.getAndIncrement())<Y1){SplittableRandom R=new SplittableRandom(y*7919L+13);for(int x=X0;x<X1;x++){double r=0,g=0,b=0;Arrays.fill(au,0);for(int s=0;s<S;s++){double sx=((x+R.nextDouble())/W-.5)*FW,sy=(.5-(y+R.nextDouble())/HH)*FW*AR;double dx=sx,dy=-spt*dist+cp*sy,dz=-cp*dist-spt*sy,l=Math.sqrt(dx*dx+dy*dy+dz*dz);trace(CX,CY,CZ,dx/l,dy/l,dz/l,R,h,m,f,o,au);double mx=Math.max(o[0],Math.max(o[1],o[2]));double k=mx>6?6/mx:1;r+=o[0]*k;g+=o[1]*k;b+=o[2]*k;}int i=(y*W+x)*3;img[i]=(float)(r/S);img[i+1]=(float)(g/S);img[i+2]=(float)(b/S);for(int k=0;k<7;k++)ax[(y*W+x)*7+k]=(float)(au[k]/S);}}});th[t].setPriority(Thread.MIN_PRIORITY);th[t].start();}for(Thread t:th)t.join();System.out.println(A.length+" Teile, "+T+" Threads, "+(System.currentTimeMillis()-t0)/1000.0+" s");
  for(int y=Y0+1;y<Y1-1;y++)for(int x=X0+1;x<X1-1;x++){int i=y*W+x;double[] q=new double[8];int n=0;for(int v=-1;v<=1;v++)for(int u=-1;u<=1;u++)if(u!=0||v!=0){int j=(i+v*W+u)*3;q[n++]=img[j]+img[j+1]+img[j+2];}Arrays.sort(q);double l=img[i*3]+img[i*3+1]+img[i*3+2],lim=q[5]*1.25+.01;if(l>lim){float k=(float)(lim/l);for(int k2=0;k2<3;k2++)img[i*3+k2]*=k;}}
  // Entrauschen: Beleuchtung (Farbe/Albedo) kantenerhaltend glätten
  float[] c=new float[img.length];for(int i=0;i<W*HH;i++)for(int k=0;k<3;k++)c[i*3+k]=img[i*3+k]/(ax[i*7+3+k]+.02f);double sig=Double.parseDouble(a[3]);for(int st=1;st<=8&&sig>0;st*=2){final float[] s=c,o=new float[c.length];final int step=st;row.set(Y0);for(int t=0;t<T;t++){th[t]=new Thread(()->{int y;double[] ke={.0625,.25,.375,.25,.0625};while((y=row.getAndIncrement())<Y1)for(int x=X0;x<X1;x++){int i=y*W+x;double ws=0,r=0,g=0,b=0;double li=Math.log(.02+s[i*3]+s[i*3+1]+s[i*3+2]);for(int v=-2;v<=2;v++)for(int u=-2;u<=2;u++){int X=x+u*step,Y=y+v*step;if(X<X0||Y<Y0||X>=X1||Y>=Y1)continue;int j=Y*W+X;double n=0,al=0;for(int k=0;k<3;k++){n+=sq(ax[i*7+k]-ax[j*7+k]);al+=sq(ax[i*7+3+k]-ax[j*7+3+k]);}double dz=Math.abs(ax[i*7+6]-ax[j*7+6]);double lj=Math.log(.02+s[j*3]+s[j*3+1]+s[j*3+2]);double w=ke[u+2]*ke[v+2]*Math.exp(-n*60-al*500-dz*18-sq(li-lj)/(sig*sig/step));ws+=w;r+=w*s[j*3];g+=w*s[j*3+1];b+=w*s[j*3+2];}o[i*3]=(float)(r/ws);o[i*3+1]=(float)(g/ws);o[i*3+2]=(float)(b/ws);}});th[t].start();}for(Thread t:th)t.join();c=o;}
  BufferedImage bi=new BufferedImage(X1-X0,Y1-Y0,BufferedImage.TYPE_INT_RGB);Random dr=new Random(1);double ex=Double.parseDouble(a[4]);for(int i=0;i<W*HH;i++){int qx=i%W-X0,qy=i/W-Y0;if(qx<0||qy<0||qx>=X1-X0||qy>=Y1-Y0)continue;int rgb=0;for(int k=0;k<3;k++){double v=ex*c[i*3+k]*(ax[i*7+3+k]+.02);v=(v*(2.51*v+.03))/(v*(2.43*v+.59)+.14);v=Math.max(0,Math.min(1,v));v=v<=.0031308?12.92*v:1.055*Math.pow(v,1/2.4)-.055;rgb=rgb<<8|(int)Math.max(0,Math.min(255,v*255+dr.nextDouble()));}bi.setRGB(qx,qy,rgb);}
  if(Boolean.getBoolean("half")){BufferedImage o=new BufferedImage(bi.getWidth()/2,bi.getHeight()/2,1);for(int y=0;y<o.getHeight();y++)for(int x=0;x<o.getWidth();x++){int rgb=0;for(int k=16;k>=0;k-=8){int q=0;for(int j=0;j<4;j++)q+=bi.getRGB(2*x+j%2,2*y+j/2)>>k&255;rgb|=(q+2)/4<<k;}o.setRGB(x,y,rgb);}bi=o;}
  new File(a[2]).delete();ImageWriter w=ImageIO.getImageWritersByFormatName("jpg").next();ImageWriteParam p=w.getDefaultWriteParam();p.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);p.setCompressionQuality(Float.parseFloat(System.getProperty("q",".9")));try(ImageOutputStream os=ImageIO.createImageOutputStream(new File(a[2]))){w.setOutput(os);w.write(null,new IIOImage(bi,null,null),p);}}
 static String PT3(){double[] f=Car.FLAP();StringBuilder s=new StringBuilder(String.format(Locale.US,"ring %f %f .23;ringR %f %f .23;boxTL %f %f .2;boxBR %f %f .2;in %f 3.12 .08;knee %f 3.12 .08;boxT %f %f .08;port %f %f %f;ax0 %f %f %f;ax1 %f %f %f;pk0 %f .62 %f;pk1 %f .40 %f",BX,BY+.10,BX+.15,BY+.10,BX-.35,BY+.46,BX+.35,BY-.46,4.2,BX,BX,BY+.52,EX+f[0],f[1],EZ+.93,EX,Car.R,EZ+.9,EX+Car.WB,Car.R,EZ+.9,EX+.55,EZ+.92,EX+Car.WB-.55,EZ+.92));int i=0;for(double[] c:CABLE)if(i++%4==0||i==CABLE.size())s.append(String.format(Locale.US,";k%d %f %f %f",i,c[0],c[1],c[2]));return s.toString();}
 static String PT="fb 2.88 .51 .555;sa 2.88 .12 .602;sb 2.88 .9008 .602;g1 -1.789 2.57 .074;g2 -1.384 2.57 .074;g3 -.616 2.57 .074;g4 .546 2.57 .074;g5 1.154 2.57 .074;g6 2.386 2.57 .074;g7 -1 2.181 .08;g8 -1 1.329 .08;g9 .85 2.201 .074;g10 .85 1.654 .074;g11 .516 1.27 .074;g12 .069 1.27 .074;g13 1.184 1.27 .074;g14 .85 .886 .074;g15 .85 .709 .074;g16 2.88 1.059 .074;c1 1.968 .62 .32;c2 2.322 .62 .32;c3 1.968 .50 .32;c4 2.322 .50 .32;pvR -1.93 2.57 .067;invL -1.33 2.57 .067;invR -.67 2.57 .067;sgL .60 2.57 .067;sgR 1.10 2.57 .067;netL 2.44 2.57 .067;invB -1 2.21 .067;batT -1 1.27 .067;sgB .85 2.26 .067;hsT .85 1.60 .067;hsL .57 1.27 .067;sock .02 1.27 .067;hsB .85 .94 .067;wbT .85 .655 .067;hsR 1.13 1.27 .067;k1 1.27 1.27 .067;k2 1.27 1.92 .067;k3 2.88 1.92 .067;wpT 2.88 .99 .067;cuA 2.38 .62 .32;cuB 1.91 .62 .32;cuC 2.38 .50 .32;cuD 1.91 .50 .32;pvTL -3.51 2.95 .3;pvBL -3.51 2.05 .3;pvTR -1.93 2.95 .3;invTL -1.33 2.84 .2;sgTL .6 2.88 .2;netTL 2.44 2.95 .2;batTL -1.34 1.26 .285;batBL -1.34 .06 .285;batTR -.66 1.26 .285;batBR -.66 .06 .285;led -1 1.17 .29;invLed -1 2.735 .213;sgLed .85 2.79 .213;hsTL .57 1.60 .15;wbC .85 .52 .15;twTL 1.45 1.56 .45;twBR 1.91 .05 .45;twLcd 1.68 1.30 .46;wpTL 2.38 .98 .55;wpBR 3.38 .05 .55;fan 2.88 .51 .6;fanR 3.22 .51 .6;floorL -3.7 0 0;sockB -.255 1.22 .02;w0TL -1.25 .356 .29;w0BR -.75 .094 .29;w1TL -1.25 .692 .29;w1BR -.75 .43 .29;w2TL -1.25 1.028 .29;w2BR -.75 .766 .29;m1T -1 1.066 .285;m1B -1 .74 .285;m2T -1 .73 .285;m3B -1 .06 .285";
}
