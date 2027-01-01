import json,os
A="/tmp/claude-0/s/740390758028/scratchpad/a155/"; W=A+"f/w/"; v=A+"v/"; E="/home/user/car-collection/estudio-video/episodios/"
w=lambda n:W+n+".img"; T=[]
def s(en,t,pie=None,**k): d=dict(en=en,t=t,**k); d.update(pie=pie) if pie else 0; T.append(d)
D=lambda en,d,pie=None,**k:s(en,"3d",pie,d="v3/"+d,**k)
def P(en,f,pie=None,**k): k.setdefault("ruido","foto"); s(en,"foto",pie,f=w(f),**k)
V=lambda en,f,ss,pie=None,**k:s(en,"video",pie,f=v+f+".mp4",s=ss,**k)
def Z(en,set,c,pie=None,**k): s(en,"set",pie,set=set,c=c,ruido=k.pop("ruido",set.split("_")[0]),**k)
foto=lambda f,**k:dict(t="foto",f=w(f),**k); vid=lambda f,ss,**k:dict(t="video",f=v+f+".mp4",s=ss,**k); pag=lambda n,*m:dict(t="pagina",pagina=n,marca=[[i,e] for i,e in m])
dtm,ad,lar,sin,itc,die,btc,spot,del_="x8zywd x5ufrdn x3od4ow x3od4or x3365ny x6as1x9 x4ykgr7 x10o38t x430lp".split()
Q=dict(de=[.5,.5,1.36],a=[.5,.5,1.42])   # videos 4:3
# gancho: solo material real
P([0],"italp/04","Alfa Romeo 155, 1992",de=[.5,.55,1.0],a=[.42,.58,1.25],ruido=None); P([0,"Decían"],"italp/05",de=[.5,.55,1.05],a=[.55,.55,1.35])
V([1],dtm,154.2,**Q); P([1,"y",-.1],"alvo/02",de=[.5,.55,1.0],a=[.55,.62,1.3])
V([2],ad,6,de=[.5,.5,1.05]); P([2,"Alfa"],"entus/14",de=[.5,.5,1.0],a=[.62,.52,1.3])
# 1935
D([3],"bosque35","Nürburgring",bn=1); P([3,"Gran"],"maestro/08","Alfa Romeo en un Gran Premio de los treinta",de=[.5,.5,1.05],a=[.52,.45,1.35])
P([4],"maestro/12","Auto Union",de=[.5,.5,1.05],a=[.45,.5,1.3]); P([4,"italiano",-.3],"maestro/11","Tazio Nuvolari",de=[.5,.14,1.0],a=[.53,.12,1.12]); Z([4,"llega"],"tele",foto("maestro/07",bn=1,de=[.5,.5,1.05],a=[.58,.5,1.25]),"El Alfa Romeo P3",prende=1)
P([5],"maestro/09",de=[.5,.55,1.05],a=[.32,.55,1.5]); D([5,"revienta",-.35],"llanta",bn=1); P([5,"Nuvolari"],"maestro/07","Nuvolari, con el Alfa Romeo P3",de=[.6,.5,1.0],a=[.45,.5,1.35]); P([5,"pasa",.45],"maestro/06","Tazio Nuvolari",de=[.5,.3,1.0],a=[.5,.22,1.3])
D([6],"bosque35b",bn=1)
# la calle
V([7],spot,16,"Anuncio del Alfa Romeo 155",**Q); D([7,"presenta",-.2],"estreno","Salón de Ginebra, 1992"); D([7,"155",.55],"rep-press"); P([7,"cola",-.1],"italp/04",de=[.5,.55,1.0],a=[.68,.55,1.5])
D([8],"plataforma"); D([8,"lo"],"adelante"); P([8,"Para"],"ph/00","Alfa Romeo 155",de=[.5,.55,1.05],a=[.38,.58,1.35]); D([8,"eso"],"gemelos")
# lancia
Z([9],"tele",vid(del_,36,de=[.5,.5,1.36]),"Lancia Delta Integrale",prende=1); V([9,"después"],del_,83.5,"Lancia Delta Integrale",**Q); D([9,"ganarlo",.35],"rally"); D([9,"Y"],"nave")
D([10],"pasa"); D([10,"turbo,",-.2],"integral"); P([10,"llaman",-.25],"entus/08","Alfa Romeo 155 GTA, 1992",de=[.5,.55,1.05],a=[.62,.45,1.6])
P([11],"entus/10","Alfa Romeo 155 GTA, 1992",de=[.5,.5,1.0],a=[.48,.5,1.2]); D([11,"corren"],"veinte")
# la locura
P([12],"entus/15","Giorgio Pianta, a la izquierda",de=[.42,.42,1.05],a=[.40,.35,1.35]); D([12,"mira",.1],"pianta"); V([12,"DTM"],dtm,61.4,"DTM, 1993",**Q)
P([13],"quoti/02","DTM, 1993",de=[.5,.55,1.05],a=[.5,.58,1.25]); D([13,"seis",-.1],"seis"); P([13,"casi"],"entus/05","El V6, desarmado",de=[.5,.35,1.0],a=[.5,.62,1.15])
D([13,"fin",.15],"rep-proto"); P([14,"nuevo",-.15],"entus/17","Prototipo del 155 para el DTM",de=[.5,.55,1.0],a=[.55,.6,1.15]); D([14,"fibra",-.1],"capas"); D([14,"motor"],"v6"); D([14,"Tracción"],"cuatro")
D([15],"tacometro"); D([15,"Y"],"peso")
P([16],"quoti/01","Alfa Romeo 155 V6 TI",de=[.5,.5,1.0],a=[.5,.52,1.12]); P([16,"dentro",-.25],"stell/29",de=[.5,.5,1.05],a=[.45,.55,1.3]); 
V([16,"fin",.05],lar,5.5,"El escape del V6",son=2.6,solo=1,de=[.5,.5,1.02]); V([16,"fin",2.7],lar,120,"El V6 del 155, desde adentro",son=2.6,solo=1,de=[.5,.5,1.02])
# pilotos
V([17],ad,1.5,"Alessandro Nannini",de=[.5,.5,1.05]); P([17,"Nicola"],"entus/12","Nicola Larini, de rojo, con su equipo",de=[.5,.5,1.05],a=[.42,.42,1.45]); P([17,"piloto",.1],"entus/11","Larini, a la derecha, atrás",de=[.55,.45,1.1],a=[.72,.38,1.7]); P([17,"Y"],"nann/05","Alessandro Nannini",de=[.5,.5,1.0],a=[.5,.45,1.2])
P([18],"nann2/28","Nannini, en el Benetton",de=[.5,.5,1.05],a=[.5,.45,1.25]); P([18,"Pero"],"nann2/24",de=[.5,.5,1.05],a=[.48,.5,1.3]); Z([18,"helicóptero",-.45],"revista_der",pag("nannini",(0,[18,"antebrazo",-.3])))
P([19],"nann2/41","Nannini, después del accidente",de=[.5,.35,1.0],a=[.42,.30,1.25]); P([19,"Fórmula",-.3],"nann2/22",de=[.5,.5,1.05],a=[.5,.4,1.25]); V([19,"vuelve"],ad,3.6,de=[.5,.5,1.05]); D([19,"Con"],"siete")
# zolder
P([20],"diario/02","Zolder, 4 de abril de 1993",de=[.5,.5,1.0],a=[.60,.60,1.35]); D([20,"Bélgica",-.1],"zolder1"); D([20,"ejército",-.7],"zolder2"); D([20,"Alfa"],"zolder3")
V([21],dtm,53.4,"DTM, 1993",**Q); P([21,"Segunda"],"entus/09","Un 155, entre los Mercedes",de=[.5,.55,1.05],a=[.55,.62,1.35]); D([21,"Danner",-.3],"zolder4"); D([21,"Uno,"],"podio")
V([21,"fin",.5],dtm,213.2,"El podio, DTM 1993",son=1.6,**Q)
# el ring
D([22],"ring1"); D([22,"El",-.1],"ring2"); D([22,"Más"],"ring3"); P([22,"alemanes",-.35],"diario/03","Mercedes 190 E, 1993",de=[.5,.5,1.0],a=[.45,.5,1.2])
P([23],"stell/25","Nicola Larini, con el número 8",de=[.5,.5,1.05],a=[.5,.4,1.3]); D([23,"corrido",-.2],"ring4"); V([23,"Y"],dtm,110,"DTM, 1993",**Q)
P([24],"maestro/06","Tazio Nuvolari",de=[.5,.3,1.0],a=[.5,.24,1.2]); D([24,"en"],"rep-larini"); P([24,"rojo.",-.05],"alvo/02","Nicola Larini, DTM 1993",de=[.5,.55,1.0],a=[.5,.58,1.12])
Z([24,"fin",.75],"tele",vid(dtm,156,son=1.5,de=[.5,.5,1.36]),"DTM, 1993",prende=1); V([24,"fin",3.3],dtm,188,"DTM, 1993",son=1.5,**Q)
D([25],"ring5"); V([25,"Y"],dtm,211,"«Larini, campeón 93. Bravo, Nicola»",**Q); Z([25,"contó",-.5],"revista_der",pag("coyote",(0,[25,"orejas,",-.4]))); 
# cajuela
V([26],btc,0,"Silverstone, 1994",de=[.5,.5,1.05]); P([26,"Y"],"topgear/22","El 155 del campeonato británico",de=[.5,.5,1.0],a=[.5,.55,1.25])
P([27],"ph/06","Alfa Romeo 155 Silverstone",de=[.5,.55,1.0],a=[.42,.42,1.4]); D([27,"En"],"cajuela1"); D([27,"sirven",-.2],"cajuela2"); D([27,"calle",-.6],"cajuela3"); P([27,"carreras",-.45],"topgear/12","El coche de Tarquini",de=[.5,.55,1.05],a=[.28,.48,1.7])
P([28],"tct/06","Gabriele Tarquini, 1994",de=[.5,.6,1.05],a=[.42,.66,1.3]); V([28,"Los"],btc,22,"Campeonato británico, 1994",de=[.5,.5,1.05]); D([28,"Ford"],"prueba")
V([29],btc,74.6,"Campeonato británico, 1994",de=[.5,.5,1.05]); D([29,"Alfa"],"camion")
P([30],"topgear/19","El 155 de Tarquini",de=[.5,.5,1.0],a=[.42,.5,1.25]); P([30,"Y"],"topgear/07","Campeones en 1994",de=[.5,.5,1.05],a=[.42,.52,1.3])
# final
V([31],itc,360,"Norisring, 1996",**Q); P([31,"Solo"],"stell/27","Los mandos del 155 DTM",de=[.5,.5,1.05],a=[.42,.5,1.3]); D([31,"costar",-.35],"dinero"); P([31,"En"],"auto/08","Alfa Romeo 155 V6 TI, 1996",de=[.5,.55,1.0],a=[.55,.6,1.25])
V([32],sin,66,"Nannini cuenta la carrera de Singen",de=[.5,.5,1.02]); Z([32,"gana"],"tele",vid(sin,6,de=[.5,.5,1.3]),"Alessandro Nannini, hoy",prende=1)
V([33],die,2,"Diepholz, 1996",de=[.5,.5,1.05]); D([33,"campeonato",-.3],"vacio")
D([34],"calle"); P([34,"1998"],"gta/06","Alfa Romeo 155",de=[.5,.5,1.05],a=[.5,.42,1.3]); P([34,"carreras",-.35],"quoti/00",de=[.5,.7,1.0],a=[.5,.85,1.5])
P([35],"gta/07",de=[.5,.55,1.05],a=[.42,.5,1.3]); V([35,"Solo"],ad,5.75,de=[.5,.5,1.05])
D([36],"final")
mus=A+"../miura/mus/"; K=lambda n,s0,en=None,**k:dict(f=mus+n+".mp3",s=s0,**(dict(en=en) if en else {}),**k)
M=dict(nombre="alfa155-larga",fps=30,crf=17,cola=7,marca="BESPOKE ICONS",tomas=T,canciones=json.load(open(E+"alfa155/musica.json")))
[c.__setitem__("f",A+"mus/"+c["f"]) for c in M["canciones"]]
json.dump(M,open(E+"alfa155-montaje.json","w"),ensure_ascii=False,indent=1)
G=json.load(open(E+"alfa155-larga.json"))["tomas"]; li=lambda s:"".join(c for c in s.lower() if c.isalnum())
for t in T:
    c=t.get("c",t)
    if c.get("f") and not os.path.exists(c["f"]): print("FALTA",c["f"])
    ant=None
    for e in [t["en"]]+[m[1] for m in c.get("marca",[])]:
        p=[li(x) for x in G[e[0]]["texto"].split()]
        if len(e)>1 and e[1]!="fin" and not any(x.startswith(li(e[1])) for x in p): print("PALABRA",e)
r={}; [r.__setitem__(t["t"],r.get(t["t"],0)+1) for t in T]; print(len(T),r)
