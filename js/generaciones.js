/* ======================================================================
   GENERACIONES — la base de conocimiento de la página. No es IA: son datos escritos a mano y reglas (js/clasificador.js).

   Cómo se lee (para agregar un coche basta un renglón):
     # Marca
     = Familia | otros nombres | pistas | formato
         otros nombres   cómo más le dicen ("evo" = Lancer Evolution)
         pistas          palabras que solo cuentan si no hay otra familia (gt3 → 911) · !x = si aparece x, no es · ~x = relleno que se quita
                         * = basta con escribir la generación ("996 GT3", "C6 ZR1")
         formato         cómo queda el nombre: con versión / sin versión. F familia, G generación, V versión. "=" deja el nombre como lo escribiste
     código/otros | años modelo | cómo distinguirla | versiones separadas por ;
         código=Nombre   el nombre que se muestra en lugar del código · ^código = solo si se escribe una de sus versiones
         versión         nombre/otros~años~motor~hp   (lo que no se sabe se deja vacío)
   ====================================================================== */
const GENERACIONES_TXT=`
# Porsche
= 911 | 911, nueve once | *, carrera, carrera s, carrera 4, carrera 4s, carrera gts, gt3, gt3 rs, gt3 touring, gt2, gt2 rs, targa, targa 4, targa 4s | G V/G
Serie F=911 | 1964-1973 | defensas delgadas cromadas, sin fuelles | L~1968; T~1968-1973; E~1969-1973; S~1967-1973; Carrera RS 2.7/Carrera RS/RS 2.7~1973~H6 2.7~210; Carrera RSR~1973
Serie G=911 | 1974-1989 | defensas con fuelles negros | SC~1978-1983~H6 3.0; Carrera 2.7~1974-1975~H6 2.7~210; Carrera 3.0~1976-1977~H6 3.0~200; Carrera 3.2/Carrera~1984-1989~H6 3.2~231; Speedster~1989~H6 3.2~231; SC RS~1984~H6 3.0~255; Carrera RS 3.0~1974~H6 3.0~230
^930 | 1975-1989 | salpicaderas anchas y alerón de charola | Turbo~1975-1989~H6 turbo; Turbo S~1989
964 | 1989-1994 | silueta clásica con defensas integradas | Carrera 2~1990-1994~H6 3.6~250; Carrera 4~1989-1994~H6 3.6~250; Carrera RS/RS~1991-1993~H6 3.6~260; RS America~1993-1994~H6 3.6~250; Turbo 3.6~1993-1994~H6 3.6 turbo~360; Turbo S~1992-1994; Turbo~1991-1994~H6 turbo; Speedster~1993-1994~H6 3.6~250; America Roadster~1992-1994; Carrera RS 3.8~1993~H6 3.8~300
993 | 1994-1998 | faros inclinados; el último enfriado por aire | Carrera S~1997-1998; Carrera 4S~1996-1998; Carrera 4~1995-1998; Carrera RS/RS~1995-1996~H6 3.8~300; Carrera~1994-1998; Targa~1996-1998; Turbo S~1997-1998~H6 3.6 biturbo~450; Turbo~1995-1998~H6 3.6 biturbo~408; GT2~1995-1998~H6 3.6 biturbo
996.1 | 1998-2001 | faros de "huevo estrellado" con la direccional ámbar adentro | Carrera 4~1999-2001~H6 3.4~300; Carrera~1998-2001~H6 3.4~300; GT3~1999-2001~H6 3.6~360
996.2 | 2002-2005 | faros iguales a los del Turbo, defensa rediseñada | Carrera 4S~2002-2005~H6 3.6~320; Carrera 4~2002-2004~H6 3.6~320; Carrera~2002-2004~H6 3.6~320; Targa~2002-2005~H6 3.6~320; 40 Aniversario/40th Anniversary/40 Jahre~2004~H6 3.6~345; GT3 RS~2004-2005~H6 3.6~381; GT3~2003-2005~H6 3.6~381
^996 | 2000-2005 | motor Mezger y carrocería ancha; no tuvo fases .1 y .2 | Turbo S~2005~H6 3.6 biturbo~450; Turbo~2000-2005~H6 3.6 biturbo~420; GT2~2001-2005~H6 3.6 biturbo
997.1 | 2005-2008 | faros redondos, calaveras con focos normales | Carrera 4S~2006-2008~H6 3.8~355; Carrera 4~2006-2008~H6 3.6~325; Carrera S~2005-2008~H6 3.8~355; Carrera~2005-2008~H6 3.6~325; Targa 4S~2007-2008~H6 3.8~355; Targa 4~2007-2008~H6 3.6~325; Turbo~2006-2009~H6 3.6 biturbo~480; GT3 RS~2006-2009~H6 3.6~415; GT3~2006-2009~H6 3.6~415; GT2~2007-2009~H6 3.6 biturbo~530
997.2 | 2009-2012 | LED de día y calaveras de LED; caja PDK disponible | Carrera 4 GTS~2011-2012~H6 3.8~408; Carrera GTS/GTS~2010-2012~H6 3.8~408; Carrera 4S~2009-2012~H6 3.8~385; Carrera 4~2009-2012~H6 3.6~345; Carrera S~2009-2012~H6 3.8~385; Carrera~2009-2012~H6 3.6~345; Targa 4S~2009-2012~H6 3.8~385; Targa 4~2009-2012~H6 3.6~345; Turbo S~2010-2013~H6 3.8 biturbo~530; Turbo~2010-2013~H6 3.8 biturbo~500; GT3 RS 4.0~2011-2012~H6 4.0~500; GT3 RS~2010-2012~H6 3.8~450; GT3~2010-2012~H6 3.8~435; GT2 RS~2010-2012~H6 3.6 biturbo~620; Sport Classic~2010~H6 3.8~408; Speedster~2010-2011~H6 3.8~408
991.1 | 2012-2016 | Carrera sin turbo; calaveras delgadas lisas | Carrera 4 GTS~2015-2016~H6 3.8~430; Carrera GTS/GTS~2014-2016~H6 3.8~430; Carrera 4S~2013-2016~H6 3.8~400; Carrera 4~2013-2016~H6 3.4~350; Carrera S~2012-2016~H6 3.8~400; Carrera~2012-2016~H6 3.4~350; Targa 4S~2014-2016~H6 3.8~400; Targa 4~2014-2016~H6 3.4~350; Turbo S~2013-2016~H6 3.8 biturbo~560; Turbo~2013-2016~H6 3.8 biturbo~520; GT3 RS~2015-2016~H6 4.0~500; GT3~2013-2016~H6 3.8~475; 911 R/R~2016~H6 4.0~500; 50 Aniversario/50 Jahre/50th Anniversary~2013-2014~H6 3.8~400
991.2 | 2017-2019 | faros y calaveras de 4 puntos; Carrera ya con turbo | Carrera 4 GTS~2017-2019~H6 3.0 biturbo~450; Carrera GTS/GTS~2017-2019~H6 3.0 biturbo~450; Carrera T~2018-2019~H6 3.0 biturbo~370; Carrera 4S~2017-2019~H6 3.0 biturbo~420; Carrera 4~2017-2019~H6 3.0 biturbo~370; Carrera S~2017-2019~H6 3.0 biturbo~420; Carrera~2017-2019~H6 3.0 biturbo~370; Targa 4 GTS~2017-2019~H6 3.0 biturbo~450; Targa 4S~2017-2019~H6 3.0 biturbo~420; Targa 4~2017-2019~H6 3.0 biturbo~370; Turbo S Exclusive Series~2017-2018~H6 3.8 biturbo~607; Turbo S~2017-2019~H6 3.8 biturbo~580; Turbo~2017-2019~H6 3.8 biturbo~540; GT3 Touring~2018-2019~H6 4.0~500; GT3 RS~2018-2019~H6 4.0~520; GT3~2017-2019~H6 4.0~500; GT2 RS~2018-2019~H6 3.8 biturbo~700; Speedster~2019~H6 4.0~510
992.1 | 2020-2024 | barra de luz trasera continua; tacómetro análogo | Carrera 4 GTS~2021-2024~H6 3.0 biturbo~480; Carrera GTS/GTS~2021-2024~H6 3.0 biturbo~480; Carrera T~2023-2024~H6 3.0 biturbo~385; Carrera 4S~2019-2024~H6 3.0 biturbo~450; Carrera 4~2020-2024~H6 3.0 biturbo~385; Carrera S~2019-2024~H6 3.0 biturbo~450; Carrera~2020-2024~H6 3.0 biturbo~385; Targa 4 GTS~2021-2024~H6 3.0 biturbo~480; Targa 4S~2020-2024~H6 3.0 biturbo~450; Targa 4~2020-2024~H6 3.0 biturbo~385; Turbo S~2020-2025~H6 3.7 biturbo~650; Turbo~2020-2025~H6 3.7 biturbo~580; GT3 Touring~2021-2024~H6 4.0~510; GT3 RS~2022-2026~H6 4.0~525; GT3~2021-2024~H6 4.0~510; S/T~2023-2024~H6 4.0~525; Dakar~2023-2024~H6 3.0 biturbo~480; Sport Classic~2022-2024~H6 3.7 biturbo~550
992.2 | 2025- | entradas de aire verticales al frente; tablero todo digital | Carrera 4 GTS~2025-~H6 3.6 turbo híbrido~541; Carrera GTS/GTS~2025-~H6 3.6 turbo híbrido~541; Carrera T~2025-~H6 3.0 biturbo~394; Carrera 4S~2025-; Carrera S~2025-; Carrera~2025-~H6 3.0 biturbo~394; Targa 4 GTS~2025-~H6 3.6 turbo híbrido~541; Turbo S~2026-~H6 3.6 biturbo híbrido~711; GT3 Touring~2025-~H6 4.0~510; GT3~2025-~H6 4.0~510
= 356 | 356 | | F G V/F G
Pre-A | 1948-1955 | parabrisas doblado en V |
A | 1956-1959 | parabrisas curvo de una pieza | Speedster~1956-1958; Carrera~1956-1959
B | 1960-1963 | defensa delantera más alta | Super 90~1960-1963; Carrera 2~1962-1963; Roadster~1960-1962
C | 1964-1965 | frenos de disco | SC~1964-1965
= 912 | 912 | | =
912 | 1965-1969 | carrocería de 911 con motor de 4 cilindros |
912 E | 1976 | carrocería serie G | 
= 914 | 914 | | =
914 | 1969-1976 | motor central, techo desmontable | 914/6~1970-1972~H6 2.0~110
= 924 | 924 | | =
924 | 1976-1988 | | Carrera GT~1980-1981~L4 2.0 turbo~210; Turbo~1979-1983; S~1986-1988
= 928 | 928 | | =
928 | 1978-1995 | | GTS~1992-1995~V8 5.4~350; GT~1989-1991~V8 5.0~330; S4~1987-1991~V8 5.0; S~1980-1986
= 944 | 944 | | =
944 | 1982-1991 | | Turbo S~1988~L4 2.5 turbo~250; Turbo~1985-1991~L4 2.5 turbo; S2~1989-1991~L4 3.0~211; S~1987-1988
= 968 | 968 | | =
968 | 1992-1995 | | Turbo RS~1993; Turbo S~1993~L4 3.0 turbo~305; Club Sport/CS~1993-1995~L4 3.0~240
= 906 | 906, carrera 6 | | =
906 | 1966 | | 
= Carrera GT | carrera gt | !924 | =
980 | 2004-2007 | | Carrera GT~2003-2007~V10 5.7~612
= 918 Spyder | 918, 918 spyder | | =
918 | 2013-2015 | | Weissach~2013-2015~V8 4.6 híbrido~887
= Boxster | boxster, 718 boxster, 718 spyder | | F G V/F G
986.1 | 1997-2002 | faros de "huevo estrellado", medallón de plástico | S~2000-2002~H6 3.2~252
986.2 | 2003-2004 | direccionales claras, medallón de vidrio | S 550 Spyder~2004; S~2003-2004~H6 3.2~260
987.1 | 2005-2008 | | RS 60 Spyder~2008; S~2005-2008
987.2 | 2009-2012 | LED de día | Spyder~2010-2012~H6 3.4~320; S~2009-2012~H6 3.4~310
981 | 2013-2016 | | Spyder~2015-2016~H6 3.8~375; GTS~2014-2016~H6 3.4~330; S~2012-2016~H6 3.4~315
982/718=718 Boxster | 2017- | barra negra con "PORSCHE" entre calaveras | 718 Spyder RS/Spyder RS~2023-2025~H6 4.0~500; 718 Spyder/Spyder~2019-2025~H6 4.0~420; GTS 4.0~2020-2025~H6 4.0~400; GTS~2017-2019~H4 2.5 turbo~365; S~2016-2025~H4 2.5 turbo~350
= Cayman | cayman, 718 cayman | | F G V/F G
987.1 | 2006-2008 | | S~2006-2008~H6 3.4~295
987.2 | 2009-2012 | LED de día | R~2011-2012~H6 3.4~330; S~2009-2012~H6 3.4~320
981 | 2013-2016 | | GT4 Clubsport~2015-2016; GT4~2015-2016~H6 3.8~385; GTS~2014-2016~H6 3.4~340; S~2013-2016~H6 3.4~325
982/718=718 Cayman | 2017- | barra negra con "PORSCHE" entre calaveras | GT4 RS~2021-2025~H6 4.0~500; GT4 Clubsport~2019-2025; GT4~2019-2025~H6 4.0~420; GTS 4.0~2020-2025~H6 4.0~400; GTS~2017-2019~H4 2.5 turbo~365; S~2016-2025~H4 2.5 turbo~350
= Cayenne | cayenne | | F G V/F G
955 | 2003-2006 | | Turbo S~2006~V8 4.5 biturbo~521; Turbo~2003-2006~V8 4.5 biturbo~450; S~2003-2006~V8 4.5~340
957 | 2007-2010 | | Turbo S~2008-2010~V8 4.8 biturbo~550; Turbo~2007-2010~V8 4.8 biturbo~500; GTS~2008-2010~V8 4.8~405; S~2007-2010~V8 4.8~385
958.1 | 2011-2014 | | Turbo S~2013-2014~V8 4.8 biturbo~550; Turbo~2011-2014~V8 4.8 biturbo~500; GTS~2012-2014~V8 4.8~420; S~2011-2014
958.2 | 2015-2018 | | Turbo S~2015-2018~V8 4.8 biturbo~570; Turbo~2015-2018~V8 4.8 biturbo~520; GTS~2015-2018~V6 3.6 biturbo~440; S~2015-2018~V6 3.6 biturbo~420
9Y0 | 2019- | | Turbo GT~2022-~V8 4.0 biturbo; Turbo S E-Hybrid~2019-; Turbo~2019-~V8 4.0 biturbo; GTS~2020-; S~2019-
= Panamera | panamera | | F G V/F G
970.1 | 2010-2013 | | Turbo S~2011-2013~V8 4.8 biturbo~550; Turbo~2010-2013~V8 4.8 biturbo~500; GTS~2012-2013~V8 4.8~430
970.2 | 2014-2016 | | Turbo S~2014-2016~V8 4.8 biturbo~570; Turbo~2014-2016~V8 4.8 biturbo~520; GTS~2014-2016~V8 4.8~440
971 | 2017-2023 | | Turbo S~2021-2023~V8 4.0 biturbo~630; Turbo~2017-2020~V8 4.0 biturbo~550; GTS~2019-2023
972 | 2024- | |
= Macan | macan | | F G V/F G
95B | 2014-2024 | motor de gasolina |
J1 | 2025- | eléctrico |

# Ferrari
= 308 | 308 | | =
308 | 1975-1985 | | GTSi/GTS i~1980-1982; GTBi/GTB i~1980-1982; Quattrovalvole/QV~1982-1985~V8 2.9; GTB~1975-1980~V8 2.9; GTS~1977-1980~V8 2.9
= 328 | 328 | | =
328 | 1985-1989 | | GTB~1985-1989~V8 3.2~270; GTS~1985-1989~V8 3.2~270
= Testarossa | testarossa, 512 tr, 512tr, f512 m, f512m, 512 m | | =
Testarossa | 1984-1991 | |
512 TR | 1992-1994 | |
F512 M/512 M | 1995-1996 | faros fijos |
= F355 | f355, 355 | | V/F
F355 | 1994-1999 | | F355 Berlinetta/F355 GTB~1994-1999~V8 3.5~380; F355 GTS~1995-1999~V8 3.5~380; F355 Spider~1995-1999~V8 3.5~380; F355 Challenge~1995-1999
= 360 | 360 | | V/F
360 | 1999-2005 | | 360 Challenge Stradale~2003-2004~V8 3.6~425; 360 Challenge~2000-2004; 360 Modena~1999-2005~V8 3.6~400; 360 Spider~2000-2005~V8 3.6~400
= F430 | f430, 430, 16m, scuderia spider 16m | | V/F
F430 | 2004-2009 | | Scuderia Spider 16M/16M~2009~V8 4.3~510; 430 Scuderia~2007-2009~V8 4.3~510; F430 Challenge~2006-2009; F430 Spider~2005-2009~V8 4.3~490
= 458 | 458 | | V/F
458 | 2009-2015 | | 458 Speciale A/458 Speciale Aperta~2014-2015~V8 4.5~605; 458 Speciale~2013-2015~V8 4.5~605; 458 Challenge~2011-2015; 458 Italia~2009-2015~V8 4.5~570; 458 Spider~2011-2015~V8 4.5~570
= 488 | 488 | | V/F
488 | 2015-2020 | | 488 Pista Spider/488 Pista Aperta~2018-2020~V8 3.9 biturbo~720; 488 Pista Piloti/488 Pista Piloti Ferrari~2018-2020~V8 3.9 biturbo~720; 488 Pista~2018-2020~V8 3.9 biturbo~720; 488 Challenge~2017-2020; 488 GTB~2015-2019~V8 3.9 biturbo~670; 488 Spider~2015-2019~V8 3.9 biturbo~670
= F8 | f8, f8 tributo, f8 spider | | V/F
F8 | 2019-2023 | | F8 Tributo~2019-2023~V8 3.9 biturbo~720; F8 Spider~2020-2023~V8 3.9 biturbo~720
= 296 | 296 | | V/F
296 | 2022- | | 296 Speciale A/296 Speciale Aperta~2025-~V6 3.0 biturbo híbrido~880; 296 Speciale~2025-~V6 3.0 biturbo híbrido~880; 296 GTB~2022-~V6 3.0 biturbo híbrido~830; 296 GTS~2022-~V6 3.0 biturbo híbrido~830
= 550 | 550 | | V/F
550 | 1996-2001 | | 550 Barchetta~2000-2001~V12 5.5~485; 550 Maranello~1996-2001~V12 5.5~485
= 575M | 575m, 575 | | V/F
575M | 2002-2006 | | 575 Superamerica~2005-2006~V12 5.7~540; 575M Maranello~2002-2006~V12 5.7~515
= 599 | 599, 599xx | | V/F
599 | 2006-2012 | | 599 SA Aperta/599 Aperta~2010-2012~V12 6.0~670; 599 GTO~2010-2012~V12 6.0~670; 599 GTB Fiorano/599 GTB~2006-2012~V12 6.0~620; 599XX~2009-2012
= F12 | f12, f12berlinetta, f12 berlinetta, f12tdf, f12 tdf | | V/F
F12 | 2012-2017 | | F12tdf/F12 TDF~2015-2017~V12 6.3~780; F12berlinetta/F12 Berlinetta~2012-2017~V12 6.3~740
= 812 | 812 | | V/F
812 | 2017-2024 | | 812 Competizione A/812 Competizione Aperta~2021-2023~V12 6.5~830; 812 Competizione~2021-2022~V12 6.5~830; 812 Superfast~2017-2023~V12 6.5~800; 812 GTS~2019-2024~V12 6.5~800
= SF90 | sf90 | | V/F
SF90 | 2019- | | SF90 XX Stradale~2023-~V8 4.0 biturbo híbrido~1030; SF90 XX Spider~2023-~V8 4.0 biturbo híbrido~1030; SF90 Stradale~2019-~V8 4.0 biturbo híbrido~1000; SF90 Spider~2020-~V8 4.0 biturbo híbrido~1000
= California | california, california t | !250, !365 | =
California | 2009-2014 | V8 atmosférico |
California T | 2014-2017 | V8 turbo |

# Lamborghini
= Countach | countach | | F V/F
Countach | 1974-1990 | | LP400 S/LP 400 S~1978-1982~V12 4.0; LP400/LP 400~1974-1978~V12 4.0~375; LP500 S/LP5000 S/LP 500 S~1982-1985~V12 4.8~375; 5000 QV/5000 Quattrovalvole/QV/LP5000 QV~1985-1988~V12 5.2~455; 25th Anniversary/25 Aniversario/Anniversary~1988-1990~V12 5.2~455
LPI 800-4 | 2022 | | LPI 800-4~2022~V12 6.5 híbrido~814
= Diablo | diablo | | F V/F
Faros escamoteables | 1990-1998 | faros que se levantan | SE30 Jota~1995; SE30~1993-1995~V12 5.7~525; VT Roadster~1995-1998; SV-R~1996; SV~1995-1998; VT~1993-1998
Faros fijos | 1999-2001 | faros fijos bajo cristal | VT 6.0 SE/6.0 SE~2001~V12 6.0~550; VT 6.0/6.0~2000-2001~V12 6.0~550; GTR~1999-2000; GT~1999-2000~V12 6.0~575; SV~1999; VT~1999
= Murciélago | murcielago | | F V/F
LP580 | 2001-2006 | | Roadster~2004-2006~V12 6.2~580
LP640 | 2006-2010 | defensas y calaveras rediseñadas | LP670-4 SV/LP670-4 SuperVeloce/LP670-4/SuperVeloce/Super Veloce/SV~2009-2010~V12 6.5~670; LP650-4 Roadster/LP650-4~2009-2010~V12 6.5~650; LP640 Roadster~2006-2010~V12 6.5~640; LP640/LP640-4~2006-2010~V12 6.5~640
= Gallardo | gallardo | | F V/F
1.ª fase | 2003-2008 | V10 5.0 | Superleggera~2007-2008~V10 5.0~530; Spyder~2006-2008; SE~2005-2006
2.ª fase | 2009-2014 | V10 5.2, faros con LED en Y | LP570-4 Spyder Performante~2011-2013~V10 5.2~570; LP570-4 Superleggera~2010-2013~V10 5.2~570; LP570-4 Squadra Corse~2013-2014~V10 5.2~570; LP560-4 Spyder~2009-2013~V10 5.2~560; LP560-4/LP560~2008-2013~V10 5.2~560; LP550-2~2009-2013~V10 5.2~550
= Huracán | huracan | | F V/F
Huracán | 2014-2019 | | Performante Spyder~2018-2019~V10 5.2~640; Performante~2017-2019~V10 5.2~640; LP610-4 Spyder~2015-2019~V10 5.2~610; LP610-4/LP610~2014-2019~V10 5.2~610; LP580-2/LP580~2016-2019~V10 5.2~580
Huracán EVO | 2019-2024 | frente con alerón integrado | EVO RWD~2020-2024~V10 5.2~610; EVO Spyder~2019-2024~V10 5.2~640; EVO~2019-2024~V10 5.2~640; STO~2021-2023~V10 5.2~640; Tecnica~2022-2024~V10 5.2~640; Sterrato~2023-2024~V10 5.2~610
= Aventador | aventador | | F V/F
Aventador | 2011-2022 | | LP700-4 Roadster~2012-2016~V12 6.5~700; LP700-4/LP700~2011-2016~V12 6.5~700; LP750-4 SV Roadster/SV Roadster~2016-2017~V12 6.5~750; LP750-4 SV/SV/LP750-4/SuperVeloce~2015-2017~V12 6.5~750; SVJ Roadster~2019-2021~V12 6.5~770; SVJ~2018-2021~V12 6.5~770; S Roadster~2017-2021~V12 6.5~740; S~2016-2021~V12 6.5~740; LP780-4 Ultimae/Ultimae~2021-2022~V12 6.5~780
= Urus | urus | | F V/F
Urus | 2018-2024 | | Performante~2022-2024~V8 4.0 biturbo~666; S~2022-2024~V8 4.0 biturbo~666
Urus SE | 2025- | híbrido enchufable | SE~2024-~V8 4.0 biturbo híbrido~800

# McLaren
= 12C | mp4 12c, 12c | | =
12C | 2011-2014 | | 
= 650S | 650s | | =
650S | 2014-2017 | |
= 675LT | 675lt | | =
675LT | 2015-2017 | |
= 720S | 720s | | =
720S | 2017-2023 | |
= 765LT | 765lt | | =
765LT | 2020-2022 | |

# BMW
= M3 | m3 | | F G V/F G
E30 | 1986-1991 | salpicaderas ensanchadas, 4 cilindros | Sport Evolution/Evo III~1990~L4 2.5~238; Evolution II/Evo II~1988~L4 2.3~220
E36 | 1992-1999 | | GT~1995~L6 3.0~295; Lightweight~1995
E46 | 2000-2006 | cofre con bulto y branquias laterales | CSL~2003-2004~L6 3.2~360; GTR~2001; CS/Competition Package~2005-2006
E92 | 2007-2013 | V8; coupé de 2 puertas | GTS~2010-2011~V8 4.4~450; Competition Package~2010-2013
E90 | 2008-2011 | V8; sedán de 4 puertas | CRT~2011~V8 4.4~450
E93 | 2008-2013 | V8; convertible |
F80 | 2014-2018 | sedán, 6 cilindros biturbo | CS~2018~L6 3.0 biturbo~460; Competition~2016-2018~L6 3.0 biturbo~450
G80 | 2021- | riñones verticales grandes | CS~2023-2024~L6 3.0 biturbo~550; Competition~2021-~L6 3.0 biturbo
= M4 | m4 | | F G V/F G
F82 | 2014-2020 | | GTS~2016~L6 3.0 biturbo~500; CS~2017-2020~L6 3.0 biturbo~460; Competition~2016-2020~L6 3.0 biturbo~450
G82 | 2021- | riñones verticales grandes | CSL~2022-2023~L6 3.0 biturbo~550; CS~2024-2025~L6 3.0 biturbo~550; Competition~2021-~L6 3.0 biturbo
= M5 | m5 | | F G V/F G
E28 | 1985-1988 | |
E34 | 1989-1995 | |
E39 | 1998-2003 | V8 4.9 atmosférico |
E60 | 2005-2010 | V10 5.0 |
F10 | 2011-2016 | V8 biturbo |
F90 | 2018-2023 | V8 biturbo, tracción total | CS~2021-2022~V8 4.4 biturbo~635; Competition~2019-2023~V8 4.4 biturbo~625
G90 | 2024- | híbrido |
= M6 | m6, m635csi | | F G V/F G
E24 | 1984-1989 | |
E63 | 2005-2010 | V10 5.0 |
F13 | 2012-2018 | V8 biturbo |
= M2 | m2 | | F G V/F G
F87 | 2016-2021 | | CS~2020-2021~L6 3.0 biturbo~450; Competition~2018-2021~L6 3.0 biturbo~410
G87 | 2023- | |
= X5 | x5, x5 m, x5m | | F G V/F G
E53 | 2000-2006 | |
E70 | 2007-2013 | |
F15 | 2014-2018 | |
G05 | 2019- | |
= Z4 | z4, z4 m, z4m | | F G V/F G
E85 | 2003-2008 | |
E89 | 2009-2016 | techo rígido plegable |
G29 | 2019- | |
= Serie 8 | serie 8, 8 series, 850csi, 850i, 850ci, 840ci, 840i, m850i | | =
E31 | 1990-1999 | faros escamoteables |
G15 | 2018- | |

= Serie 3 | 318i, 318is, 320i, 323i, 325i, 325is, 328i, 330i, 330ci, 335i, 340i, m340i, serie 3, 3 series | | =
E21 | 1976-1982 | |
E30 | 1983-1991 | |
E36 | 1992-1998 | |
E46 | 1999-2005 | |
E90 | 2006-2011 | |
F30 | 2012-2018 | |
G20 | 2019- | |
= Serie 1 M | 1 series m, serie 1 m, 1m, 1m coupe | | =
E82 | 2011-2012 | | 1M~2011-2012~L6 3.0 biturbo~340

# Audi
= RS4 | rs4, rs 4 | | F V G/F G
B5 | 1999-2001 | V6 biturbo, solo Avant | Avant~1999-2001~V6 2.7 biturbo~380
B7 | 2006-2008 | V8 atmosférico | Avant~2006-2008~V8 4.2~420; Cabriolet~2006-2008~V8 4.2~420
B8 | 2012-2015 | | Avant~2012-2015~V8 4.2~450
B9 | 2018-2024 | | Avant~2018-2024~V6 2.9 biturbo
= RS6 | rs6, rs 6 | | F V G/F G
C5 | 2002-2004 | | Plus~2004~V8 4.2 biturbo~480; Avant~2002-2004~V8 4.2 biturbo~450
C6 | 2008-2010 | V10 biturbo | Avant~2008-2010~V10 5.0 biturbo~580
C7 | 2013-2018 | | Avant Performance~2015-2018~V8 4.0 biturbo~605; Avant~2013-2018~V8 4.0 biturbo~560
C8 | 2020- | | Avant GT~2024-2025~V8 4.0 biturbo~630; Avant Performance~2023-2025~V8 4.0 biturbo~630; Avant~2020-2025~V8 4.0 biturbo~600
= RS3 | rs3, rs 3 | | F V G/F G
8P | 2011-2012 | |
8V | 2015-2020 | |
8Y | 2021- | |
= TT | tt, tt rs, tts | | F V G/F G
8N | 1998-2006 | |
8J | 2007-2014 | | RS~2009-2014~L5 2.5 turbo
8S | 2015-2023 | | RS~2016-2023~L5 2.5 turbo~400
= R8 | r8 | !le mans, !lmp | =
Tipo 42 | 2007-2015 | hoja lateral de una pieza |
Tipo 4S | 2016-2024 | hoja lateral partida en dos |

# Mercedes-Benz
= SL | sl, 190sl, 190 sl, 300sl, 300 sl, 230sl, 230 sl, 250sl, 250 sl, 280sl, 280 sl, 350sl, 350 sl, 380sl, 380 sl, 420sl, 420 sl, 450sl, 450 sl, 500sl, 500 sl, 560sl, 560 sl, 600sl, 600 sl, sl500, sl 500, sl600, sl 600, sl55, sl 55, sl63, sl 63, sl65, sl 65, sl73, sl 73 | !slr, !sls | =
W198 | 1954-1963 | | Gullwing/Alas de Gaviota~1954-1957~L6 3.0~215; Roadster~1957-1963~L6 3.0~215
^W121 | 1955-1963 | | 190 SL/190SL~1955-1963~L4 1.9~105
W113 | 1964-1971 | techo "Pagoda" | Pagoda~1963-1971
R107 | 1972-1989 | |
R129 | 1990-2001 | |
R230 | 2002-2011 | techo rígido plegable | SL65 AMG Black Series/SL 65 AMG Black Series/Black Series~2008-2009~V12 6.0 biturbo~670
R231 | 2012-2020 | |
R232 | 2022- | |
= C63 AMG | c63, c 63, c63 amg, c 63 amg, c63s | | F G V/F G
W204 | 2008-2015 | V8 6.2 atmosférico | Black Series~2011-2014~V8 6.2~517; 507/Edition 507~2013-2015~V8 6.2~507
W205 | 2015-2021 | V8 4.0 biturbo | S~2015-2021~V8 4.0 biturbo~510
W206 | 2023- | 4 cilindros híbrido |
= E63 AMG | e63, e 63, e63 amg, e 63 amg, e63s | | F G V/F G
W211 | 2006-2009 | V8 6.2 |
W212 | 2010-2016 | | S~2013-2016~V8 5.5 biturbo~585
W213 | 2017-2023 | V8 4.0 biturbo | S~2017-2023~V8 4.0 biturbo~612
= Clase G | clase g, g class, g wagon, g63, g 63, g55, g 55, g500, g 500, g550, g 550, g65, g 65, g63 amg | | =
W460 | 1979-1991 | |
W463 | 1990-2018 | |
W463A | 2019- | más ancho, manijas y bisagras clásicas, tablero digital |
= AMG GT | amg gt, gt s, gt r, gt c, gt black series | !sls, !clk | =
C190 | 2015-2021 | | GT Black Series/Black Series~2020-2022~V8 4.0 biturbo~730; GT R Pro~2019-2021~V8 4.0 biturbo~585; GT R~2017-2021~V8 4.0 biturbo~585; GT C~2017-2021~V8 4.0 biturbo~557; GT S~2015-2021
C192 | 2024- | |
= SLS AMG | sls, sls amg | | F V/F
C197 | 2010-2015 | | Black Series~2013-2015~V8 6.2~631; GT~2012-2015~V8 6.2~591; Roadster~2011-2015; Electric Drive~2013-2014

# Chevrolet
= Corvette | corvette | *, zr1, zr 1, z06 | G V/F G
C1 | 1953-1962 | |
C2 | 1963-1967 | | Sting Ray Z06~1963; Sting Ray~1963-1967
C3 | 1968-1982 | | Stingray~1969-1976; ZR1~1970-1972
C4 | 1984-1996 | | ZR-1~1990-1995~V8 5.7; Grand Sport~1996~V8 5.7~330
C5 | 1997-2004 | | Z06~2001-2004~V8 5.7
C6 | 2005-2013 | faros fijos | ZR1~2009-2013~V8 6.2 supercargado~638; Z06~2006-2013~V8 7.0~505; Grand Sport~2010-2013~V8 6.2
C7 | 2014-2019 | calaveras cuadradas | ZR1~2019~V8 6.2 supercargado~755; Z06~2015-2019~V8 6.2 supercargado~650; Grand Sport~2017-2019~V8 6.2~460; Stingray~2014-2019~V8 6.2
C8 | 2020- | motor central | ZR1X~2026-; ZR1~2025-~V8 5.5 biturbo~1064; Z06~2023-~V8 5.5~670; E-Ray~2024-~V8 6.2 híbrido~655; Stingray~2020-~V8 6.2
= Camaro | camaro | | =
1.ª generación | 1967-1969 | |
2.ª generación | 1970-1981 | |
3.ª generación | 1982-1992 | |
4.ª generación | 1993-2002 | |
5.ª generación | 2010-2015 | | ZL1~2012-2015~V8 6.2 supercargado~580; Z/28~2014-2015~V8 7.0~505
6.ª generación | 2016-2024 | | ZL1 1LE~2018-2024~V8 6.2 supercargado~650; ZL1~2017-2024~V8 6.2 supercargado~650

# Ford
= Mustang | mustang, shelby gt350, shelby gt500, mach 1, boss 302, boss 429 | | =
1.ª generación | 1964-1973 | |
Mustang II | 1974-1978 | |
Fox Body | 1979-1993 | |
SN95 | 1994-2004 | |
S197 | 2005-2014 | | Shelby GT500~2007-2014; Boss 302~2012-2013~V8 5.0~444
S550 | 2015-2023 | suspensión trasera independiente | Shelby GT350R~2015-2020~V8 5.2~526; Shelby GT350~2015-2020~V8 5.2~526; Shelby GT500~2020-2022~V8 5.2 supercargado~760; Mach 1~2021-2023
S650 | 2024- | |
= GT | ford gt | gt, !mustang, !gt40, !focus, !escort, !fiesta, !cortina, !falcon, !torino, !fairlane, ~gt | G V/G
GT (2005) | 2004-2006 | V8 supercargado, silueta de GT40 |
GT (2017) | 2016-2022 | V6 biturbo, contrafuertes volados |
= Focus RS | focus rs | | F G V/F G
Mk1 | 2002-2003 | |
Mk2 | 2009-2011 | 5 cilindros turbo | RS500~2010
Mk3 | 2016-2018 | tracción total |

# Dodge
= Viper | viper | | =
SR I | 1992-1995 | |
SR II | 1996-2002 | | ACR~1999-2002; GTS~1996-2002~V10 8.0~450
ZB I | 2003-2006 | |
ZB II | 2008-2010 | | ACR~2008-2010~V10 8.4~600
VX I | 2013-2017 | | ACR~2016-2017~V10 8.4~645

# Nissan
= GT-R | gt r, gtr, skyline gt r, skyline gtr | *, !gtt, !gts, !gt t, !gt s, ~skyline | G V/G
KPGC10/Hakosuka=Skyline GT-R Hakosuka | 1969-1972 | calaveras cuadradas |
KPGC110/Kenmeri=Skyline GT-R Kenmeri | 1973 | |
R32=Skyline GT-R R32 | 1989-1994 | | V-Spec II~1994; V-Spec~1993; N1~1991-1994; Nismo~1990
R33=Skyline GT-R R33 | 1995-1998 | | V-Spec~1995-1998; Nismo 400R~1996-1998~L6 2.8 biturbo~400
R34=Skyline GT-R R34 | 1999-2002 | pantalla central, difusor | V-Spec II Nür~2002; V-Spec II~2000-2002; V-Spec~1999-2000; M-Spec Nür~2002; M-Spec~2001-2002; Z-Tune~2003-2005~L6 2.8 biturbo~500
R35=GT-R R35 | 2007-2025 | | Nismo~2014-2025~V6 3.8 biturbo~600; Track Edition~2013-2025; T-Spec~2021-2025
= Z | z, 240z, 260z, 280z, 280zx, 300zx, 350z, 370z, fairlady, fairlady z | | =
S30 | 1969-1978 | |
S130 | 1979-1983 | |
Z31 | 1984-1989 | |
Z32 | 1990-2000 | |
Z33 | 2003-2008 | |
Z34 | 2009-2020 | |
RZ34 | 2022- | |
= Silvia | silvia, 180sx, 240sx | | =
S13 | 1989-1994 | |
S14 | 1995-1998 | |
S15 | 1999-2002 | |

# Toyota
= Supra | supra, gr supra | | F G V/F G
A40 | 1979-1981 | |
A60 | 1982-1986 | |
A70 | 1987-1992 | |
A80 | 1993-2002 | alerón alto, tablero envolvente | RZ~1993-2002~L6 3.0 biturbo
A90=GR Supra A90 | 2019- | |
= MR2 | mr2 | | F G V/F G
AW11 | 1984-1989 | |
SW20 | 1990-1999 | |
ZZW30 | 2000-2007 | |
= Land Cruiser | land cruiser, landcruiser, fj40 | | F G V/F G
Serie 40/FJ40/BJ40 | 1960-1984 | |
Serie 60/FJ60/FJ62 | 1980-1989 | camioneta familiar de 4 puertas |
Serie 70/FJ70/BJ70 | 1984- | cuadrada de trabajo, faros redondos |
Serie 80/FJ80/FZJ80 | 1990-1997 | |
Serie 100 | 1998-2007 | |
Serie 200 | 2008-2021 | |
Serie 300 | 2022- | |
= GT86 | gt86, gt 86, gr86, gr 86, ft86 | | =
ZN6 | 2012-2021 | |
ZN8 | 2022- | |

# Honda
= NSX | nsx | | F G V/F G
NA1 | 1990-1996 | V6 3.0 | Type R/R~1992-1995~V6 3.0~280
NA2 | 1997-2005 | V6 3.2; faros fijos desde 2002 | Type R/R~2002-2005~V6 3.2; Type S~1997-2005; Zanardi Edition~1999
NC1 | 2016-2022 | híbrido con tracción total | Type S~2022~V6 3.5 biturbo híbrido~600
= Civic Type R | civic type r | | F G V/F G
EK9 | 1997-2000 | |
EP3 | 2001-2005 | |
FD2 | 2007-2010 | sedán, solo Japón |
FN2 | 2007-2011 | hatchback, Europa |
FK2 | 2015-2016 | |
FK8 | 2017-2021 | triple escape, alerón grande |
FL5 | 2022- | |
= Integra Type R | integra type r | | F G V/F G
DC2 | 1995-2001 | 4 faros redondos |
DC5 | 2002-2006 | |
= S2000 | s2000 | | F G V/F G
AP1 | 1999-2003 | 2.0 L, corta a 9,000 rpm |
AP2 | 2004-2009 | 2.2 L en América | CR/Club Racer~2008-2009

# Acura
= NSX | nsx | | F G V/F G
NA1 | 1990-1996 | V6 3.0 |
NA2 | 1997-2005 | V6 3.2; faros fijos desde 2002 | Zanardi Edition~1999
NC1 | 2016-2022 | híbrido con tracción total | Type S~2022~V6 3.5 biturbo híbrido~600

# Mazda
= RX-7 | rx 7 | | F G V/F G
FB/SA22C | 1978-1985 | faros escamoteables, carrocería angosta |
FC | 1986-1991 | | Turbo II~1987-1991
FD | 1992-2002 | | Spirit R~2002~Rotativo 1.3 biturbo~280
= MX-5 | mx 5, miata, mx 5 miata | | F G V/F G
NA | 1989-1997 | faros escamoteables |
NB | 1998-2005 | faros fijos |
NC | 2006-2015 | |
ND | 2016- | |

# Subaru
= Impreza WRX STI | wrx sti, impreza sti, impreza wrx sti, impreza wrx, wrx, sti | !22b | F G V/F G
GC8 | 1993-2000 | |
GD | 2001-2007 | |
GR | 2008-2014 | |
VA | 2015-2021 | |

# Mitsubishi
= Lancer Evolution | lancer evolution, lancer evo, evolution, evo | | F G V/F G
I | 1992-1993 | |
II/Evo 2/Evolution 2/Evo II/Evolution II | 1994 | |
III/Evo 3/Evolution 3/Evo III/Evolution III | 1995 | |
IV/Evo 4/Evolution 4/Evo IV/Evolution IV | 1996-1997 | |
V/Evo 5/Evolution 5/Evo V/Evolution V | 1998 | |
VI/Evo 6/Evolution 6/Evo VI/Evolution VI | 1999-2000 | | Tommi Mäkinen/Tommi Mäkinen Edition/TME~2000~L4 2.0 turbo~280
VII/Evo 7/Evolution 7/Evo VII/Evolution VII | 2001-2002 | |
VIII/Evo 8/Evolution 8/Evo VIII/Evolution VIII | 2003-2004 | | MR~2004
IX/Evo 9/Evolution 9/Evo IX/Evolution IX | 2005-2007 | | MR~2005-2007
X/Evo 10/Evolution 10/Evo X/Evolution X | 2008-2016 | | Final Edition~2015-2016; MR~2008-2015

# Volkswagen
= Golf GTI | golf gti, gti | | F G V/F G
Mk1 | 1976-1983 | |
Mk2 | 1984-1991 | |
Mk3 | 1992-1998 | |
Mk4 | 1999-2004 | |
Mk5 | 2005-2009 | |
Mk6 | 2010-2013 | |
Mk7 | 2014-2020 | |
Mk8 | 2021- | |
= Golf R | golf r | | F G V/F G
Mk6 | 2010-2013 | |
Mk7 | 2014-2020 | |
Mk8 | 2021- | |

# Lotus
= Elise | elise | | F G V/F G
S1 | 1996-2000 | |
S2 | 2001-2010 | |
S3 | 2011-2021 | |
= Exige | exige | | F G V/F G
S1 | 2000-2002 | |
S2 | 2004-2011 | |
S3 | 2012-2021 | V6 supercargado |

# Jaguar
= E-Type | e type, etype, xke, xk e | | F G V/F G
Serie 1 | 1961-1968 | faros con cubierta de cristal, boca chica |
Serie 2 | 1969-1970 | faros descubiertos, boca más grande |
Serie 3 | 1971-1975 | V12, parrilla con rejilla |

# Aston Martin
= Vantage | vantage, v8 vantage, v12 vantage | !db2, !db5, !db6, !db7, !dbs | =
VH | 2005-2018 | | V12 Vantage S~2013-2018~V12 6.0~565; V12 Vantage~2009-2018~V12 6.0~510; V8 Vantage S~2011-2017~V8 4.7~430; V8 Vantage~2005-2017
AM6 | 2019- | parrilla ancha | V12 Vantage~2022-2023~V12 5.2 biturbo~690
= Vanquish | vanquish | | =
1.ª generación | 2001-2007 | | S~2004-2007~V12 5.9~520
2.ª generación | 2012-2018 | | S~2017-2018~V12 6.0~580
3.ª generación | 2025- | |

# Bentley
= Continental GT | continental gt, continental gtc | | =
1.ª generación | 2003-2011 | |
2.ª generación | 2012-2018 | |
3.ª generación | 2019-2024 | |
4.ª generación | 2025- | |

# Rolls-Royce
= Phantom | phantom | | =
Phantom VII | 2003-2017 | |
Phantom VIII | 2018- | |
= Ghost | ghost | | =
Ghost I | 2010-2020 | |
Ghost II | 2021- | |

# Land Rover
= Defender | defender, defender 90, defender 110, defender 130 | | =
Clásico | 1983-2016 | |
L663 | 2020- | |

# Renault
= Clio V6 | clio v6, clio sport v6, clio renault sport v6 | ~sport, ~renault | F G V/F G
Phase 1/Fase 1 | 2001-2002 | V6 de 230 hp, faros redondeados |
Phase 2/Fase 2 | 2003-2005 | V6 de 255 hp, faros triangulares |

# Alfa Romeo
= Spider | spider, duetto, spider veloce | !4c, !8c, !gtv, !giulietta, !giulia, !brera, !2900, !2900b, !2300 | =
Serie 1 (Duetto) | 1966-1969 | cola redonda |
Serie 2 (Coda Tronca) | 1970-1982 | cola recortada |
Serie 3 | 1983-1989 | alerón de hule |
Serie 4 | 1990-1993 | defensas del color del auto |
916 | 1995-2004 | |
939 | 2006-2010 | |

# Volvo
= P1800 | p1800, 1800s, 1800e, 1800es, p1800s, p1800e | | =
P1800 | 1961-1973 | |

# Peugeot
= 205 GTI | 205 gti | | =
205 GTI | 1984-1994 | |

# MINI
= Cooper | cooper, cooper s, john cooper works, jcw | !countryman, !clubman | =
Clásico | 1961-2000 | |
R50/R53 | 2002-2006 | |
R56 | 2007-2013 | |
F56 | 2014-2024 | |

# Lancia
= Delta Integrale | delta integrale, delta hf integrale | | F G V/F G
8V | 1988 | |
16V | 1989-1991 | bulto en el cofre |
Evo I/Evo 1/Evoluzione I/Evoluzione 1 | 1992 | salpicaderas ensanchadas de una pieza |
Evo II/Evo 2/Evoluzione II/Evoluzione 2 | 1993-1994 | rines de 16 pulgadas |

# Jeep
= Wrangler | wrangler | | F G V/F G
YJ | 1987-1995 | faros cuadrados |
TJ | 1997-2006 | faros redondos |
JK | 2007-2017 | |
JL | 2018- | |
`;
/* Colores que casi solo se vieron en una generación: desempatan cuando falta el año (es una pista, no una prueba). */
const COLOR_GENERACION={
"Porsche|911":{"Rubystone Red":"964","Riviera Blue":"993","Shark Blue":"992","Python Green":"992","Miami Blue":"991","Lava Orange":"991"},
"BMW|M3":{"Dakar Yellow":"E36","Estoril Blue":"E36","Phoenix Yellow":"E46","Laguna Seca Blue":"E46","Yas Marina Blue":"F80","Sakhir Orange":"F80","Austin Yellow":"F80","Isle of Man Green":"G80"},
"Nissan|GT-R":{"Midnight Purple":"R33","Midnight Purple II":"R34","Midnight Purple III":"R34","Millennium Jade":"R34","Bayside Blue":"R34"},
"Audi|RS4":{"Imola Yellow":"B5","Nogaro Blue":"B5"},
"Chevrolet|Corvette":{"Jetstream Blue":"C6","Velocity Yellow":"C6","Rapid Blue":"C8","Sebring Orange":"C7"}
};
