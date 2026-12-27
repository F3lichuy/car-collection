/* ======================================================================
   AUTOS — base de datos local: specs, colores de fábrica y lectura de texto.
     buscarFicha(marca,modelo,año)   motor, potencia, caja, 0-100 y producción de los modelos más buscados
     coloresDe(marca)                colores de fábrica (para sugerir al escribir)
     leerTexto(texto)                saca marca, modelo, año, color, precio y km de un título, liga o anuncio pegado
   Son cifras de fábrica aproximadas: sirven para llenar rápido, y todo se puede corregir antes de guardar.
   Para agregar un coche: un renglón  Marca|Modelo|desde-hasta|motor|hp|caja|0-100 (s)|producción (vacío si no se sabe)
   ====================================================================== */
const FICHAS_TXT=`Ferrari|250 GTO|1962-1964|V12 3.0 L|300|Manual 5|6.1|36
Ferrari|275 GTB|1964-1968|V12 3.3 L|280|Manual 5||
Ferrari|365 GTB/4 Daytona|1968-1973|V12 4.4 L|352|Manual 5|5.4|
Ferrari|Dino 246|1969-1974|V6 2.4 L|195|Manual 5|7.1|
Ferrari|308|1975-1985|V8 2.9 L|255|Manual 5|6.5|
Ferrari|328|1985-1989|V8 3.2 L|270|Manual 5|6.4|
Ferrari|288 GTO|1984-1987|V8 2.9 L biturbo|400|Manual 5|4.9|272
Ferrari|Testarossa|1984-1991|Flat-12 4.9 L|390|Manual 5|5.8|
Ferrari|512 TR|1991-1994|Flat-12 4.9 L|428|Manual 5|4.8|
Ferrari|F40|1987-1992|V8 2.9 L biturbo|478|Manual 5|4.1|1311
Ferrari|348|1989-1995|V8 3.4 L|300|Manual 5|5.6|
Ferrari|F355|1994-1999|V8 3.5 L|375|Manual 6 / F1|4.7|
Ferrari|F50|1995-1997|V12 4.7 L|520|Manual 6|3.9|349
Ferrari|456|1992-2003|V12 5.5 L|442|Manual 6 / Automática 4|5.2|
Ferrari|550 Maranello|1996-2001|V12 5.5 L|485|Manual 6|4.4|
Ferrari|575M Maranello|2002-2006|V12 5.7 L|515|Manual 6 / F1|4.2|
Ferrari|360 Modena|1999-2005|V8 3.6 L|400|Manual 6 / F1|4.5|
Ferrari|360 Challenge Stradale|2003-2004|V8 3.6 L|425|F1 6|4.1|
Ferrari|Enzo|2002-2004|V12 6.0 L|660|F1 6|3.6|400
Ferrari|F430|2004-2009|V8 4.3 L|490|Manual 6 / F1|4.0|
Ferrari|430 Scuderia|2007-2009|V8 4.3 L|510|F1 6|3.6|
Ferrari|612 Scaglietti|2004-2011|V12 5.7 L|540|Manual 6 / F1|4.2|
Ferrari|599 GTB|2006-2012|V12 6.0 L|620|Manual 6 / F1|3.7|
Ferrari|599 GTO|2010-2012|V12 6.0 L|670|F1 6|3.35|599
Ferrari|California|2008-2014|V8 4.3 L|460|Doble embrague 7|4.0|
Ferrari|California T|2014-2017|V8 3.9 L biturbo|560|Doble embrague 7|3.6|
Ferrari|458 Italia|2009-2015|V8 4.5 L|570|Doble embrague 7|3.4|
Ferrari|458 Spider|2011-2015|V8 4.5 L|570|Doble embrague 7|3.4|
Ferrari|458 Speciale|2013-2015|V8 4.5 L|605|Doble embrague 7|3.0|
Ferrari|458 Speciale A|2014-2015|V8 4.5 L|605|Doble embrague 7|3.0|499
Ferrari|FF|2011-2016|V12 6.3 L|660|Doble embrague 7|3.7|
Ferrari|F12berlinetta|2012-2017|V12 6.3 L|740|Doble embrague 7|3.1|
Ferrari|F12tdf|2015-2017|V12 6.3 L|780|Doble embrague 7|2.9|799
Ferrari|LaFerrari|2013-2016|V12 6.3 L híbrido|963|Doble embrague 7|2.9|499
Ferrari|488 GTB|2015-2019|V8 3.9 L biturbo|670|Doble embrague 7|3.0|
Ferrari|488 Spider|2015-2019|V8 3.9 L biturbo|670|Doble embrague 7|3.0|
Ferrari|488 Pista|2018-2020|V8 3.9 L biturbo|720|Doble embrague 7|2.85|
Ferrari|GTC4Lusso|2016-2020|V12 6.3 L|690|Doble embrague 7|3.4|
Ferrari|812 Superfast|2017-2022|V12 6.5 L|800|Doble embrague 7|2.9|
Ferrari|812 Competizione|2021-2022|V12 6.5 L|830|Doble embrague 7|2.85|999
Ferrari|Portofino|2017-2021|V8 3.9 L biturbo|600|Doble embrague 7|3.5|
Ferrari|Roma|2020-2024|V8 3.9 L biturbo|620|Doble embrague 8|3.4|
Ferrari|F8 Tributo|2019-2022|V8 3.9 L biturbo|720|Doble embrague 7|2.9|
Ferrari|SF90 Stradale|2019-2024|V8 4.0 L biturbo híbrido|1000|Doble embrague 8|2.5|
Ferrari|296 GTB|2021-|V6 3.0 L biturbo híbrido|830|Doble embrague 8|2.9|
Ferrari|Purosangue|2022-|V12 6.5 L|725|Doble embrague 8|3.3|
Ferrari|Daytona SP3|2021-2025|V12 6.5 L|840|Doble embrague 7|2.85|599
Lamborghini|Miura|1966-1973|V12 3.9 L|350|Manual 5||
Lamborghini|Countach|1974-1990|V12 3.9–5.2 L|375|Manual 5||
Lamborghini|Diablo|1990-2001|V12 5.7 L|492|Manual 5|4.5|
Lamborghini|Murciélago|2001-2006|V12 6.2 L|580|Manual 6 / e-gear|3.8|
Lamborghini|Murciélago LP640|2006-2010|V12 6.5 L|640|Manual 6 / e-gear|3.4|
Lamborghini|Gallardo|2003-2008|V10 5.0 L|500|Manual 6 / e-gear|4.2|
Lamborghini|Gallardo LP560-4|2008-2013|V10 5.2 L|560|Manual 6 / e-gear|3.7|
Lamborghini|Gallardo Superleggera|2007-2008|V10 5.0 L|530|Manual 6 / e-gear|3.8|
Lamborghini|Aventador|2011-2016|V12 6.5 L|700|ISR 7|2.9|
Lamborghini|Aventador S|2016-2021|V12 6.5 L|740|ISR 7|2.9|
Lamborghini|Aventador SV|2015-2017|V12 6.5 L|750|ISR 7|2.8|
Lamborghini|Aventador SVJ|2018-2021|V12 6.5 L|770|ISR 7|2.8|
Lamborghini|Huracán|2014-2019|V10 5.2 L|610|Doble embrague 7|3.2|
Lamborghini|Huracán EVO|2019-2022|V10 5.2 L|640|Doble embrague 7|2.9|
Lamborghini|Huracán Performante|2017-2019|V10 5.2 L|640|Doble embrague 7|2.9|
Lamborghini|Huracán STO|2021-2023|V10 5.2 L|640|Doble embrague 7|3.0|
Lamborghini|Huracán Tecnica|2022-2024|V10 5.2 L|640|Doble embrague 7|3.2|
Lamborghini|Huracán Sterrato|2023-2024|V10 5.2 L|610|Doble embrague 7|3.4|1499
Lamborghini|Urus|2018-2022|V8 4.0 L biturbo|650|Automática 8|3.6|
Lamborghini|Urus Performante|2022-2024|V8 4.0 L biturbo|666|Automática 8|3.3|
Lamborghini|Revuelto|2023-|V12 6.5 L híbrido|1015|Doble embrague 8|2.5|
Porsche|356|1948-1965|Flat-4 1.1–2.0 L||Manual 4||
Porsche|911 Carrera RS 2.7|1972-1973|Flat-6 2.7 L|210|Manual 5|5.8|
Porsche|930 Turbo|1975-1989|Flat-6 3.0–3.3 L turbo|300|Manual 4 / 5|5.4|
Porsche|964|1989-1994|Flat-6 3.6 L|250|Manual 5 / Tiptronic|5.7|
Porsche|993|1994-1998|Flat-6 3.6 L|272|Manual 6 / Tiptronic|5.6|
Porsche|993 Turbo|1995-1998|Flat-6 3.6 L biturbo|408|Manual 6|4.5|
Porsche|996|1998-2004|Flat-6 3.4–3.6 L|300|Manual 6 / Tiptronic|5.2|
Porsche|996 Turbo|2000-2005|Flat-6 3.6 L biturbo|420|Manual 6 / Tiptronic|4.2|
Porsche|997|2004-2012|Flat-6 3.6–3.8 L|325|Manual 6 / PDK|5.0|
Porsche|997 Turbo|2006-2013|Flat-6 3.6–3.8 L biturbo|480|Manual 6 / Tiptronic / PDK|3.9|
Porsche|991|2011-2019|Flat-6 3.0–3.8 L|350|Manual 7 / PDK|4.6|
Porsche|992|2019-|Flat-6 3.0 L biturbo|385|Manual 7 / PDK 8|4.2|
Porsche|997 GT3|2006-2011|Flat-6 3.6–3.8 L|415|Manual 6|4.3|
Porsche|997 GT3 RS 4.0|2011-2012|Flat-6 4.0 L|500|Manual 6|3.9|600
Porsche|991 GT3|2013-2019|Flat-6 3.8–4.0 L|475|PDK 7 / Manual 6|3.5|
Porsche|991 GT3 RS|2015-2019|Flat-6 4.0 L|500|PDK 7|3.3|
Porsche|911 R|2016-2017|Flat-6 4.0 L|500|Manual 6|3.8|991
Porsche|991 GT2 RS|2017-2019|Flat-6 3.8 L biturbo|700|PDK 7|2.8|
Porsche|992 GT3|2021-|Flat-6 4.0 L|510|Manual 6 / PDK 7|3.4|
Porsche|992 GT3 RS|2022-|Flat-6 4.0 L|525|PDK 7|3.2|
Porsche|992 Turbo S|2020-2025|Flat-6 3.7 L biturbo|650|PDK 8|2.7|
Porsche|959|1986-1993|Flat-6 2.8 L biturbo|450|Manual 6|3.7|
Porsche|Carrera GT|2003-2007|V10 5.7 L|612|Manual 6|3.9|1270
Porsche|918 Spyder|2013-2015|V8 4.6 L híbrido|887|PDK 7|2.6|918
Porsche|914|1969-1976|Flat-4 1.7–2.0 L|80|Manual 5||
Porsche|944 Turbo|1985-1991|L4 2.5 L turbo|220|Manual 5|6.3|
Porsche|928 GTS|1992-1995|V8 5.4 L|350|Manual 5 / Automática 4|5.7|
Porsche|Cayman GT4|2015-2016|Flat-6 3.8 L|385|Manual 6|4.4|
Porsche|718 Cayman GT4|2019-2024|Flat-6 4.0 L|420|Manual 6 / PDK 7|4.4|
Porsche|718 Cayman GT4 RS|2021-2024|Flat-6 4.0 L|500|PDK 7|3.4|
Porsche|718 Spyder|2019-2023|Flat-6 4.0 L|420|Manual 6 / PDK 7|4.4|
McLaren|F1|1992-1998|V12 6.1 L|627|Manual 6|3.2|106
McLaren|MP4-12C|2011-2014|V8 3.8 L biturbo|600|Doble embrague 7|3.3|
McLaren|P1|2013-2015|V8 3.8 L biturbo híbrido|916|Doble embrague 7|2.8|375
McLaren|570S|2015-2021|V8 3.8 L biturbo|570|Doble embrague 7|3.2|
McLaren|600LT|2018-2020|V8 3.8 L biturbo|600|Doble embrague 7|2.9|
McLaren|650S|2014-2017|V8 3.8 L biturbo|650|Doble embrague 7|3.0|
McLaren|675LT|2015-2017|V8 3.8 L biturbo|675|Doble embrague 7|2.9|500
McLaren|720S|2017-2022|V8 4.0 L biturbo|720|Doble embrague 7|2.9|
McLaren|765LT|2020-2022|V8 4.0 L biturbo|765|Doble embrague 7|2.8|765
McLaren|Senna|2018-2020|V8 4.0 L biturbo|800|Doble embrague 7|2.8|500
McLaren|Artura|2022-|V6 3.0 L biturbo híbrido|680|Doble embrague 8|3.0|
McLaren|750S|2023-|V8 4.0 L biturbo|750|Doble embrague 7|2.8|
Aston Martin|DB5|1963-1965|L6 4.0 L|282|Manual 5|8.0|
Aston Martin|DB9|2004-2016|V12 5.9 L|450|Automática 6 / Manual 6|4.9|
Aston Martin|DBS|2007-2012|V12 5.9 L|517|Manual 6 / Automática 6|4.3|
Aston Martin|V8 Vantage|2005-2017|V8 4.3–4.7 L|385|Manual 6 / Sportshift|5.0|
Aston Martin|V12 Vantage|2009-2018|V12 5.9 L|517|Manual 6 / Sportshift|4.2|
Aston Martin|DB11|2016-2023|V12 5.2 L biturbo|608|Automática 8|3.9|
Aston Martin|DBS Superleggera|2018-2023|V12 5.2 L biturbo|725|Automática 8|3.4|
Aston Martin|One-77|2009-2012|V12 7.3 L|760|Manual automatizada 6|3.7|77
Bugatti|EB110|1991-1995|V12 3.5 L, 4 turbos|560|Manual 6|3.4|
Bugatti|Veyron|2005-2011|W16 8.0 L, 4 turbos|1001|Doble embrague 7|2.5|
Bugatti|Veyron Super Sport|2010-2011|W16 8.0 L, 4 turbos|1200|Doble embrague 7|2.5|
Bugatti|Chiron|2016-2024|W16 8.0 L, 4 turbos|1500|Doble embrague 7|2.4|500
Pagani|Zonda|1999-2017|V12 AMG 6.0–7.3 L|555|Manual 6||
Pagani|Huayra|2011-2018|V12 AMG 6.0 L biturbo|730|Manual automatizada 7|2.8|100
Koenigsegg|Regera|2016-2022|V8 5.0 L biturbo híbrido|1500|Directa|2.8|80
Koenigsegg|Agera RS|2015-2018|V8 5.0 L biturbo|1160|Doble embrague 7|2.8|25
Mercedes-Benz|300SL Gullwing|1954-1957|L6 3.0 L|215|Manual 4|8.8|1400
Mercedes-Benz|190E 2.5-16 Evolution II|1990-1990|L4 2.5 L|235|Manual 5|7.1|502
Mercedes-Benz|SLR McLaren|2003-2010|V8 5.4 L supercargado|626|Automática 5|3.8|
Mercedes-Benz|SLS AMG|2010-2014|V8 6.2 L|571|Doble embrague 7|3.8|
Mercedes-Benz|AMG GT R|2017-2021|V8 4.0 L biturbo|585|Doble embrague 7|3.6|
Mercedes-Benz|AMG GT Black Series|2020-2022|V8 4.0 L biturbo|730|Doble embrague 7|3.2|
Mercedes-Benz|C63 AMG|2008-2014|V8 6.2 L|457|Automática 7|4.5|
Mercedes-Benz|G63 AMG|2018-2024|V8 4.0 L biturbo|585|Automática 9|4.5|
BMW|2002 Turbo|1973-1975|L4 2.0 L turbo|170|Manual 4|7.0|1672
BMW|M1|1978-1981|L6 3.5 L|277|Manual 5|5.6|453
BMW|M3 E30|1986-1991|L4 2.3 L|195|Manual 5|6.7|
BMW|M3 E36|1992-1999|L6 3.0–3.2 L|286|Manual 5 / 6|6.0|
BMW|M3 E46|2000-2006|L6 3.2 L|343|Manual 6 / SMG|5.2|
BMW|M3 CSL E46|2003-2004|L6 3.2 L|360|SMG 6|4.9|1383
BMW|M3 E92|2007-2013|V8 4.0 L|420|Manual 6 / DCT 7|4.8|
BMW|M3 F80|2014-2018|L6 3.0 L biturbo|431|Manual 6 / DCT 7|4.3|
BMW|M3 G80|2021-|L6 3.0 L biturbo|480|Manual 6 / Automática 8|4.2|
BMW|M4 F82|2014-2020|L6 3.0 L biturbo|431|Manual 6 / DCT 7|4.3|
BMW|M4 GTS|2016-2016|L6 3.0 L biturbo|500|DCT 7|3.8|
BMW|M5 E28|1985-1988|L6 3.5 L|286|Manual 5|6.5|
BMW|M5 E34|1988-1995|L6 3.5–3.8 L|315|Manual 5 / 6|6.3|
BMW|M5 E39|1998-2003|V8 4.9 L|400|Manual 6|5.3|
BMW|M5 E60|2005-2010|V10 5.0 L|507|SMG 7 / Manual 6|4.7|
BMW|M5 F10|2011-2016|V8 4.4 L biturbo|560|DCT 7 / Manual 6|4.4|
BMW|M5 F90|2017-2023|V8 4.4 L biturbo|600|Automática 8|3.4|
BMW|M2|2016-2021|L6 3.0 L turbo|370|Manual 6 / DCT 7|4.5|
BMW|1 Series M|2011-2012|L6 3.0 L biturbo|340|Manual 6|4.9|
BMW|Z3 M Coupe|1998-2002|L6 3.2 L|321|Manual 5|5.4|
BMW|Z8|2000-2003|V8 4.9 L|400|Manual 6|4.7|5703
BMW|i8|2014-2020|L3 1.5 L turbo híbrido|362|Automática 6|4.4|
Audi|Sport Quattro|1984-1985|L5 2.1 L turbo|306|Manual 5|4.9|
Audi|RS2|1994-1995|L5 2.2 L turbo|315|Manual 6|5.4|
Audi|RS4 B7|2006-2008|V8 4.2 L|420|Manual 6|4.8|
Audi|R8 V8|2007-2015|V8 4.2 L|420|Manual 6 / R tronic|4.6|
Audi|R8 V10|2009-2023|V10 5.2 L|525|Manual 6 / S tronic|3.9|
Nissan|Skyline GT-R R32|1989-1994|L6 2.6 L biturbo (RB26)|280|Manual 5||
Nissan|Skyline GT-R R33|1995-1998|L6 2.6 L biturbo (RB26)|280|Manual 5||
Nissan|Skyline GT-R R34|1999-2002|L6 2.6 L biturbo (RB26)|280|Manual 6||
Nissan|GT-R R35|2007-2025|V6 3.8 L biturbo (VR38)|480|Doble embrague 6|3.5|
Nissan|350Z|2002-2008|V6 3.5 L|287|Manual 6 / Automática 5|5.9|
Nissan|370Z|2009-2020|V6 3.7 L|332|Manual 6 / Automática 7|5.3|
Toyota|2000GT|1967-1970|L6 2.0 L|150|Manual 5||351
Toyota|Supra A80|1993-2002|L6 3.0 L biturbo (2JZ-GTE)|320|Manual 6 / Automática 4|5.1|
Toyota|GR Supra|2019-|L6 3.0 L turbo|335|Automática 8 / Manual 6|4.3|
Toyota|GR Yaris|2020-|L3 1.6 L turbo|261|Manual 6|5.5|
Honda|NSX|1990-2005|V6 3.0–3.2 L|270|Manual 5 / 6|5.9|
Honda|S2000|1999-2009|L4 2.0–2.2 L|240|Manual 6|6.2|
Honda|Civic Type R FK8|2017-2021|L4 2.0 L turbo|306|Manual 6|5.7|
Honda|Civic Type R FL5|2022-|L4 2.0 L turbo|315|Manual 6|5.4|
Acura|NSX|2016-2022|V6 3.5 L biturbo híbrido|573|Doble embrague 9|3.0|
Mazda|RX-7 FD|1992-2002|Rotativo 1.3 L biturbo (13B)|255|Manual 5|5.3|
Mazda|787B|1991-1991|Rotativo 2.6 L, 4 rotores|700|Manual 5||
Mitsubishi|Lancer Evolution IX|2005-2007|L4 2.0 L turbo (4G63)|286|Manual 5 / 6|5.0|
Mitsubishi|Lancer Evolution X|2007-2016|L4 2.0 L turbo|291|Manual 5 / SST 6|5.4|
Subaru|22B STI|1998-1998|Flat-4 2.2 L turbo|280|Manual 5||424
Ford|GT40|1964-1969|V8 4.2–7.0 L||Manual 4 / 5||
Ford|GT|2004-2006|V8 5.4 L supercargado|550|Manual 6|3.8|4038
Ford|GT|2016-2022|V6 3.5 L biturbo|647|Doble embrague 7|3.0|1350
Ford|Mustang Shelby GT350|2015-2020|V8 5.2 L|526|Manual 6|4.3|
Ford|Mustang Shelby GT500|2019-2022|V8 5.2 L supercargado|760|Doble embrague 7|3.6|
Ford|Focus RS|2016-2018|L4 2.3 L turbo|350|Manual 6|4.7|
Ford|Escort RS Cosworth|1992-1996|L4 2.0 L turbo|227|Manual 5|6.1|
Ford|RS200|1984-1986|L4 1.8 L turbo|250|Manual 5||200
Shelby|Cobra 427|1965-1967|V8 7.0 L|425|Manual 4||
Chevrolet|Corvette C1|1953-1962|V8 4.3–5.4 L||Manual 4 / Automática 2||
Chevrolet|Corvette C2|1963-1967|V8 5.4–7.0 L|300|Manual 4 / Automática 2||
Chevrolet|Corvette C8|2020-|V8 6.2 L|495|Doble embrague 8|2.9|
Chevrolet|Corvette C8 Z06|2023-|V8 5.5 L|670|Doble embrague 8|2.6|
Chevrolet|Corvette C7 ZR1|2019-2019|V8 6.2 L supercargado|755|Manual 7 / Automática 8|2.9|
Chevrolet|Camaro ZL1|2017-2024|V8 6.2 L supercargado|650|Manual 6 / Automática 10|3.5|
Dodge|Viper|1992-2017|V10 8.0–8.4 L|645|Manual 6||
Dodge|Challenger Hellcat|2015-2023|V8 6.2 L supercargado|707|Manual 6 / Automática 8|3.7|
Dodge|Demon|2018-2018|V8 6.2 L supercargado|808|Automática 8|2.3|3300
Jaguar|E-Type|1961-1974|L6 3.8–4.2 L / V12 5.3 L|265|Manual 4|6.9|
Jaguar|XJ220|1992-1994|V6 3.5 L biturbo|542|Manual 5|3.9|
Jaguar|F-Type R|2014-2023|V8 5.0 L supercargado|550|Automática 8|4.0|
Lotus|Elise|1996-2021|L4 1.8 L|120|Manual 5 / 6||
Lotus|Exige|2000-2021|L4 1.8 L / V6 3.5 L|350|Manual 6||
Lotus|Emira|2022-|V6 3.5 L supercargado / L4 2.0 L turbo|400|Manual 6 / Automática 6 / DCT 8|4.3|
Alfa Romeo|33 Stradale|1967-1969|V8 2.0 L|230|Manual 6|5.5|18
Alfa Romeo|8C Competizione|2007-2009|V8 4.7 L|450|Manual automatizada 6|4.2|500
Alfa Romeo|4C|2013-2020|L4 1.75 L turbo|240|Doble embrague 6|4.5|
Alfa Romeo|Giulia Quadrifoglio|2016-|V6 2.9 L biturbo|510|Automática 8|3.9|
Maserati|MC12|2004-2005|V12 6.0 L|630|Manual automatizada 6|3.8|50
Maserati|MC20|2020-|V6 3.0 L biturbo|630|Doble embrague 8|2.9|
Maserati|GranTurismo|2007-2019|V8 4.2–4.7 L|405|Automática 6|5.2|
Lancia|Stratos|1973-1978|V6 2.4 L|190|Manual 5|6.8|492
Lancia|Delta Integrale|1987-1994|L4 2.0 L turbo|210|Manual 5|5.7|
Lancia|037|1982-1984|L4 2.0 L supercargado|205|Manual 5|5.8|
Lexus|LFA|2010-2012|V10 4.8 L|553|Manual automatizada 6|3.7|500
Volkswagen|Golf R|2013-|L4 2.0 L turbo|300|Manual 6 / DSG 7|4.9|
DeLorean|DMC-12|1981-1982|V6 2.8 L|130|Manual 5 / Automática 3|8.8|`;
const FICHAS=FICHAS_TXT.split("\n").map(l=>{ const [marca,modelo,an,motor,hp,caja,cero,prod]=l.split("|"), [a,b]=an.split("-"); return {marca,modelo,desde:+a,hasta:b?+b:9999,motor,hp:+hp||null,caja,cero:+cero||null,produccion:+prod||null}; });

// colores de fábrica más conocidos, por marca
const COLORES={
"Ferrari":"Rosso Corsa|Rosso Scuderia|Rosso Mugello|Rosso Dino|Giallo Modena|Giallo Fly|Nero|Nero Daytona|Bianco Avus|Bianco Fuji|Argento Nürburgring|Grigio Silverstone|Grigio Titanio|Canna di Fucile|Blu Tour de France|Blu Pozzi|Blu Corsa|Azzurro California|Verde British",
"Lamborghini":"Arancio Borealis|Arancio Argos|Giallo Orion|Giallo Inti|Verde Mantis|Verde Ithaca|Verde Scandal|Blu Cepheus|Blu Nethuns|Blu Glauco|Viola Pasifae|Rosso Mars|Bianco Monocerus|Bianco Icarus|Nero Noctis|Nero Aldebaran|Grigio Telesto|Grigio Lynx",
"Porsche":"Guards Red|Speed Yellow|Racing Yellow|GT Silver|Carrara White|Jet Black|Chalk (Crayon)|Riviera Blue|Miami Blue|Shark Blue|Gentian Blue|Sapphire Blue|Lava Orange|Python Green|Signal Green|Viper Green|Irish Green|Rubystone Red|Mint Green|Grand Prix White|Gulf Blue|Arena Red|Agate Grey",
"McLaren":"Papaya Spark|McLaren Orange|Volcano Orange|Volcano Yellow|Mantis Green|Napier Green|Silica White|Onyx Black|Storm Grey|Vermillion Red|Aurora Blue|Lantana Purple",
"BMW":"Alpine White|Black Sapphire|Jet Black|Estoril Blue|Laguna Seca Blue|Le Mans Blue|Interlagos Blue|Yas Marina Blue|San Marino Blue|Isle of Man Green|Imola Red|Brilliant Red|Hennarot|Dakar Yellow|Phoenix Yellow|Austin Yellow|Sakhir Orange|Fire Orange|Techno Violet|Silver Grey|Frozen Grey|Sao Paulo Yellow|Toronto Red|Brooklyn Grey",
"Mercedes-Benz":"Obsidian Black|Polar White|Designo Diamond White|Iridium Silver|Selenite Grey|Designo Magno Selenite|AMG Solarbeam|AMG Green Hell Magno|Jupiter Red|Brilliant Blue|DB180 Silver",
"Audi":"Nardo Grey|Nogaro Blue|Misano Red|Sepang Blue|Vegas Yellow|Suzuka Grey|Daytona Grey|Ibis White|Phantom Black|Avus Silver|Sonoma Green",
"Aston Martin":"Silver Birch|British Racing Green|Quantum Silver|Onyx Black|Volcano Red|Skyfall Silver|Storm Black|Stratus White|Lime Essence",
"Nissan":"Bayside Blue|Midnight Purple|Midnight Purple II|Midnight Purple III|Millennium Jade|Gun Grey Metallic|Super Silver|Crystal White|Pearl White|Super Black|Jet Black|Vibrant Red",
"Toyota":"Renaissance Red|Super White|Quicksilver|Royal Sapphire Pearl|Alpine Silver|Black|Nitro Yellow|Renaissance Red 2.0|Absolute Zero White|Army Green|Lunar Rock|Voodoo Blue",
"Honda":"Championship White|Formula Red|Berlina Black|Milano Red|Rio Yellow Pearl|Spa Yellow Pearl|Suzuka Blue Metallic|Grand Prix White|Silverstone Metallic|Sebring Silver|Long Beach Blue Pearl|Imola Orange Pearl|Boost Blue|Sonic Grey Pearl",
"Acura":"Curva Red|Valencia Red Pearl|Nouvelle Blue Pearl|Indy Yellow Pearl|Thermal Orange Pearl|Berlina Black|130R White|Championship White",
"Mazda":"Vintage Red|Competition Yellow Mica|Montego Blue|Brilliant Black|Chaste White|Innocent Blue Mica|Soul Red Crystal",
"Subaru":"World Rally Blue|Sonic Blue Mica|Crystal White Pearl|Obsidian Black|Pure Red",
"Mitsubishi":"Wicked White|Rally Red|Passion Red|Scortia White|Cool Silver|Medium Purplish Grey|Electric Blue|Phantom Black",
"Ford":"Race Red|Grabber Blue|Grabber Orange|Grabber Lime|Twister Orange|Oxford White|Shadow Black|Highland Green|Acapulco Blue|Wimbledon White|Nitrous Blue|Heritage Blue|Eruption Green|Triple Yellow",
"Chevrolet":"Torch Red|Arctic White|Black|Rapid Blue|Accelerate Yellow|Sebring Orange|Elkhart Lake Blue|Amplify Orange|Rally Red|Rally Green|Hugger Orange|LeMans Blue|Riverside Red|Nassau Blue|Shark Gray|Racing Yellow",
"Dodge":"Plum Crazy|Go Mango|Sublime|TorRed|B5 Blue|Hellraisin|Pitch Black|White Knuckle|Destroyer Grey|F8 Green|Sinamon Stick|Frostbite",
"Jaguar":"British Racing Green|Carmen Red|Opalescent Silver Blue|Opalescent Gunmetal|Old English White|Primrose Yellow|Caldera Red|Firesand Orange",
"Alfa Romeo":"Rosso Alfa|Rosso Competizione|Rosso Etna|Rosso Villa d'Este|Verde Montreal|Blu Misano|Blu Montecarlo|Bianco Alfa|Bianco Trofeo|Grigio Vesuvio|Nero Vulcano|Ocra GT Junior|Giallo Ocra",
"Maserati":"Blu Sofisticato|Blu Infinito|Rosso Trionfale|Rosso Mondiale|Bianco Audace|Giallo Genio|Grigio Mistero|Nero Enigma|Nero Carbonio",
"Lotus":"British Racing Green|Ardent Red|Krypton Green|Chrome Orange|Solar Yellow|Seneca Blue|Hethel Yellow|Nimbus Grey",
"Lancia":"Rosso Monza|Giallo Ginestra|Verde York|Blu Lagos|Blu Lancia|Bianco Perlato|Rosso Winner",
"Bugatti":"Bleu Bugatti|French Racing Blue|Nocturne|Atlantic Blue|Italian Red|Nero",
"Volkswagen":"Lapiz Blue|Tornado Red|Mars Red|Pure White|Deep Black Pearl|Oryx White|Indium Grey|Rising Blue|Jazz Blue",
"Bentley":"British Racing Green|Barnato|Beluga|Glacier White|Moonbeam|St. James' Red|Sequin Blue|Dragon Red",
"Rolls-Royce":"Diamond Black|English White|Arctic White|Midnight Sapphire|Salamanca Blue|Black Kirsch",
"Lexus":"Whitest White|Pearl White|Absolutely Red|Passionate Pearl Yellow|Sunset Orange|Infrared"
};
const COLORES_GENERICOS="Rojo|Blanco|Negro|Plata|Gris|Azul|Verde|Amarillo|Naranja|Café|Beige|Dorado|Vino|Morado".split("|");
function coloresDe(marca){ const m=marcaOficial(marca)||marca; return (COLORES[m]?COLORES[m].split("|"):[]).concat(COLORES_GENERICOS); }

/* ---------- ficha técnica ---------- */
const fichaTok=t=>reglaNorm(t).split(" ").filter(Boolean);
const GENERACION=/^(9(30|64|91|92|93|96|97)|[efg]\d\d|f[kl]\d|fd|r3[2-5]|a80|b7|c[1-8])$/;   // clave de generación: se puede deducir por el año
function buscarFicha(marca,modelo,anio){
  const m=marcaOficial(marca)||marca, n=reglaNorm(m), toks=fichaTok(modelo), q=new Set(toks), pegado=toks.join(""), y=parseInt(anio,10)||0;
  const es911=n==="porsche"&&q.has("911");
  let best=null, bs=0;
  for(const f of FICHAS){
    if(reglaNorm(f.marca)!==n) continue;
    if(y&&(y<f.desde-1||y>f.hasta+1)) continue;
    const t=fichaTok(f.modelo), junto=t.join(""), falta=t.filter(w=>!q.has(w));
    let s=0;
    if(!falta.length||(junto.length>=4&&pegado.includes(junto))) s=t.length*10+junto.length;
    // "911 Turbo S 2021" → 992 Turbo S; "M3 2003" → M3 E46: la generación sale del año
    else if(y>=f.desde&&y<=f.hasta&&falta.every(w=>GENERACION.test(w))&&(es911||falta.length<t.length)) s=t.length*10+junto.length-3;
    if(!s) continue;
    // nombres de dos letras (Ford GT, Ferrari FF): solo si es exactamente eso, no "Mustang GT"
    if(junto.length<=2&&toks.filter(w=>!/^(19|20)\d\d$/.test(w)).join("")!==junto) continue;
    // más palabras en común = más específico ("458 Speciale A" gana a "458 Speciale")
    if(s>bs){ best=f; bs=s; }
  }
  return best;
}
const fichaTexto=f=>[f.motor,f.hp?f.hp+" hp":"",f.caja,f.cero?"0–100 en "+f.cero+" s":"",f.produccion?f.produccion.toLocaleString("en-US")+" fabricados":""].filter(Boolean).join(" · ");

/* ---------- leer un texto pegado ----------
   "Ferrari 458 Speciale 2014 Rosso Corsa $9,500,000 MXN 12,000 km", el título de Google Lens, la liga de un anuncio
   o el nombre del archivo de la foto. modelos = {marca:[modelos]} (MODELS en app.js). */
function leerTexto(texto,modelos){
  let t=String(texto||"").trim(); if(!t) return null;
  if(/^https?:\/\/\S+$/.test(t)){ try{ const u=new URL(t); t=decodeURIComponent(u.pathname).replace(/\.\w{2,5}$/,"").replace(/MLM-?\d+/i," ").replace(/[-_/+]+/g," "); }catch(e){} }
  t=t.replace(/\.(jpe?g|png|webp|heic|avif)$/i,"").replace(/_/g," ").replace(/\s+/g," ").trim();
  const out={}, low=" "+reglaNorm(t)+" ";
  // precio y kilometraje primero, para que no se confundan con el año
  const km=t.match(/([\d][\d.,]*)\s*(mil\s*)?km\b/i); if(km) out.km=Number(km[1].replace(/[^\d]/g,""))*(km[2]?1000:1);
  const pr=t.match(/(?:US\$|U\$S|\$|€|£)\s*([\d][\d.,]*)\s*(mdp|millones|k\b)?\s*(mxn|usd|eur|pesos|d[oó]lares)?/i)||t.match(/\b([\d][\d.,]*)\s*(mdp|millones)\b\s*(usd|d[oó]lares)?/i);
  if(pr){ let v=pr[2]?parseFloat(pr[1].replace(/,/g,"")):Number(pr[1].replace(/[.,]\d{2}$/,"").replace(/[^\d]/g,"")); if(/mdp|millones/i.test(pr[2]||"")) v*=1e6; else if(/k/i.test(pr[2]||"")) v*=1e3;
    if(v>=1000){ out.precio=v; out.moneda=/€|eur/i.test(pr[0])?"EUR":/£/.test(pr[0])?"GBP":/us|d[oó]lar/i.test(pr[0])?"USD":"MXN"; } }
  // marca: la primera que aparece como palabra completa
  let bi=1e9, bl=0, palabra="";
  const cands=[...MARCAS_CATALOGO.map(b=>[reglaNorm(b),b]),...Object.entries(MARCA_ALIAS)];
  for(const [k,b] of cands){ if(k.length<2) continue; const i=low.indexOf(" "+k+" "); if(i>=0&&(i<bi||(i===bi&&k.length>bl))){ bi=i; bl=k.length; out.marca=b; palabra=k; } }
  // modelo conocido: el nombre más largo cuyas palabras aparecen todas (sirve también sin marca: "458 Speciale")
  const toks=new Set(low.trim().split(" ")); let mejor=0;
  const prueba=(b,m)=>{ const w=fichaTok(m); if(!w.length||!w.every(x=>toks.has(x))) return; const s=w.join("").length+w.length; if(!out.marca&&(w.join("").length<3||/^\d{1,3}$|^(gt|spider|z|gto|coupe|roadster)$/.test(w.join("")))) return; if(s>mejor){ mejor=s; out.modelo=m; out._b=b; } };
  const enMarca=b=>!out.marca||reglaNorm(b)===reglaNorm(out.marca);
  FICHAS.forEach(f=>enMarca(f.marca)&&prueba(f.marca,f.modelo));
  Object.entries(modelos||{}).forEach(([b,ms])=>enMarca(b)&&ms.forEach(m=>prueba(b,m)));
  if(!out.marca&&out._b) out.marca=out._b;
  delete out._b;
  // año: 4 dígitos posibles que no sean parte del nombre del modelo ("BMW 2002", "2000GT")
  const enModelo=new Set(fichaTok(out.modelo||"")), sinDinero=t.replace(pr?pr[0]:"\u0000"," ").replace(km?km[0]:"\u0000"," ");
  const ys=[...sinDinero.matchAll(/(?<![\d.,])(19[0-9]\d|20[0-4]\d)(?![\d.,]*\d)/g)].map(x=>x[1]).filter(y=>+y>=1900&&+y<=anioMax()&&!enModelo.has(y));
  if(ys.length) out.anio=ys[ys.length-1];
  // color: de fábrica de esa marca, y si no, el genérico
  const c=(out.marca?coloresDe(out.marca):COLORES_GENERICOS).filter(x=>low.includes(" "+reglaNorm(x)+" ")).sort((a,b)=>b.length-a.length)[0]; if(c) out.color=c;
  // marca sí, modelo no está en la lista: lo que queda del texto, sin año, color, precio ni relleno
  if(out.marca&&!out.modelo){
    let r=" "+sinDinero.replace(/[|·•–—,()\[\]"“”]+/g," ")+" ";
    const i=reglaNorm(r).split(" ").indexOf(palabra.split(" ")[0]);
    let w=r.trim().split(/\s+/); if(i>=0) w=w.slice(i+palabra.split(" ").length);
    const fuera=/^(19|20)\d\d$|^(vendo|se|en|venta|for|sale|de|del|the|with|usado|usada|used|car|auto|coche|price|precio|review|specs|specifications|for|sale|photos?|images?|wallpapers?|km|mexico|méxico|img|dsc|\-|\||:)$/i, stop=/^(-|–|—|\||:|wikipedia|youtube|facebook|instagram|review|specs|for|en|price|precio)$/i;
    const res=[]; for(const x of w){ if(stop.test(x)&&res.length) break; if(fuera.test(x)||(out.color&&reglaNorm(out.color).split(" ").includes(reglaNorm(x)))) continue; res.push(x); if(res.length>=4) break; }
    const mod=res.join(" ").replace(/[^\p{L}\p{N}]+$/u,"").slice(0,60); if(mod) out.modelo=mod;
  }
  return out.marca||out.modelo||out.anio?out:null;
}
