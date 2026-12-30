import json
E="/home/user/car-collection/estudio-video/episodios/"; g=json.load(open(E+"giulia-balance-epoca.json"))
def N(id,tipo,c,m,fov,f=4.,n=130,**k): return dict(id=id,tipo=tipo,cuadros=n,c=c,m=m,fov=fov if isinstance(fov,list) else [fov,fov],f=f,**k)
R=lambda id,foto,desde,mira,corte,n=130,**k:dict(id=id,tipo="replica",foto=foto,desde=desde,mira=mira,corte=corte,cuadros=n,c=[[0,-5,1]]*2,m=[[0,0,1]]*2,fov=[40,40],**k)
TU=dict(que="chasis",letrero="LAMBORGHINI",letrero2="telaio  TP 400",salon="SALONE DELL'AUTOMOBILE  TORINO")
GE=dict(letrero="BERTONE",letrero2="carrozzeria  ·  Lamborghini",salon="SALON DE L'AUTOMOBILE  GENÈVE")
fila=lambda x0,n,y,p=.62,gi=180:[[x0+p*k,y-.1*(k%2),gi] for k in range(n)]
import os
TRES=[[-1.75,1.2,75,1],[-1.3,3.4,25,11],[.9,2.9,-10,0]]; PX,PY=5.6,2.; HAY=os.path.exists("/tmp/claude-0/s/740390758028/scratchpad/miura/esc/gt400.blend")
GT4=[["gt400",c] for c in ("plata","azul","rojo","blanco","gris","negro")] if HAY else []; L70=[["espada","giallo"],["miura-sv","corsa"],["espada","gris"],["miura-sv","lima"],["espada","azulm"]]
es=[
*[N(i,"fabrica",[[q[0]+PX,q[1]+PY,q[2]] for q in c],[[q[0]+PX,q[1]+PY,q[2]] for q in m],f,3.2,noche=1,puesto=[PX,PY],giro=24,focos=[(0,1),(0,12),(9,12)],gente=g,linea=l,motores="gt",lonas=[] if l else [[0,DY,0] for DY in (-5.4,.2,5.8,11.4,17.)]+[[10.4,9.5,0],[10.4,15,0]]) for i,c,m,f,g,l in (
  ("noche",[[3.4,-3.9,1.75],[2.7,-4.1,1.55]],[[-.4,.5,.75],[-.4,.5,.75]],[44,42],TRES,GT4),
  ("noche2",[[2.9,-2.2,1.25],[2.4,-2.5,1.15]],[[-.3,.5,.90],[-.3,.5,.90]],[44,42],[[-2.9,2.2,60,1],[-1.3,3.9,25,11],[1.3,3.4,-10,0]],GT4),
  ("noche3",[[2.9,-2.9,1.55],[2.2,-3.1,1.35]],[[0,.4,.75],[0,.5,.75]],[44,40],[[-1.7,1.6,-60,11]],L70),
  ("noche4",[[2.4,-3.4,1.4],[4.2,-5.2,2.1]],[[-.2,.4,.75],[-.2,.5,.85]],[40,44],TRES,GT4))],
 N("traza","mesa",[[.30,-.62,.42],[-.02,-.56,.46]],[[-.10,-.02,0],[.02,0,0]],[38,38],5,dibujo="dibujo-miura.png",traza=[0,.85,.05],carrito=dict(pos=[3,3],giro=0)),
 N("maqueta","mesa",[[.40,-.42,.15],[.18,-.50,.10]],[[-.02,0,.04],[0,-.01,.045]],[38,35],5,dibujo="dibujo-miura.png",traza=[-2,-1,.2],carrito=dict(pos=[.0,-.02],giro=48)),
 N("largo","fantasma",[[-4.6,-2.6,2.6],[-4.3,-1.0,2.7]],[[0,.4,.45],[0,.5,.45]],[42,38],5.6,gira=[900,960]),
 N("mini","fantasma",[[-3.7,-6.6,2.4],[-3.1,-6.3,2.2]],[[-1.2,-.1,.45],[-1.2,-.1,.45]],[46,43],5.6,mini=[-2.6,0,0]),
 N("gira","fantasma",[[-4.3,-1.4,2.7],[-3.7,-.2,2.5]],[[0,.5,.45],[0,.7,.45]],[40,36],5.6,gira=[18,80]),
 N("doce","doce",[[-1.6,-1.4,1.15],[-1.2,-1.45,.95]],[[0,0,.55],[0,0,.55]],[40,38]),
 N("chasis","salon",[[-3.7,-2.6,1.65],[-3.2,-2.7,1.4]],[[0,.3,.45],[0,.3,.45]],[42,38],1.1,giro=20,gente=[],**TU),
 N("agujeros","salon",[[-2.2,-1.5,.85],[-1.9,-.3,.95]],[[-.2,-.1,.35],[-.1,.7,.5]],[38,36],giro=0,gente=[],**TU),
 N("turin","salon",[[3.5,-2.3,1.45],[2.7,-2.6,1.3]],[[-.8,1.2,.95],[-.6,1.2,.9]],[56,52],1.1,giro=20,**TU),
 N("perfil","museo",[[-1.0,-7.4,1.0],[.3,-7.0,.9]],[[0,0,1.0],[0,0,.95]],[40,38],5.6,letrero="1.05 m",autos=[["miura",0,0,90,"miura"]]),
 N("pestanas","museo",[[-1.5,-3.6,.86],[-1.05,-3.3,.78]],[[-.56,-1.6,.60],[-.58,-1.6,.60]],[24,20],8,autos=[["miura",0,0,0,"miura"]]),
 N("abre","salon",[[-3.5,3.2,2.0],[-2.8,3.0,2.1]],[[0,.9,.55],[0,1.1,.5]],[50,46],1.1,abre=[8,60,0,56],dentro="nada",giro=0,gente=[],**GE),
 N("nocabe","salon",[[-1.9,-.3,2.1],[-1.6,.0,2.0]],[[0,1.25,.35],[0,1.25,.35]],[48,44],1.1,n=70,abre=[0,1,58,58],dentro="nada",giro=0,gente=[],**GE),
 N("lastre","salon",[[-2.6,-.5,2.2],[-2.1,-.1,2.1]],[[0,1.25,.4],[0,1.25,.4]],[48,44],1.1,abre=[0,1,58,58],dentro="lastre",giro=0,gente=[],**GE),
 N("cierra","salon",[[-3.0,3.1,1.9],[-2.3,3.1,1.6]],[[0,1.2,.6],[0,1.6,.6]],[48,38],1.1,abre=[2,34,56,0],dentro="lastre",candado=1,giro=0,gente=[],**GE),
 N("ginebra","salon",[[-3.2,-2.75,1.5],[-2.9,-2.8,1.35]],[[-.1,.1,.6],[0,.1,.6]],[64,58],1.1,giro=28,flash=[14,38,61,90,112],destellos=[[-3,-4.5],[3,-4]],**GE),
 N("prensa","salon",[[1.7,2.7,1.5],[.9,2.8,1.45]],[[-.1,-.9,1.0],[-.1,-.9,1.0]],[50,46],1.2,giro=8,flash=[10,29,48,70,96,118],destellos=[[-2.2,-4.8],[.4,-5]],**GE),
 N("dehesa","dehesa",[[-3.8,-6.2,1.35],[-3.0,-6.0,1.25]],[[.4,3,.95],[.4,3,.95]],[42,38],5.6,coche=[-1.4,1.0,20,"giallo"],toro=[[5.5,17,60,1],[8.5,20,-60,1],[1.5,22,80,1],[-6,19,-100,1]],sol=14,sol_giro=230),
 N("casino","casino",[[-5.6,-7.6,1.7],[-4.2,-6.6,1.7]],[[0,3,2.4],[0,2,1.6]],[58,50],2.2),
 N("plaza","casino",[[4.6,-5.2,1.9],[3.4,-5.6,1.6]],[[0,1.4,1.0],[0,1.4,.9]],[50,46],1.1),
 N("rodeado","casino",[[3.0,-4.4,1.5],[1.6,-4.6,1.3]],[[0,1,.75],[0,1,.75]],[48,44],1.1),
 N("estrellas","casino",[[-1.9,-3.75,.84],[-1.2,-3.7,.76]],[[.2,1,.75],[.1,1,.75]],[54,50],1.1),
 N("aire","aire",[[-4.7,-3.2,.9],[-4.7,-1.6,.8]],[[0,-.75,.5],[0,-.75,.5]],[50,46],5.6,lineas=1),
 N("aire2","aire",[[-2.6,-5.2,.45],[-2.3,-4.9,.4]],[[0,-1.0,.5],[0,-1.0,.55]],[42,38],5.6,lineas=1,cuando=[0,40]),
 N("gotas","webers",[[-1.0,1.3,1.35],[-.7,1.15,1.2]],[[0,.05,.75],[0,.05,.72]],[42,38],4),
 N("fuego","webers",[[-1.1,1.5,1.2],[-.95,1.4,1.05]],[[0,.05,.75],[0,.05,.75]],[44,42],4,desde=-20,fuego=4),
 N("obra","obra",[[-2.7,-6.2,1.0],[-2.2,-5.2,.9]],[[.6,0,.6],[.6,0,.6]],[42,38],4,expo=1.1,autos=[["miura-jota",.8,0,"jota",None,{"faros":900}]]),
 N("obra2","obra",[[3.2,6.4,1.3],[2.4,5.4,1.0]],[[.6,-2,.7],[.6,-2,.7]],[46,42],4,expo=1.5,autos=[["miura-jota",.8,0,"jota",None,{"faros":900}]],v=1.9),
 N("chalet","nieve",[[-6.0,-6.6,1.9],[-5.0,-5.8,1.6]],[[.2,2.8,2.5],[.2,2.2,1.9]],[58,52],5.6,color="granada"),
 N("nieve","nieve",[[2.6,-4.8,1.0],[1.8,-4.8,.9]],[[.1,.8,.8],[.1,.8,.8]],[44,40],4,color="granada"),
 N("palacio","palacio",[[-4.8,-4.8,1.5],[-3.6,-5.0,1.35]],[[0,1,.9],[0,1,.85]],[52,46],1.1,color="granada_c"),
 N("polvo","palacio",[[2.8,-4.0,1.25],[3.4,-4.6,1.4]],[[0,.6,.6],[0,.8,.8]],[42,46],1.1,polvo=1,color="granada_c"),
 N("subasta","museo",[[-3.9,-4.6,1.35],[-3.0,-4.9,1.2]],[[.2,0,1.0],[.2,0,.95]],[46,42],5.6,claro=1.8,letrero="1997",letrero_x=6.6,autos=[["miura-svj",0,0,24,"granada_c"]]),
 N("sinpestanas","museo",[[-1.5,-3.6,.86],[-1.05,-3.3,.78]],[[-.56,-1.6,.60],[-.58,-1.6,.60]],[26,22],8,autos=[["miura-sv",0,0,0,"oro"]]),
 N("countach","museo",[[-5.6,-6.4,1.35],[-3.3,-7.3,1.15]],[[-1.4,.6,.60],[.15,.2,.52]],[40,38],5.6,claro=1.7,autos=[["miura",-2.5,1.6,28,"miura"],["countach",1.5,-.4,24,"giallo"]]),
 N("countach2","museo",[[3.3,-4.6,1.0],[2.2,-5.0,.85]],[[1.0,-.9,.50],[1.0,-.9,.50]],[42,38],4,claro=1.7,autos=[["miura",-2.7,1.5,30,"miura"],["countach",1.3,-.5,-32,"giallo"]]),
 N("final","museo",[[-1.8,-8.6,1.6],[.4,-8.3,1.25]],[[0,0,.9],[0,0,.86]],[50,48],5.6,n=300,letrero="MIURA",autos=[["miura",-1.7,0,24,"miura"],["miura-sv",1.7,0,-24,"oro"]]),
 # réplicas de fotos reales: la cámara termina en el encuadre exacto
 R("rep-ginebra","ginebra",[-.55,1.75,-.6],[.12,-.6,.62],[.5,.56,1.0]),
 R("rep-quinientos","quinientos",[-1.8,4.6,.5],[-.3,-.6,.85],[.5,.52,1.15]),
 R("rep-nuccio","nuccio",[-.35,1.0,.15],[-.15,-.9,.72],[.5,.60,1.0]),
 R("rep-jota","jota70",[-1.6,5.2,-.7],[-.35,-.8,.45],[.5,.6,1.0]),
 R("rep-puerto","puerto",[-.5,2.3,-.45],[.1,-.6,.55],[.5,.5,1.0]),
 R("rep-sv","sv",[.6,4.4,.4],[.05,1.6,.62],[.5,.62,1.0]),
 R("rep-bertone","bertone",[-.25,2.0,.2],[.05,1.0,.66],[.5,.55,1.06]),
 R("rep-ginebra2","ginebra",[.5,1.1,-.75],[-.1,-1.4,.55],[.5,.45,1.12]),
 R("alpes","puerto",[1.2,.9,-.25],[.3,0,.55],[.46,.5,1.12],modelo="miura",color="miura"),
 R("tunel","puerto",[-.75,3.0,-.55],[.45,-1.1,.5],[.40,.5,1.35],modelo="miura",color="miura"),
 N("clavos","nieve",[[3.7,-3.3,.75],[3.1,-2.9,.55]],[[.5,-.2,.5],[.45,-.3,.45]],[38,34],2,color="granada"),
 N("linea65","fabrica",[[4.4,-6.6,1.35],[4.3,-4.6,1.5]],[[.5,1.0,.75],[.5,2.6,.75]],[42,42],5,linea=[["gt400",c] for c in ("plata","corsa","gris","azul","blanco","rojo","verde")],otros=[["gt400",c,13.6,-3+6.6*k,0] for k,c in enumerate(("azul","plata","negro","rojo"))],motores="gt",gente=[[1.38,1.75,-60,10],[-1.45,.6,95,11],[1.35,5.6,-100,11],[1.3,7.8,-70,10],[-1.4,13.6,90,10],[1.35,15.3,-90,10],[4.9,4.4,130,1],[5.7,5.1,-50,0]]),
 N("fabrica","fabrica",[[0,-5,1]]*2,[[0,0,1]]*2,[40,40],5,foto=1,corte=[.5,.55,1.0],a=[4.6,-7.2,1.55],ve=[.2,3.5,.75],por=[8.0,-13.4,1.9],lente=.55,gente=[[1.42,-.35,-90,10],[-1.5,7.2,90,11],[1.45,8.2,-95,10],[4.3,5.5,160,7],[1.4,15.6,-80,11],[5.6,-3.4,75,11]]),
]
json.dump(dict(coche=g["coche"],color=g["color"],defensas=g["defensas"],lienzo=[1920,1080],escenas=es),open(E+"miura-epoca.json","w"),ensure_ascii=False,indent=1)
M={t["d"][3:] for t in json.load(open(E+"miura-montaje.json"))["tomas"] if t["t"]=="3d"}; I={e["id"] for e in es}; print(len(es),"faltan",M-I,"sobran",I-M)
