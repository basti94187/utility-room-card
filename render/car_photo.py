"""Setzt ein freigestelltes Foto in den gerenderten Ladeplatz (Ansicht Wallbox im Hochformat).

Foto: "Volkswagen ID.7 Tourer GTX Auto Zuerich 2024 DSC 6560" von Alexander-93, CC BY-SA 4.0
https://commons.wikimedia.org/wiki/File:Volkswagen_ID.7_Tourer_GTX_Auto_Zuerich_2024_DSC_6560.jpg
Bearbeitet: freigestellt, Lack umgefaerbt, Emblem und Schild neutral, Spiegelungen gedaempft. Das Ergebnis steht unter derselben Lizenz.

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
