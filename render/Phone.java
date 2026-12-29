import java.util.*;
/** Technikwand im Hochformat fürs Smartphone: gleiche Geräte wie RT.scene(), neu angeordnet. Bühne 390 x 830. */
class Phone{
 static final boolean CAR=RT.EV,PUMP="phonewp".equals(System.getProperty("scene"));
 /** Bühnenhöhe und Kamera je Ansicht (Bühnenbreite 390) */
 static final double H=CAR?760:830,CY=CAR?1.75:4.3,CZ=CAR?26:17,TY=CAR?1.77:3.18,FW=CAR?3.39:3.305;
 static final double[][] LIGHTS=CAR?new double[][]{{-.9,9.4,4.4, 2.2,0,0, 0,-.5,1.2, 13,12.7,12.3},{1.6,8.5,17, 4.2,0,0, 0,2.4,-1.8, 4.8,4.85,5.0},{0,7.3,.62, 2.1,0,0, 0,0,.12, 15,14.1,12.7}}:PUMP?new double[][]{{-1.5,9.6,6.0, 1.7,0,0, 0,-.8,1.0, 17,16.6,16},{2.2,6.0,8.0, 1.0,0,.35, 0,-.9,.5, 7.5,7.9,8.8},{0,7.35,.62, 2.0,0,0, 0,0,.12, 15,14.1,12.7},{0,1.54,.40, 1.9,0,0, 0,0,.09, 8,7.8,7.4},{.6,1.0,9.0, 2.2,0,0, 0,.8,.1, 3.2,3.2,3.3}}:new double[][]{{-1.5,9.6,6.0, 1.7,0,0, 0,-.8,1.0, 17,16.6,16},{2.2,6.0,8.0, 1.0,0,.35, 0,-.9,.5, 7.5,7.9,8.8},{0,7.35,.62, 2.0,0,0, 0,0,.12, 15,14.1,12.7}};
 static final double LX=-1.127,RX=.602;
 static StringBuilder pt=new StringBuilder();
 static List<RT.P> src;
 /** Gerät aus der breiten Szene holen (alle Teile im Rechteck), skalieren und versetzen */
 static void take(double x0,double y0,double x1,double y1,double ox,double oy,double nx,double ny,double s){int n=0;for(RT.P p:src){if(RT.L.contains(p)||p.lo[0]<x0||p.hi[0]>x1||p.lo[1]<y0||p.hi[1]>y1)continue;n++;
  p.cx=nx+(p.cx-ox)*s;p.cy=ny+(p.cy-oy)*s;p.cz*=s;p.bx=nx+(p.bx-ox)*s;p.by=ny+(p.by-oy)*s;p.bz*=s;p.hx*=s;p.hy*=s;p.hz*=s;p.r*=s;double[] o={ox,oy,0},m={nx,ny,0};for(int i=0;i<3;i++){p.lo[i]=m[i]+(p.lo[i]-o[i])*s;p.hi[i]=m[i]+(p.hi[i]-o[i])*s;}RT.L.add(p);}
  if(n==0)throw new IllegalStateException("leer");System.out.println(n+" Teile bei "+nx+" "+ny);}
 static double[] v(double x,double y){return new double[]{x,y,.05};}
 static void g(double x,double y,int ax,int dir){RT.gland(RT.BLACKM,RT.STEEL,x,y,.05,ax,dir,1);}
 static void p(String n,double x,double y,double z){pt.append(String.format(Locale.US,"%s%s %f %f %f",pt.length()>0?";":"",n,x,y,z));}
 static void line(String n,double[]... q){RT.pipe(RT.STEEL,.017,.07,q);for(int i=0;i<q.length;i++)p(n+i,q[i][0],q[i][1],.067);}
 /** Ladeplatz: links die Wallbox mit eingestecktem oder aufgewickeltem Kabel, das Auto setzt car_photo.py als Foto ein */
 static final double X0=.30,Z0=1.61,BX=-1.27,BY=1.48,BS=.9;
 static String car(){
  boolean in=RT.PARKED;RT.scene3();src=RT.L;RT.L=new ArrayList<>();
  // Wallbox
  take(RT.BX-.6,RT.BY-(in?.55:1.3),RT.BX+(in?.36:.62),RT.BY+.47,RT.BX,RT.BY,BX,BY,BS);double z=.06;RT.pipe(RT.STEEL,.022,.10,new double[]{-2.4,BY+.86,z},new double[]{BX,BY+.86,z},new double[]{BX,BY+.41,z});RT.gland(RT.BLACKM,RT.STEEL,BX,BY+.418,z,1,1,1.2);
  p("s0",-1.75,BY+.86,.08);p("s1",BX,BY+.86,.08);p("s2",BX,BY+.47,.08);p("ring",BX,BY+.09,.21);p("ringR",BX+.135,BY+.09,.21);p("bTL",BX-.315,BY+.414,.2);p("bBR",BX+.315,BY-.414,.2);p("floor",0,0,0);
  if(!in){return pt.toString();}
  double[] f=Car.FLAP();int c0=RT.CABLE.size();RT.CABLE.clear();
  RT.cable(.017,RT.spline(14,new double[]{BX,BY-.45,.12},new double[]{BX+.01,BY-.75,.16},new double[]{BX+.05,.26,.45},new double[]{BX+.15,.045,.80},new double[]{X0-1.27,.055,1.25},new double[]{X0-1.15-.05,f[1]-.73,Z0+f[0]-.05},new double[]{X0-1.10-.07,f[1]-.655,Z0+f[0]-.02}));
  int i=0;for(double[] q:RT.CABLE)if(i++%4==0||i==RT.CABLE.size())p("k"+i,q[0],q[1],q[2]);
  return pt.toString();}
 /** Wärmepumpe im Detail, zwei Ebenen: unten das Außengerät, oben auf einer Decke Speicherturm und Trennspeicher, darüber der Heizkörper */
 static double wx(double px){return(px-195)/118;}
 static double wy(double py){return(790-py)/118;}
 static double[] w(double px,double py){return new double[]{wx(px),wy(py),.12};}
 static void cu(String n,double[]... q){RT.pipe(RT.COPPER,.020,.07,q);for(int i=0;i<q.length;i++)p(n+i,q[i][0],q[i][1],q[i][2]+.02);}
 static void gc(double px,double py,int ax,int dir){RT.gland(RT.STEEL,RT.COPPER,wx(px),wy(py),.12,ax,dir,1);}
 static void steel(double px,double py,boolean vert){if(vert)RT.box(RT.STEEL,wx(px),wy(py),.075,.078,.020,.14,.004);else RT.box(RT.STEEL,wx(px),wy(py),.075,.020,.078,.14,.004);}
 static String pump(){RT.scene2();src=RT.L;RT.L=new ArrayList<>();double fl=1.695,ox=-3.57,ux=wx(10),us=.85,tx=wx(80),bx=wx(315),rx=wx(300),ry=wy(240);
  take(-3.62,-.1,-1.53,1.5,ox,0,ux,0,us);take(-.054,-.1,.753,2.2,.35,0,tx,fl,1);take(1.08,-.1,1.625,1.035,1.35,0,bx,fl,1);take(2.405,.85,3.54,1.76,2.97,1.305,rx,ry,1);
  RT.L.removeIf(q->q.mat==RT.DARK&&Math.abs(q.cx-bx)<.01&&q.hy>.2);RT.box(RT.DARK,bx,fl+.40,.32+.262,.045,.44,.012,.018);
  // Decke zwischen den Ebenen
  RT.box(RT.FLOOR,0,fl-.06,.31,5,.12,.62,.004);
  // Rohre
  cu("sup",w(212,697.7),w(232,697.7),w(232,452));cu("ret",w(212,709.8),w(262,709.8),w(262,531));
  cu("ti",w(224,442),w(125,442));RT.pipe(RT.COPPER,.020,.03,new double[]{wx(125),wy(531),.25},new double[]{wx(262),wy(531),.25},new double[]{wx(262),wy(531),.12});p("to0",wx(125),wy(531),.27);p("to1",wx(262),wy(531),.27);
  cu("bi",w(232,432),w(232,412),w(302,412),w(302,474));cu("bo",w(286,554),w(262,554));cu("ci",w(327,474),w(327,288));cu("cr",w(358,288),w(358,554),w(343,554));cu("mx",w(358,400),w(327,400));
  RT.box(RT.BRASS,wx(262),wy(554),.12,.056,.056,.056,.012);RT.box(RT.BRASS,wx(262),wy(531),.18,.056,.056,.18,.012);RT.box(RT.BRASS,wx(358),wy(400),.12,.056,.056,.056,.012);
  gc(216,697.7,0,1);gc(216,709.8,0,1);gc(130,442,0,1);RT.gland(RT.STEEL,RT.COPPER,wx(130),wy(531),.25,0,1,1);gc(302,470,1,1);gc(327,470,1,1);gc(327,292,1,-1);gc(358,292,1,-1);
  for(double[] c:new double[][]{{232,650,1},{262,650,1},{232,500,1},{327,440,1},{358,440,1},{358,330,1},{180,442,0},{267,412,0}})steel(c[0],c[1],c[2]==1);
  // Umschaltventil und Mischer, Heizkreispumpe
  double z=.12;for(double[] m:new double[][]{{232,442},{327,400}}){double x=wx(m[0]),y=wy(m[1]);RT.box(RT.BRASS,x,y,z,.10,.10,.085,.02);RT.box(RT.DARK,x,y,z+.115,.135,.125,.09,.02);RT.box(RT.GLASS,x,y+.03,z+.1625,.05,.010,.006,.002);RT.cylZ(RT.GREY,x,y-.025,z+.163,.017,.005);}
  {double x=wx(327),y=wy(345);for(int k=-1;k<=1;k+=2)RT.box(RT.STEEL,x,y+k*.07,z,.085,.022,.085,.008);RT.cylZ(RT.GREY,x,y,z,.075,.05);RT.cylZ(RT.DARK,x,y,z+.09,.068,.055);RT.cylZ(RT.GREY,x,y,z+.147,.052,.004);RT.box(RT.GLASS,x,y,z+.152,.05,.022,.004,.003);}
  for(String t:RT.PT2.split(";")){String[] q=t.trim().split(" ");double x=Double.parseDouble(q[1]),y=Double.parseDouble(q[2]),d=Double.parseDouble(q[3]);if(x<-1.52&&q[0].startsWith("k")||q[0].equals("fan")||q[0].equals("fanR")||q[0].equals("fb"))p("u"+q[0],ux+(x-ox)*us,y*us,d*us);}
  p("uo0",ux+(-2.0-ox)*us,.92*us,.42);p("uo1",ux+(-1.60-ox)*us,.92*us,.42);p("ur0",ux+(-2.0-ox)*us,.80*us,.42);p("ur1",ux+(-1.60-ox)*us,.80*us,.42);p("cmp",ux+(-1.80-ox)*us,.53*us,.4);
  p("tkTL",tx-.29,fl+1.81,.5);p("tkBR",tx+.29,fl+.34,.5);p("twTL",tx-.40,fl+2.1,.5);p("twBR",tx+.40,fl+.06,.5);p("stT",bx,fl+.62,.59);p("stB",bx,fl+.18,.59);p("bfTL",bx-.26,fl+1,.4);p("bfBR",bx+.26,fl,.4);p("rdTL",rx-.55,ry+.425,.15);p("rdBR",rx+.55,ry-.425,.15);p("sl0",0,fl,.62);p("sl1",0,fl-.12,.62);p("floor",0,0,0);p("unTL",ux,1.18,.5);p("unBR",ux+2.03*us,.05,.5);p("mixv",wx(327),wy(400),.29);p("div",wx(232),wy(442),.29);
  return pt.toString();}
 static String scene(){if(CAR)return car();if(PUMP)return pump();RT.scene();src=RT.L;RT.L=new ArrayList<>();
  take(-3.7,1.9,-1.85,3.1,-2.72,2.52,-.79,5.335,.94);        // PV
  take(-1.4,2.15,-.6,2.95,-1,2.57,LX,4.084,1);               // Wechselrichter
  take(-1.4,-.1,-.6,1.4,-1,0,LX,1.902,1);                    // Speicher
  take(.5,2.2,1.2,2.95,.85,2.57,RX,4.084,1);                 // Notstrom
  take(2.4,2.1,3.1,3,2.75,2.55,RX,5.355,1);                  // Netz
  take(.5,.9,1.2,1.65,.85,1.27,RX,2.852,1);                  // Haus
  take(.6,.05,1.1,.7,.85,.47,.085,2.271,1);                 // Wallbox
  take(1.4,-.1,1.95,1.65,1.68,0,.068,0,1.08);               // Speicherturm
  take(2.3,-.1,3.45,1.05,2.88,0,1.042,0,1);                 // Außengerät
  int a=RT.L.size();RT.PT="";if(!"0".equals(System.getProperty("water")))RT.water();for(int i=a;i<RT.L.size();i++){RT.P q=RT.L.get(i);q.cx+=1.979;if(q.type==1)q.bx+=1.979;q.lo[0]+=1.979;q.hi[0]+=1.979;}
  for(String s:RT.PT.split(";")){if(s.isBlank())continue;String[] q=s.split(" ");p(q[0],Double.parseDouble(q[1])+1.979,Double.parseDouble(q[2]),Double.parseDouble(q[3]));}
  // Wandkonsole unter dem Speicher
  RT.box(RT.STEEL,LX,1.887,.17,.74,.022,.30,.005);for(int s=-1;s<=1;s+=2)RT.box(RT.STEEL,LX+s*.26,1.812,.05,.03,.15,.10,.004);
  // Leitungen
  RT.box(RT.DARK,LX,4.84,.045,.13,.085,.075,.012);g(LX,4.798,1,-1);g(LX,4.374,1,1);line("pv",v(LX,4.775),v(LX,4.354));
  g(LX+.33,4.084,0,1);g(RX-.25,4.084,0,-1);line("ac",v(LX+.33,4.084),v(RX-.25,4.084));RT.clamp(-.42,4.084,false);RT.clamp(0,4.084,false);
  g(RX,4.955,1,-1);g(RX,4.424,1,1);line("net",v(RX,4.955),v(RX,4.404));
  RT.gland(RT.BLACKM,RT.STEEL,LX,3.749,.08,1,-1,1);g(LX,3.187,1,1);line("bat",v(LX,3.764),v(LX,3.172));RT.clamp(LX,3.46,true);
  g(RX,3.769,1,-1);g(RX,3.187,1,1);line("hs",v(RX,3.784),v(RX,3.172));RT.clamp(RX,3.478,true);
  g(RX-.28,2.852,0,-1);g(.085,2.46,1,1);line("wb",v(RX-.28,2.852),v(.085,2.852),v(.085,2.45));
  g(.754,2.522,1,-1);g(1.449,1.005,1,1);line("wp",v(.754,2.522),v(.754,2.34),v(1.449,2.34),v(1.449,.95));RT.clamp(1.10,2.34,false);RT.clamp(1.449,1.92,true);RT.clamp(1.449,1.45,true);
  double c0=.068+.248,c1=1.042-.50;int k=0;for(double y:new double[]{.62,.50}){RT.pipe(RT.COPPER,.022,.07,new double[]{c0-.02,y,.30},new double[]{c1+.02,y,.30});RT.gland(RT.STEEL,RT.COPPER,c0,y,.30,0,1,.9);RT.gland(RT.STEEL,RT.COPPER,c1,y,.30,0,-1,.9);p("cu"+k+"0",c1-.045,y,.32);p("cu"+(k++)+"1",c0+.045,y,.32);}
  // Bildpunkte fürs Overlay
  p("fan",1.042,.51,.6);p("fanR",1.382,.51,.6);p("fb",1.042,.51,.555);p("bTL",LX-.34,3.162,.285);p("bBR",LX+.34,1.962,.285);
  for(int i=0;i<3;i++){p("m"+i+"TL",LX-.25,1.902+.356+.336*i,.29);p("m"+i+"BR",LX+.25,1.902+.094+.336*i,.29);}p("led",LX,3.072,.29);p("invLed",LX,4.249,.213);p("sgLed",RX,4.304,.213);
  p("twTL",.068-.248,1.685,.486);p("twBR",.068+.248,.054,.486);p("twLcd",.068,1.404,.497);p("wbC",.085,2.321,.15);
  p("pvTL",-.79-.79*.94,5.775,.3);p("pvBR",-.79+.79*.94,4.895,.3);p("netTL",RX-.31,5.755,.2);p("netBR",RX+.31,4.955,.2);p("hsTL",RX-.28,3.182,.15);p("hsBR",RX+.28,2.522,.15);p("wpTL",.542,.98,.55);p("wpBR",1.542,.05,.55);p("floor",0,0,0);
  return pt.toString();}
}
