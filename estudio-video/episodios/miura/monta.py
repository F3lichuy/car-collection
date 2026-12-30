import json,os,glob
S="/tmp/claude-0/s/740390758028/scratchpad/miura/"; F=S+"f/"; n=F+"n/"; g=F+"gs/"; v=S+"v/"; J=F+"j/"; q="/tmp/claude-0/s/740390758028/scratchpad/hist/yt/g/"; am=lambda k:glob.glob(F+f"ci/*{k}*")[0]
T=[]
def s(en,t,pie=None,**k): d=dict(en=en,t=t,**k); d.update(pie=pie) if pie else 0; T.append(d)
D=lambda en,d,pie=None,**k:s(en,"3d",pie,d="v3/"+d,**k)
def P(en,f,pie=None,**k): k.setdefault("ruido","foto"); s(en,"foto",pie,f=f,**k)
V=lambda en,f,ss,pie=None,**k:s(en,"video",pie,f=f,s=ss,**k)
def Z(en,set,c,pie=None,**k): s(en,"set",pie,set=set,c=c,ruido=k.pop("ruido",set.split("_")[0]),**k)
foto=lambda f,**k:dict(t="foto",f=f,**k); vid=lambda f,ss,**k:dict(t="video",f=f,s=ss,**k); pag=lambda n,*m:dict(t="pagina",pagina=n,marca=[[i,e] for i,e in m])
gen=F+"ci/lamborghini-miura-1966-geneva.jpg"; tor=F+"ci/lamborghini-p400-torino-1965.jpg"; svj=am("carpixel"); sv=v+"sv.mp4"; C="Lamborghini Miura SV"
# gancho: solo material real
P([0],gen,"Salón de Ginebra, 1966",de=[.45,.6,1.0],a=[.40,.62,1.25],ruido=None); P([0,"Y"],n+"do04.jpg",de=[.5,.52,1.0],a=[.66,.48,1.35])
P([1],g+"02.jpg",de=[.5,.35,1.05],a=[.5,.3,1.3]); V([1,"quemaba",-.25],v+"ij2.mp4",231.0,de=[.5,.55,1.1]); V([1,"despegaba",-.25],sv,64.0,v=.58,de=[.5,.5,1.05]); P([1,"todos",-.2],n+"do21.jpg",de=[.45,.42,1.1],a=[.4,.42,1.3])
V([2],sv,433.6,de=[.5,.5,1.05]); P([2,"Lamborghini"],F+"rep/fi72.png",de=[.45,.5,1.0],a=[.42,.52,1.25])
# patrón
Z([3],"tele",foto(n+"do20.jpg",bn=1,de=[.5,.36,1.0],a=[.55,.40,1.25]),"Ferruccio Lamborghini",prende=1); D([3,"lleva"],"linea65"); P([3,"Rápidos,",-.2],n+"cs30.jpg","Lamborghini 350 GT",de=[.5,.5,1.0],a=[.52,.52,1.2])
P([4],F+"fab/g194.jpg","Ferruccio Lamborghini, en su fábrica",de=[.45,.42,1.0],a=[.40,.40,1.25])
P([5],g+"02.jpg","Ferruccio Lamborghini y Gian Paolo Dallara, 1963",de=[.45,.36,1.1],a=[.55,.33,1.15]); P([5,"Gian"],g+"02.jpg","Gian Paolo Dallara",de=[.72,.26,2.0],a=[.74,.24,2.4],ruido=None); D([5,"Stanzani",-.45],"noche") ; P([5,"Bob"],n+"cs35.jpg","El chasis, en la fábrica",de=[.4,.5,1.05],a=[.55,.45,1.25])
D([6],"noche2")
# motor
D([7],"traza"); P([7,"empiezan"],n+"do10.jpg","Dibujo del Miura",de=[.30,.35,1.2],a=[.70,.40,1.35])
P([8],n+"do11.jpg","El V12",de=[.5,.5,1.05],a=[.52,.45,1.3]); D([8,"Si"],"largo")
D([9],"mini"); Z([9,"Dallara"],"revista_der",pag("mini",(0,[9,"obra",-.5])))
D([10],"gira"); P([10,"Y"],n+"do09.jpg","El Miura por dentro",de=[.5,.5,1.0],a=[.72,.45,1.7])
D([11],"doce"); P([11,"pegados"],g+"05.jpg","Los carburadores del V12",de=[.5,.5,1.05],a=[.5,.5,1.3])
# turín
Z([12],"tele",foto(tor,bn=1,de=[.5,.55,1.05],a=[.5,.6,1.2]),"Salón de Turín, 1965",prende=1); D([12,"Lamborghini"],"chasis"); P([12,"Sin"],n+"do19.jpg","El chasis del Miura, 1965",de=[.35,.6,1.12],a=[.45,.55,1.35])
D([13],"agujeros"); P([13,"Y"],g+"03.jpg",de=[.5,.5,1.05],a=[.55,.45,1.35])
D([14],"turin"); D([14,"último",-.15],"rep-nuccio"); P([14,"queda",-.3],F+"wk/1967_Miura_and_Nuccio.jpg","Nuccio Bertone con un Miura, 1967",de=[.5,.60,1.0],a=[.60,.42,1.25])
# dibujo
P([15],n+"do18.jpg","Dibujo original, firmado por Gandini",de=[.5,.6,1.15],a=[.42,.66,1.4])
P([16],q+"testudo.jpg","Giorgetto Giugiaro",de=[.86,.32,1.35],a=[.93,.27,1.9]); P([16,"En"],n+"do17.jpg","Nuccio Bertone y Marcello Gandini",de=[.5,.42,1.05],a=[.74,.36,1.8])
Z([17],"revista_der",pag("pleito",(0,[17,"yo"]))); Z([18],"revista_der",pag("pleito",(0,[17,"yo"]),(1,[18,"setenta"])),ruido=None,u=[.6,1])
P([19],n+"cs44.jpg",de=[.5,.55,1.0],a=[.5,.56,1.15]); D([19,"Apenas"],"perfil"); P([19,"Persianas"],n+"cs43.jpg",de=[.5,.42,1.1],a=[.45,.36,1.6]); D([19,"unos",-.25],"pestanas")
P([20],g+"12.jpg","Gian Paolo Dallara, hoy",de=[.42,.42,1.1],a=[.42,.38,1.35]); D([20,"dijo"],"maqueta")
# ginebra
D([21],"rep-ginebra2","Salón de Ginebra, 1966"); P([21,"termina",-.2],n+"do16.jpg",de=[.45,.45,1.15],a=[.40,.42,1.4]); D([21,"Y"],"abre"); D([22],"nocabe"); D([23],"lastre"); D([23,"y"],"cierra")
D([24],"ginebra"); D([24,"jefe",-.25],"prensa"); D([24,"uno",-.1],"rep-ginebra"); P([25,"estrella",-.3],gen,"Salón de Ginebra, 1966",de=[.5,.56,1.0],a=[.45,.60,1.2])
# toro
P([26],n+"la64.jpg",de=[.45,.5,1.05],a=[.42,.5,1.5]); D([26,"Ferruccio"],"dehesa"); P([26,"rancho",-.1],F+"to/a4.jpg","Toros de Miura, en el rancho de la familia",de=[.72,.66,1.35],a=[.60,.64,1.75]); P([26,"criador",-.1],F+"to/a7.jpg","Jocinero, toro de Miura, 1862",de=[.52,.42,1.05],a=[.55,.36,1.35])
P([27],n+"cs54.jpg","Lamborghini Aventador: también lleva nombre de toro",de=[.5,.5,1.0],a=[.5,.52,1.2])
# mónaco
D([28],"casino"); D([28,"estaciona",-.3],"plaza"); V([28,"lo",-.1],sv,269.3,C,son=1.7,de=[.5,.5,1.05])
# el escape, con el micrófono atrás: la música se calla (solo) y se oye completo
V([28,"fin",-.05],sv,230.08,"El escape del Miura",fa=sv,sa=790.8,sd=6.3,son=2.6,solo=1,de=[.5,.5,1.05],a=[.42,.56,1.15]); V([28,"fin",2.45],sv,793.3,C,de=[.5,.5,1.05])
D([29],"rodeado"); Z([29,"Un"],"revista_der",pag("jenk",(0,[29,"más"])))
D([30],"rep-bertone"); P([30,"piden",.25],n+"do15.jpg","Miura de los primeros años",de=[.5,.55,1.06],a=[.5,.58,1.2]); P([31],n+"do22.jpg","La línea de producción, en Sant'Agata",de=[.5,.55,1.0],a=[.5,.55,1.0]); D([31,"vender",.1],"fabrica",tine=[.35,1.6]); D([31,"más",-.15],"rep-quinientos"); P([31,"sesenta.",-.1],n+"do12.jpg","El Miura número 500",de=[.5,.52,1.15],a=[.52,.45,1.35])
# peligro
D([32],"rep-puerto"); P([33],F+"rep/fi72.png","Lamborghini Miura SV",de=[.5,.5,1.0],a=[.45,.52,1.2]); D([33,"aire",-.3],"aire"); D([33,"levantaba",-.3],"aire2"); V([33,"dirección",-.3],sv,200.2,C,v=.68,de=[.5,.5,1.05]); 
Z([34],"revista_der",pag("frenos",(0,[34,"Lo"]))); P([35],g+"04.jpg","Los carburadores, arriba del motor",de=[.5,.45,1.05],a=[.52,.4,1.4]); D([35,"Si"],"gotas"); D([35,"caía"],"fuego"); 
# película
Z([36],"tele",vid(v+"ij-miura.mp4",.1,de=[.5,.5,1.3]),"«The Italian Job», 1969",prende=1); D([36,"necesita",-.3],"alpes"); V([36,"Y"],v+"ij2.mp4",231.2,"«The Italian Job», 1969",son=.8,de=[.5,.5,1.02])
V([37],v+"ij2.mp4",236.45,"«The Italian Job», 1969",son=.8,de=[.45,.42,1.05],a=[.52,.46,1.2]); D([37,"manejar",-.35],"tunel") ; P([37,"Naranja"],n+"cs42.jpg","El Miura de la película, hoy",de=[.5,.5,1.05],a=[.48,.52,1.25])
P([38],n+"do06.jpg","Los asientos originales del coche",de=[.5,.5,1.0],a=[.55,.5,1.2]); Z([38,"Enzo"],"revista_der",pag("moruzzi",(0,[38,"negros",-.6])))
P([39],F+"cabecera.jpg","«The Italian Job», 1969",de=[.42,.5,1.32],a=[.25,.52,1.7]); Z([39,"Si"],"tele",vid(v+"ij-miura.mp4",1.1,de=[.5,.5,1.3]),"«The Italian Job», 1969",prende=1); P([39,"blancas",-.95],F+"cabecera.jpg","«The Italian Job», 1969",de=[.10,.58,2.6],a=[.10,.60,3.0],ruido=None)
V([40],v+"ij-minis.mp4",0,"«The Italian Job», 1969",de=[.5,.5,1.3]); P([40,"Y"],n+"cs41.jpg","El Miura de la película, hoy",de=[.5,.5,1.05],a=[.5,.52,1.25]); P([40,"apareció"],g+"07.jpg",de=[.5,.55,1.0],a=[.5,.58,1.25]); P([40,"2019",-.35],n+"do01.jpg","Chasis 3586, certificado en 2019",de=[.5,.55,1.05],a=[.55,.6,1.3])
P([40,"confirmó",-.3],n+"do08.jpg",de=[.5,.6,1.05],a=[.5,.66,1.35])
# dueños
P([41],n+"cs37.jpg",de=[.5,.5,1.0],a=[.5,.52,1.2]); D([42],"estrellas"); P([42,"Miles"],n+"fi73.jpg",de=[.5,.55,1.05],a=[.45,.58,1.3]); P([42,"rompió",-.4],n+"la62.jpg",de=[.43,.5,1.0],a=[.43,.52,1.4])
P([43],am("437516"),"Lamborghini Miura S",de=[.5,.55,1.05],a=[.5,.58,1.25]); Z([43,"Panama",-.1],"tele",vid(v+"panama.mp4",157.0),"Van Halen, «Panama», 1984",prende=1); P([43,"Miura",-.35],am("261492"),"El V12, en un Miura S",de=[.55,.5,1.05],a=[.52,.45,1.3])
V([43,"fin",.1],v+"panama.mp4",163.0,"«Panama», video oficial, 1984. El motor es el Miura",son=2.8,solo=1,de=[.5,.5,1.0],a=[.5,.5,1.05])
# jota
D([44],"noche3"); D([44,"sus",-.2],"rep-jota"); P([44,"competencia",.2],F+"rep/jota70.png","El Jota original, 1970",de=[.5,.6,1.0],a=[.45,.64,1.3])
Z([45],"revista_der",pag("wallace",(0,[45,"demostrar",-.35]))); 
P([46],J+"jo2.jpg","El Jota original, 1970",de=[.45,.62,1.05],a=[.42,.70,1.5]); D([46,"Lo"],"obra"); D([46,"todavía"],"obra2")
P([47],J+"v1.jpg","Miura SVJ, 1972",de=[.5,.55,1.05],a=[.48,.6,1.25]); P([47,"fábrica"],J+"v2.jpg","Otro de los SVJ, con dorado",de=[.5,.5,1.0],a=[.52,.55,1.25]); P([47,"El"],J+"sa.jpg","El SVJ del sha, 1971",de=[.5,.5,1.05],a=[.5,.55,1.25]); Z([47,"sha",-.1],"tele",vid(v+"cbs.mp4",22,de=[.5,.42,1.4]),"El sha de Irán, en CBS, 1976",prende=1); P([47,"granate,",-.1],n+"cs51.jpg","El SVJ del sha",de=[.5,.62,1.5],a=[.55,.68,1.9])
# sha
D([48],"chalet"); D([48,"antes"],"nieve"); D([48,"Con"],"clavos")
D([49],"palacio"); V([49,"1979",-.35],v+"cbs.mp4",42,"El sha de Irán, en CBS, 1976",de=[.5,.45,1.36]); D([49,"coche",-.4],"polvo")
P([50],J+"sb.jpg","El SVJ del sha, hoy",de=[.5,.5,1.0],a=[.52,.58,1.25]); D([50,"Y"],"subasta"); P([50,"Pagó"],n+"cs51.jpg","El SVJ del sha, hoy",de=[.5,.52,1.0],a=[.48,.58,1.25])
# cierre
D([51],"rep-sv"); P([51,"Más"],n+"cs48.jpg","Lamborghini Miura SV",de=[.5,.62,1.0],a=[.5,.62,1.25]); D([51,"Sin"],"sinpestanas")
V([52],sv,853.4,C,de=[.5,.5,1.05]); D([52,"Lo",-.1],"countach"); D([52,"el",-.1],"countach2")
P([53],n+"do02.jpg",de=[.5,.5,1.0],a=[.5,.45,1.3])
V([53,"Desde"],sv,904.45,"Un Ferrari F40 y un Miura: los dos, con el motor atrás",v=.93,de=[.5,.5,1.05])
D([54],"noche4"); P([54,"que"],n+"do18.jpg",de=[.5,.6,1.15],a=[.5,.62,1.3])
D([55],"final")
mus=S+"mus/"
M=dict(nombre="miura-larga",fps=30,crf=17,cola=7,marca="BESPOKE ICONS",tomas=T,canciones=[dict(f=mus+"Bossa Antigua.mp3",s=0),dict(f=mus+"Dances and Dames.mp3",s=0,en=[15]),dict(f=mus+"Samba Isobel.mp3",s=4,en=[26]),dict(f=mus+"Spy Glass.mp3",s=2,en=[36]),dict(f=mus+"Faster Does It.mp3",s=2,en=[41]),dict(f=mus+"Lobby Time.mp3",s=2,en=[48]),dict(f=mus+"Bossa Antigua.mp3",s=60,en=[51])])
json.dump(M,open("/home/user/car-collection/estudio-video/episodios/miura-montaje.json","w"),ensure_ascii=False,indent=1)
G=json.load(open("/home/user/car-collection/estudio-video/episodios/miura-larga.json"))["tomas"]; li=lambda s:"".join(c for c in s.lower() if c.isalnum())
for t in T:
    c=t.get("c",t)
    if c.get("f") and not os.path.exists(c["f"]): print("FALTA",c["f"])
    for e in [t["en"]]+[m[1] for m in c.get("marca",[])]:
     w=[li(x) for x in G[e[0]]["texto"].split()]
     if len(e)>1 and not any(x.startswith(li(e[1])) for x in w): print("PALABRA",e)
r={}; [r.__setitem__(t["t"],r.get(t["t"],0)+1) for t in T]; print(len(T),r)
