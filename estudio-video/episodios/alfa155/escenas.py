import json
E="/home/user/car-collection/estudio-video/episodios/"; g=json.load(open(E+"giulia-balance-epoca.json"))
def N(id,tipo,c,m,fov,f=4.,n=130,**k): return dict(id=id,tipo=tipo,cuadros=n,c=c,m=m,fov=fov if isinstance(fov,list) else [fov,fov],f=f,**k)
R=lambda id,foto,desde,mira,corte,n=130,**k:dict(id=id,tipo="replica",foto=foto,desde=desde,mira=mira,corte=corte,cuadros=n,c=[[0,-5,1]]*2,m=[[0,0,1]]*2,fov=[40,40],**k)
import math,random
def anillo(a0,a1,n,r=4.7):
    R_=random.Random(a0); q=[]
    for k in range(n): t=math.radians(a0+(a1-a0)*(k+R_.uniform(.2,.8))/n); e=r+R_.uniform(-.1,.9); x,y=e*math.cos(t),e*math.sin(t); q.append([round(x,2),round(y,2),round(math.degrees(math.atan2(-y,-x))+90)])
    return q
O,S7="a155dtm8","a155dtm7"; So,Be="m190-12","m190-2"; FA={"faros":350}
LL=dict(lluvia=1,zolder=1,curva=[14,70],loma=[.3,60],monte=.03,bosque=.7,v=1.35)
RI=dict(publico=.35,v=1.75)
es=[
 # Nürburgring
 N("bosque35","pista",[[0,-3,2.3],[0,-3,1.9]],[[0,-30,1.2],[0,-30,.9]],[62,58],8,autos=[],viejo=1,s0=60,v=1.1,ancho=4,curva=[24,50],sol=42,sol_giro=15,fuerza=.8),
 N("bosque35b","pista",[[.5,-3,1.5],[-.5,-3,1.2]],[[0,-30,1.4],[0,-30,1.1]],[60,54],8,autos=[],viejo=1,s0=240,v=1.4,ancho=4,curva=[24,50],sol=40,sol_giro=345,fuerza=.8),
 N("ring1","pista",[[-3.6,-7.6,1.5],[-2.6,-6.6,1.0]],[[0,.4,.7],[0,.2,.65]],[52,46],5.6,autos=[[O,0,0,"corsa"],[So,1.2,9.5,"sonax"],[Be,-1.2,17,"berlin"]],s0=70,**RI),
 N("ring2","pista",[[6.5,14,5.4],[4.6,11,3.4]],[[0,-4,.8],[0,-5,.8]],[56,52],8,autos=[[O,-.4,0,"corsa"],[So,.8,-10,"sonax"]],s0=330,**RI),
 N("ring3","pista",[[0,0,0]]*2,[[0,0,0]]*2,[24,32],8,paneo=[.62,-6.4,1.1],autos=[[O,-.6,0,"corsa"],[So,.8,8.5,"sonax"],[Be,-.4,16,"berlin"]],s0=170,**RI),
 N("ring4","pista",[[4.2,5.6,1.5],[4.6,-5.0,1.0]],[[0,-.4,.75],[0,.3,.6]],[52,50],5.6,autos=[[O,0,0,"corsa"],[S7,-1.0,12,"corsa"]],s0=470,sol=52,sol_giro=160,**RI),
 N("ring5","pista",[[-1.6,-6.4,.55],[-2.6,-5.8,.75]],[[.2,0,.7],[.2,0,.65]],[44,42],4,autos=[[O,0,0,"corsa"],[Be,1.6,8,"berlin"],[So,-1.6,13,"sonax"]],s0=560,sol=48,sol_giro=215,**RI),
 # la calle
 N("estreno","presenta",gente=anillo(-25,75,11)+anillo(105,190,10),c=[[-3.9,-5.6,1.6],[-2.7,-6.0,1.3]],m=[[.0,0,1.35],[.1,0,1.0]],fov=[56,50],f=2.8,giro=28,flash=[14,38,61,90,112],destellos=[[-3,-4.5],[3,-4]]),
 R("rep-press","press",[-2.2,3.4,.9],[.1,-.2,.6],[.5,.55,1.0]),
 N("plataforma","plataforma",[[-5.2,-7.2,3.1],[-3.4,-7.8,2.7]],[[0,-.3,.92],[0,-.3,.92]],[55,52],8,sube=[14,72,1.5],nombres=1,autos=[["tempra",-1.7,"tempra","delante"],["a155",1.7,"alfa","delante"]]),
 N("adelante","plataforma",[[3.6,-4.4,1.6],[2.7,-4.2,1.15]],[[0,-.7,.45],[0,-1.0,.4]],[44,38],5.6,sube=[-9,-5,2.6],autos=[["a155",0,"alfa","delante"]]),
 N("gemelos","plataforma",[[-4.4,-6.8,1.9],[-2.6,-7.4,1.6]],[[0,0,.65],[0,0,.65]],[48,46],5.6,sube=[900,960,1],nombres=1,suelo=0,autos=[["tempra",-1.45,"tempra",None],["a155",1.45,"alfa",None]]),
 # lancia
 N("rally","pista",[[-3.4,-6.2,1.0],[-2.6,-5.4,.75]],[[.2,.4,.7],[.1,.2,.65]],[50,44],4,tierra=1,v=1.05,curva=[20,34],loma=[2.6,30],s0=120,bosque=.8,sol=54,sol_giro=205,autos=[["delta",0,0,"blanco",{"deriva":7}]]),
 N("nave","trabajo",[[-4.6,-7.0,2.0],[-3.0,-6.0,1.6]],[[.4,1.0,.7],[.4,1.4,.7]],[54,50],4,noche=1,autos=[["delta",-1.6,0,18,"corsa"],["delta",1.8,2.4,18,"blanco"],["delta",-1.2,6.6,18,"azul"]],gente=[[-3.6,2.0,120,1]]),
 N("pasa","plataforma",[[-4.6,-7.4,2.8],[-2.8,-7.8,2.4]],[[0,-.3,.85],[0,-.3,.85]],[55,52],8,sube=[-9,-5,1.5],pasa=[26,84,3.4],suelo=0,nombres=1,autos=[["delta",-1.7,"blanco","integral"],["a155",1.7,"alfa",None]]),
 N("integral","plataforma",[[-3.9,-3.9,2.3],[-3.9,-2.0,2.1]],[[0,-.1,.4],[0,.2,.4]],[46,44],5.6,sube=[-9,-5,3.4],autos=[["a155",0,"alfa","integral"]]),
 N("veinte","veinte",[[-7.6,-6.4,6.4],[-5.0,-7.4,6.8]],[[0,6.6,0],[0,6.8,0]],[62,58],8,ganadas=17,cuando=[12,92]),
 # la locura
 N("pianta","trabajo",[[4.4,-5.6,1.8],[3.2,-5.8,1.5]],[[0,.6,.8],[0,.4,.75]],[50,46],4,autos=[["a155",0,0,-24,"corsa",{"cofre":52}],["a155",3.8,6.4,-24,"negro"],["a155",-4.2,5.4,-24,"plata",{"burros":1}]],gente=[[-2.3,-1.6,125,1],[2.6,1.6,-90,11],[-2.4,1.2,95,10]],motores=[[-3.6,-.6]]),
 N("seis","seis",[[-1.6,-1.4,1.15],[-1.2,-1.45,.95]],[[0,0,.55],[0,0,.55]],[40,36],4,vueltas=.035),
 R("rep-proto","proto",[1.1,-.2,.35],[0,-.4,.55],[.5,.55,1.0]),
 N("capas","capas",[[-4.6,-5.4,2.2],[-4.4,-5.0,2.5]],[[0,0,.9],[0,0,1.05]],[52,54],8,abre=[6,70]),
 N("v6","capas",[[-2.0,-3.6,1.25],[-1.4,-3.4,1.15]],[[0,-1.3,.45],[0,-1.4,.42]],[36,32],5.6,abre=[-9,-5],alto=2.6),
 N("cuatro","capas",[[-3.7,-3.2,2.5],[-4.0,-.4,2.4]],[[0,-.2,.4],[0,.2,.4]],[46,46],5.6,abre=[-9,-5],alto=3.6),
 N("tacometro","tacometro",[[-1.0,-3.5,.4],[.25,-3.1,.1]],[[0,0,.02],[0,0,.05]],[46,42],2.8,sube=[4,62]),
 N("peso","balanza",[[-4.0,-5.6,1.5],[-2.6,-5.8,1.35]],[[.5,0,.8],[.7,0,.85]],[52,48],4,giro=-22,tablero=[2.5,-1.6,-22],sube=[4,44]),
 # pilotos y zolder
 N("siete","pista",[[-3.2,-6.2,1.3],[-2.6,-5.2,.95]],[[.1,.3,.7],[.1,.1,.65]],[48,44],4,autos=[[S7,0,0,"corsa"],[Be,-1.6,11,"berlin"]],s0=250,sol=52,sol_giro=175,**RI),
 N("zolder1","pista",[[-1.8,-7.6,.95],[-1.2,-6.6,.75]],[[.2,1,.8],[.2,.8,.7]],[48,44],5.6,s0=90,autos=[[O,0,0,"corsa",FA],[Be,2.4,8,"berlin",FA],[So,-2.6,11,"sonax",FA]],**LL),
 N("zolder2","pista",[[2.2,-7.4,.9],[1.4,-6.6,.8]],[[0,2,.8],[0,1.6,.75]],[54,50],5.6,s0=300,autos=[[So,.4,0,"sonax",FA],[Be,-2.4,5.5,"berlin",FA],[So,2.6,9,"sonax",FA],[Be,-.2,13,"berlin",FA],[So,-3.2,18,"sonax",FA],[Be,2.2,21,"berlin",FA]],**LL),
 N("zolder3","pista",[[-3.4,-6.8,1.5],[-2.6,-6.4,1.2]],[[.4,3,.7],[.3,2.6,.7]],[52,50],5.6,s0=180,autos=[[O,0,0,"corsa",FA],[S7,2.5,6,"corsa",FA],["a155dtm0",-2.3,10,"corsa",FA],["a155dtm0",1.6,15.5,"corsa",FA]],**LL),
 N("zolder4","pista",[[2.6,-6.2,.7],[2.0,-5.6,.65]],[[0,.6,.7],[0,.4,.65]],[46,42],4,s0=420,autos=[[O,0,0,"corsa",FA],["a155dtm0",-2,8,"corsa",FA],[S7,1.4,14.5,"corsa",FA]],**LL),
 N("podio","podio",[[-3.0,-9.4,2.1],[-1.0,-9.6,1.7]],[[0,0,1.25],[0,0,1.15]],[54,50],8,autos=[[O,"corsa"],["a155dtm0","corsa"],[S7,"corsa"]]),
 N("llanta","llanta",[[-1.5,-1.2,.55],[-1.1,-1.35,.42]],[[0,0,.36],[0,0,.34]],[38,34],3.2,truena=[10,16]),
 R("rep-larini","larini",[-1.6,8,.9],[0,-.6,.6],[.5,.55,1.0]),
 # cajuela
 N("cajuela1","cajuela",[[2.4,4.0,2.0],[1.3,3.2,1.75]],[[0,1.7,.75],[0,1.8,.58]],[46,40],5.6,abre=[0,72,4,54]),
 N("cajuela2","cajuela",[[2.3,4.4,1.45],[1.7,4.3,1.3]],[[0,1.9,1.0],[0,1.9,1.05]],[36,33],5.6,sube=[8,52]),
 N("cajuela3","presenta",[[-3.4,-5.4,1.6],[-2.4,-5.7,1.4]],[[0,0,.95],[0,0,.9]],[50,46],4,giro=162,vuelta=0,color="corsa",aleron=.16,gente=anillo(25,155,9)),
 N("prueba","trabajo",[[3.6,5.6,1.8],[2.6,5.4,1.55]],[[-.2,.4,.75],[-.2,.6,.75]],[54,50],4,autos=[["a155",0,0,0,"corsa",{"tapa":70}],["m190-2",-5.0,-4.4,20,"berlin"]],gente=[[-1.0,3.0,20,11],[-1.8,1.6,70,1],[-1.9,-.6,95,10],[1.9,-.9,-90,0]],carros=[[-3.4,3.6,20]]),
 N("camion","camion",[[-5.6,-8.4,1.7],[-4.2,-8.6,1.6]],[[-.4,-.6,1.5],[-.6,.8,1.6]],[56,54],5.6,gente=[[2.2,-1.4,-90,11],[2.0,-4.4,-80,10],[-2.5,-3.2,95,1]]),
 # final
 N("dinero","dinero",[[-.75,-1.35,1.62],[-.45,-1.25,1.45]],[[.02,.25,.92],[.06,.25,.94]],[46,42],4),
 N("vacio","trabajo",[[-3.4,-6.6,1.9],[-4.4,-7.8,2.3]],[[.2,1,.7],[.2,1,.7]],[48,54],4,noche=1,expo=.1,autos=[[S7,0,.6,-26,"corsa"]],gente=[]),
 N("calle","pista",[[-3.8,-6.4,1.3],[-3.0,-5.8,1.0]],[[.2,.2,.7],[.1,0,.65]],[48,44],5.6,v=.75,ancho=3.8,curva=[20,60],loma=[2.4,50],s0=140,sol=40,sol_giro=205,bosque=.55,pinos=.2,autos=[["a155",.0,0,"alfa"]]),
 N("final","museo",[[-1.8,-8.4,1.6],[.4,-8.1,1.25]],[[0,0,.9],[0,0,.86]],[50,48],5.6,n=300,claro=1.3,letrero="155",autos=[["a155",-1.75,0,24,"alfa"],[O,1.75,0,-24,"corsa"]]),
]
json.dump(dict(coche=g["coche"],color=g["color"],defensas=g["defensas"],lienzo=[1920,1080],escenas=es),open(E+"alfa155-epoca.json","w"),ensure_ascii=False,indent=1)
M={t["d"][3:] for t in json.load(open(E+"alfa155-montaje.json"))["tomas"] if t["t"]=="3d"}; I={e["id"] for e in es}; print(len(es),"faltan",M-I,"sobran",I-M)
