"""Setzt ein freigestelltes Foto in den gerenderten Ladeplatz (Ansicht Wallbox im Hochformat).

Foto: "Volkswagen ID.7 Tourer GTX Auto Zuerich 2024 DSC 6560" von Alexander-93, CC BY-SA 4.0
https://commons.wikimedia.org/wiki/File:Volkswagen_ID.7_Tourer_GTX_Auto_Zuerich_2024_DSC_6560.jpg
Bearbeitet: freigestellt, Lack umgefaerbt, Emblem und Schild neutral, Spiegelungen aus Lack und Scheiben entfernt. Das Ergebnis steht unter derselben Lizenz.

Aufruf im Ordner render: python car_photo.py <foto.jpg> <ziel.jpg> [<ziel in Originalfarbe.jpg>]   (braucht numpy und opencv-python)
"""
import sys,numpy as np,cv2
src=cv2.imread(sys.argv[1]).astype(np.float32);k=src.shape[1]/1500;S=2.0  # Arbeitsmaß 3000 breit
im=cv2.resize(src,(3000,int(round(src.shape[0]/k*S))),interpolation=cv2.INTER_AREA);H,W=im.shape[:2]
P=[(99,221),(64,252),(52,285),(48,330),(45,370),(47,395),(51,415),(50,470),(51,500),(56,560),(66,605),(82,625),(105,625),(120,621),(152,661),(200,712),(250,776),(300,850),(306,862),(312,910),(325,955),(342,1000),(365,1022),(397,1034),(430,1030),(455,1026),(470,1028),(500,1040),(600,1050),(700,1056),(750,1052),(773,1045),(867,1039),(1000,1019),(1133,995),(1267,963),(1347,940),(1387,929),(1403,928),(1420,913),(1431,880),(1432,850),(1430,825),(1433,805),(1445,745),(1454,692),(1450,665),(1437,620),(1427,587),(1420,570),(1413,545),(1398,518),(1373,490),(1347,466),(1316,446),(1286,422),(1256,402),(1217,383),(1178,368),(1143,356),(1104,351),(1065,313),(1067,295),(1070,287),(1055,272),(1030,262),(1005,257),(996,260),(970,236),(930,203),(890,178),(850,153),(825,145),(800,131),(777,123),(752,109),(720,102),(680,97),(645,96),(585,99),(530,101),(480,102),(430,100),(375,98),(330,98),(310,95),(280,90),(250,91),(215,101),(180,112),(155,130),(135,150),(120,177),(105,205)]
poly=np.array(P,np.float32)*S
def mask(pts,blur=0):
    m=np.zeros((H,W),np.float32);cv2.fillPoly(m,[np.round(np.array(pts,np.float32)*S*16).astype(np.int32)],1,cv2.LINE_AA,4)
    return cv2.GaussianBlur(m,(0,0),blur) if blur else m
base=mask(P)
a=cv2.GaussianBlur(base,(0,0),1.1)
a=np.clip((a-.55)/.4,0,1)
# Kennzeichenträger und Emblem glätten
plate=[(966,797),(1276,757),(1279,765),(1278,840),(1272,848),(968,892),(963,886),(963,803)]
inner=[(1040,798),(1222,776),(1226,842),(1042,870)]
m=mask(inner,2.5)[...,None];grad=np.array([66,62,60],np.float32);im=im*(1-m)+grad*m
yy,xx=np.mgrid[0:H,0:W].astype(np.float32)/S
cx,cy=1114,672
def ell(rx,ry,ang=0): 
    d=((xx-cx)/rx)**2+((yy-cy)/ry)**2;return np.clip((1-np.sqrt(d))*min(rx,ry)*S+.5,0,1)[...,None]
d=ell(38,45);im=im*(1-d)+(np.array([22,20,20],np.float32)+18*np.clip((680-yy)/80,0,1)[...,None])*d
ring=ell(36,42.5)-ell(32.5,38.8);im=im*(1-ring*.9)+215*ring*.9
# Scheiben beruhigen
def tone(pts,f,sat,bl=3):
    global im
    m=mask(pts,bl)[...,None];L=im.mean(2,keepdims=True);t=(L+(im-L)*sat);t=255*(t/255)**1.25*f;im=im*(1-m)+t*m
tone([(108,220),(140,160),(185,128),(222,131),(170,280),(125,238)],.5,.1);tone([(180,275),(232,133),(275,145),(300,190),(320,260),(330,350),(265,320),(268,285),(240,272)],.45,.1)
tone([(750,168),(780,172),(860,212),(930,265),(948,305),(870,290),(800,268)],.30,.15,2)
tone([(655,170),(690,172),(740,280),(720,280)],.5,.2,2)
tone([(208,214),(236,216),(290,284),(280,300),(255,290)],.16,0,4)
def save(n,x):
    o=np.dstack([np.clip(x,0,255),a*255]).astype(np.uint8);o=o[160:2130,60:2930];cv2.imwrite(n,o)
B,G,R=cv2.split(im)
if len(sys.argv)>3:save('out/car-red.png',im)
red=np.clip((R-np.maximum(G,B))/np.maximum(R,1),0,1);w=np.clip((red-.08)/.22,0,1)
L=.3*R+.45*G+.25*B
s=255*(np.clip(R,0,255)/255)**.92*.93
grey=L*(1-w)+s*w
# --- Hallenspiegelungen entfernen: je Blechfläche ein ruhiger Verlauf, Fugen, Griffe und Kanten bleiben ---
def fit(pts,order,lo,hi,keep=(),blur=2.0,gain=1.0):
    """Ersetzt die Helligkeit einer Fläche durch ein robust angepasstes Polynom"""
    global grey
    m=mask(pts);sel=(m>.99)&(grey>lo)&(grey<hi);Y,X=np.nonzero(sel);st=max(1,len(X)//40000);X,Y=X[::st],Y[::st];v=grey[Y,X]
    q=np.array(pts,np.float32)*S;c0,c1=q.mean(0),np.ptp(q,0)/2
    def basis(x,y):
        x=(x-c0[0])/c1[0];y=(y-c0[1])/c1[1];return np.stack([x**i*y**j for i in range(order+1) for j in range(order+1-i)],-1)
    A=basis(X.astype(np.float32),Y.astype(np.float32));w=np.ones(len(X))
    for _ in range(12):
        co=np.linalg.lstsq(A*w[:,None],v*w,rcond=None)[0];w=1/np.sqrt(1+((v-A@co)/9)**2)
    x0,y0=np.floor(q.min(0)).astype(int);x1,y1=np.ceil(q.max(0)).astype(int);gy,gx=np.mgrid[y0:y1,x0:x1].astype(np.float32)
    t=grey.copy();t[y0:y1,x0:x1]=np.clip(basis(gx,gy)@co,lo,hi)*gain
    m=cv2.GaussianBlur(cv2.erode(m,np.ones((3,3),np.uint8)),(0,0),blur)*np.clip(mask(pts)*1.0,0,1)
    for k in keep:m=m*(1-mask(k,3))
    grey=grey*(1-m)+t*m
def crease(pts,amp,width,clip):
    """Weiche Formkante: links der Linie heller, rechts dunkler"""
    global grey
    p=np.array(pts,np.float32);best=np.full((H,W),1e9,np.float32);sg=np.zeros((H,W),np.float32)
    for (ax,ay),(bx,by) in zip(p[:-1],p[1:]):
        dx,dy=bx-ax,by-ay;l=np.hypot(dx,dy);u=np.clip(((xx-ax)*dx+(yy-ay)*dy)/l**2,0,1);d=np.hypot(xx-ax-u*dx,yy-ay-u*dy);c=((xx-ax)*dy-(yy-ay)*dx)/l
        n=d<best;best=np.where(n,d,best);sg=np.where(n,c,sg)
    e=np.minimum(1,np.minimum(np.hypot(xx-p[0,0],yy-p[0,1]),np.hypot(xx-p[-1,0],yy-p[-1,1]))/45)
    grey=grey*(1+amp*np.tanh(sg/1.6)*np.exp(-best/width)*e*mask(clip,1.5))
def cap(pts,top,soft=.15,bl=2):
    global grey
    m=mask(pts,bl);grey=grey*(1-m)+np.where(grey>top,top+(grey-top)*soft,grey)*m
def seam(pts,w=7,dark=.42):
    """Fuge sauber neu ziehen: Streifen aus den Nachbarflächen füllen, dann eine feine dunkle Linie"""
    global grey
    p=np.array(pts,np.float32)*S;ys=np.arange(int(p[0,1]),int(p[-1,1]));cs=np.interp(ys,p[:,1],p[:,0]);W_=int(w*S);o=np.arange(-W_,W_+1)
    ix=np.clip(np.round(cs)[:,None].astype(int)+o,0,W-1);A=np.stack([cv2.blur(grey[ys,np.round(cs).astype(int)+d_].reshape(-1,1),(1,31))[:,0] for d_ in (-W_-2,W_+2)],1)
    u=(o+W_)/(2*W_);f=A[:,:1]*(1-u)+A[:,1:]*u;d=o-(cs-np.round(cs))[:,None];f=f*(1-(1-dark)*np.exp(-(d/2.0)**2))*(1+.10*np.exp(-((d-4.5)/2.0)**2))
    e=np.clip((W_-np.abs(o))/4,0,1)*np.clip(np.minimum(np.arange(len(ys)),len(ys)-1-np.arange(len(ys)))/8,0,1)[:,None]
    grey[ys[:,None],ix]=grey[ys[:,None],ix]*(1-e)+f*e
def calm(pts,r,keep=()):
    """Kleine Glanzpunkte und Kratzer wegnehmen (Median)"""
    global grey
    m=mask(pts,2)
    for k in keep:m=m*(1-mask(k,2))
    g=cv2.medianBlur(np.clip(grey,0,255).astype(np.uint8),r).astype(np.float32);g=cv2.GaussianBlur(g,(0,0),3);grey=grey*(1-m)+g*m
HOOD=[(397,391),(450,386),(600,384),(750,379),(900,370),(1000,362),(1104,353),(1143,357),(1178,369),(1217,384),(1256,403),(1288,423),(1311,447),(1321,475),(1286,492),(1202,513),(1024,534),(847,545),(738,544),(660,535),(624,524),(560,488),(480,440)]
NOSE=[(628,534),(738,552),(847,553),(1024,541),(1202,520),(1290,499),(1328,482),(1322,450),(1347,466),(1373,490),(1398,518),(1399,532),(1385,556),(1360,577),(1334,594),(1140,625),(1110,606),(1080,612),(1062,636),(806,645),(760,630),(640,606),(520,580),(450,564),(500,548)]
FENDER=[(310,362),(345,383),(392,396),(480,447),(560,494),(616,528),(500,545),(440,562),(395,556),(372,583),(350,563),(325,550),(300,557),(285,580),(275,620),(270,650),(266,617),(263,523),(266,453),(279,416)]
FDOOR=[(157,340),(200,352),(245,366),(275,362),(297,356),(273,413),(260,453),(257,523),(260,617),(266,690),(205,612),(148,561),(150,500),(149,416)]
RDOOR=[(100,225),(118,240),(150,268),(153,300),(152,337),(143,416),(144,500),(140,556),(112,520),(95,440),(80,385),(62,362),(50,366),(49,330),(53,287),(66,254)]
fit(HOOD,3,95,185);fit(NOSE,3,105,190)
fit(FENDER,2,95,165);fit(FDOOR,2,70,150,keep=[[(149,381),(166,386),(172,400),(166,404),(149,392)],[(240,431),(262,440),(262,452),(240,444)]]);fit(RDOOR,2,70,150,keep=[[(76,319),(94,328),(94,336),(76,330)]])
crease([(500,392),(590,440),(680,488),(745,520)],.10,26,HOOD);crease([(1235,498),(1200,455),(1150,410),(1090,366)],.10,26,HOOD)
side=[(56,288),(110,318),(160,362),(217,402),(268,436),(320,470),(400,528)]
for f_ in (FENDER,FDOOR,RDOOR):crease(side[::-1],-.17,20,f_)
seam([(154,338),(150,375),(146,416),(147,500),(144,562)]);seam([(299,357),(288,382),(275,416),(268,435),(263,460),(260,523),(261,580),(264,640),(269,690)])
cap([(84,385),(100,420),(118,480),(138,540),(140,560),(108,530),(92,470),(80,410)],112,.1,2);cap([(47,300),(60,250),(95,222),(110,232),(70,262),(58,300)],135,.1,2)
cap([(1170,362),(1217,380),(1256,398),(1290,418),(1320,442),(1350,464),(1376,490),(1400,518),(1396,535),(1365,500),(1335,470),(1300,440),(1250,412),(1180,376)],150,.05,1.5)
ROOF=[(336,102),(480,103),(585,101),(683,109),(752,122),(800,138),(790,141),(364,139)]
m=mask(ROOF,1.5);grey=grey*(1-m)+(26+26*np.clip((140-yy)/40,0,1))*m
cap([(100,221),(120,177),(180,112),(250,91),(330,98),(365,140),(330,150),(300,130),(230,118),(180,124),(140,160)],70,.35)
GLASS=[(352,152),(500,146),(800,146),(850,168),(960,260),(1085,352),(1000,352),(800,362),(396,362)]
cap(GLASS,46,.25);cap([(410,246),(505,244),(512,292),(425,296)],27,.05,4);cap([(545,284),(716,282),(716,322),(545,324)],30,.1,3);cap([(608,150),(665,146),(668,178),(608,180)],20,.05,2);cap([(740,165),(860,205),(1000,300),(1000,345),(800,300)],26,.15,4)
for w_ in ([(108,220),(140,160),(185,128),(228,131),(205,215),(180,272),(140,248)],[(186,275),(236,133),(275,145),(300,190),(322,262),(335,345),(300,330),(262,318),(262,285),(232,272)]):cap(w_,20,.08,1.5)
cap([(806,133),(850,150),(890,175),(970,233),(1060,308),(1100,350),(1085,350),(960,255),(850,165)],62,.15,1.5)
for x_,y_,r_ in ((712,690,40),(830,955,34),(735,990,16),(1058,683,16),(330,391,8),(61,507,8)):
    d_=np.hypot(xx-x_,yy-y_);w_=np.exp(-(d_/r_)**2*1.2);g_=cv2.GaussianBlur(cv2.erode(grey,np.ones((25,25),np.uint8)),(0,0),6);grey=grey*(1-w_)+np.minimum(grey,g_+12)*w_
cap([(505,608),(562,624),(560,640),(505,628)],22,.05,1);cap([(440,588),(464,596),(464,606),(440,598)],16,.05,1)
calm([(395,575),(425,600),(465,665),(520,705),(640,735),(700,745),(800,770),(700,790),(560,800),(500,820),(440,800),(425,720),(410,640)],41)
calm([(820,670),(1050,663),(1075,715),(1115,730),(1165,705),(1180,662),(1330,638),(1395,662),(1430,640),(1440,690),(1390,745),(1290,752),(960,782),(800,765),(700,740),(740,715)],45,keep=[[(1115,735),(1150,735),(1150,770),(1115,770)]])
save('out/car-silver.png',np.dstack([grey*1.015,grey*1.0,grey*.985]))

# --- Einpassen in die Szene ---
bg=cv2.imread('out/plug.jpg').astype(np.float32)
X0,W=250,886            # linke Kante und Breite des Autos in Bildpunkten (Bühne x 3)
BOT=2122
def go(n,out,q=88):
    c=cv2.imread(n,-1);x,y,w,h=cv2.boundingRect((c[...,3]>20).astype(np.uint8));c=c[y:y+h,x:x+w].astype(np.float32);s=W/w;H=int(round(h*s))
    al=c[...,3:]/255;pm=cv2.resize(c[...,:3]*al,(W,H),interpolation=cv2.INTER_AREA);al=cv2.resize(al,(W,H),interpolation=cv2.INTER_AREA)[...,None]
    car=pm/np.maximum(al,.02);Y0=BOT-H
    # an die Szene angleichen: etwas dunkler, unten und hinten stärker
    yy,xx=np.mgrid[0:H,0:W].astype(np.float32);L=.96-.16*np.clip(yy/H-.55,0,1)/.45-.14*np.clip(.3-xx/W,0,1)/.3
    car=255*(np.clip(car,0,255)/255)**1.08*L[...,None]
    f=bg.copy();hh,ww=f.shape[:2]
    def pt(px,py):return [X0+(px-49)*s*2,Y0+(py-95)*s*2]      # 1500er-Fotopunkt -> Bild
    sh=np.zeros((hh,ww),np.float32);cv2.fillPoly(sh,[np.array([pt(*p) for p in [(55,600),(130,640),(300,855),(345,1030),(430,1062),(720,1090),(1010,1058),(1405,965),(1440,860),(1380,760),(400,560)]],np.int32)],1)
    dark=1-.74*cv2.GaussianBlur(sh,(0,0),26)-.0;dark*=1-.75*cv2.GaussianBlur(sh,(0,0),6)
    w2=np.zeros((hh,ww),np.float32);cv2.fillPoly(w2,[np.array([pt(*p) for p in [(120,120),(1000,120),(1440,600),(1440,900),(60,600)]],np.int32)],1);dark*=1-.28*cv2.GaussianBlur(w2,(0,0),40)
    f*=dark[...,None]
    f[Y0:Y0+H,X0:X0+W]=f[Y0:Y0+H,X0:X0+W]*(1-al)+car*al
    # Ladestecker an der hinteren Flanke
    k=8;px,py=pt(82,292);R=90;t=cv2.resize(f[int(py)-R:int(py)+R,int(px)-R:int(px)+R],None,fx=k,fy=k,interpolation=cv2.INTER_CUBIC);o=R*k
    kab=np.array([[-7.4,20],[-6.6,15],[-5.2,10],[-3,5],[0,1]])*3   # Kabelende vor der Flanke, Bühnenpunkte relativ zur Klappe
    cv2.polylines(t,[(kab*k+o).astype(np.int32)],False,(16,16,17),int(11*k),cv2.LINE_AA);cv2.polylines(t,[((kab-[2,0])*k+o).astype(np.int32)],False,(40,40,43),int(3*k),cv2.LINE_AA)
    def rr(cx,cy,w,h,r,col,ang=0):
        global_=np.array([[-w/2,-h/2+r],[-w/2+r,-h/2],[w/2-r,-h/2],[w/2,-h/2+r],[w/2,h/2-r],[w/2-r,h/2],[-w/2+r,h/2],[-w/2,h/2-r]]);a=np.radians(ang);M=np.array([[np.cos(a),-np.sin(a)],[np.sin(a),np.cos(a)]]);p=(global_@M.T+[cx,cy])*k+o
        cv2.fillPoly(t,[p.astype(np.int32)],col,cv2.LINE_AA)
    rr(0,0,20,24,6,(14,14,15));rr(0,0,15,18,5,(30,30,32));rr(-2,1,12,20,4,(22,22,23),8);rr(-4,-3,3,10,1.4,(74,74,78),8)
    f[int(py)-R:int(py)+R,int(px)-R:int(px)+R]=cv2.resize(t,(2*R,2*R),interpolation=cv2.INTER_AREA)
    cv2.imwrite(out,np.clip(f,0,255).astype(np.uint8),[cv2.IMWRITE_JPEG_QUALITY,q]);return f
go('out/car-silver.png',sys.argv[2])
if len(sys.argv)>3:go('out/car-red.png',sys.argv[3])
