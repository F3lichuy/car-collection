#!/usr/bin/env bash
# Baja los datos abiertos con los que se arma el registro de coches. Tarda unos minutos y no necesita llaves.
#   bash mercado/scripts/registro-bajar.sh <carpeta>
#   node mercado/scripts/registro-armar.mjs <carpeta>
# Wikidata (CC0) y DBpedia (CC BY-SA), por sus servicios de consulta públicos y con pocas peticiones a la vez.
set -u
mkdir -p "$1" && cd "$1" || exit 1
UA="car-registry-builder/1.0"; FALLAS=.fallas; : > $FALLAS
wd(){ curl -s -m 100 -G https://query.wikidata.org/sparql --data-urlencode "query=$1" -H "Accept: text/tab-separated-values" -A "$UA"; }
db(){ curl -s -m 100 --compressed -G https://dbpedia.org/sparql --data-urlencode "query=$1" --data-urlencode "format=text/tab-separated-values" -A "$UA"; }

# ---- Wikidata: modelos, prototipos, coches de carreras, generaciones y versiones ----
T='VALUES ?t { wd:Q3231690 wd:Q850270 wd:Q90834785 wd:Q673687 wd:Q59773381 wd:Q274586 wd:Q1144312 wd:Q55407666 }  ?x wdt:P31 ?t.'
g(){ for i in 1 2 3; do wd "$2" > "$1.tsv"; [ "$(head -c 1 "$1.tsv")" = "?" ] && { echo "$1 $(wc -l < "$1.tsv")"; return; }; sleep $((i*8)); done; echo "$1" >> $FALLAS; }
g tipo "SELECT ?x ?t WHERE { $T }" &
g en "SELECT ?x ?l WHERE { $T ?x rdfs:label ?l. FILTER(lang(?l)=\"en\") }" &
g foto "SELECT ?x ?i WHERE { $T ?x wdt:P18 ?i }" &
g marca "SELECT ?x ?b WHERE { $T ?x wdt:P1716 ?b }" &
wait
g fab "SELECT ?x ?b WHERE { $T ?x wdt:P176 ?b }" &
g ini "SELECT ?x ?p ?d WHERE { $T VALUES ?p {wdt:P571 wdt:P580 wdt:P729 wdt:P577 wdt:P575 wdt:P1619} ?x ?p ?d }" &
g fin "SELECT ?x ?p ?d WHERE { $T VALUES ?p {wdt:P2669 wdt:P582 wdt:P730 wdt:P576} ?x ?p ?d }" &
g desc "SELECT ?x ?l WHERE { $T ?x schema:description ?l. FILTER(lang(?l)=\"en\") }" &
wait
g mul "SELECT ?x ?l WHERE { $T ?x rdfs:label ?l. FILTER(lang(?l) IN (\"mul\",\"de\",\"es\",\"fr\",\"it\")) }" &
g fama "SELECT ?x ?n ?c WHERE { $T ?x wikibase:sitelinks ?n. OPTIONAL{?x wdt:P373 ?c} }" &
g marcas "SELECT DISTINCT ?b ?l WHERE { $T ?x wdt:P1716|wdt:P176 ?b. ?b rdfs:label ?l. FILTER(lang(?l) IN (\"en\",\"mul\")) }" &
g dis "SELECT ?x ?l WHERE { $T ?x wdt:P287 ?b. ?b rdfs:label ?l. FILTER(lang(?l)=\"en\") }" &
wait

# ---- DBpedia: fichas de Wikipedia, en páginas de 10,000 ----
p(){ : > "db_$1.tsv"; local o=0 n k ok; while :; do ok=; for k in 1 2 3; do db "SELECT * { { SELECT DISTINCT ?x ?v { ?x a dbo:Automobile . $2 } ORDER BY ?x ?v } } LIMIT 10000 OFFSET $o" > ".p_$1"; head -1 ".p_$1" | grep -q '^?x' && { ok=1; break; }; sleep $((k*5)); done
  [ -z "$ok" ] && { echo "db_$1" >> $FALLAS; break; }; n=$(($(grep -c . ".p_$1")-1)); tail -n +2 ".p_$1" >> "db_$1.tsv"; echo >> "db_$1.tsv"; o=$((o+10000)); [ "$n" -lt 9990 ] && break; done; rm -f ".p_$1"; echo "db_$1 $(grep -c . "db_$1.tsv")"; }
M='?x dbo:engine ?e . FILTER(contains(str(?e),"__AutomobileEngine__"))'   # solo los datos de motor de su propia ficha
{ p nombre '?x rdfs:label ?v FILTER(lang(?v)="en")'; p fname '?x foaf:name ?v'; p ini '?x dbo:productionStartYear ?v'; p fin '?x dbo:productionEndYear ?v'; p aka '?x dbp:aka ?v'; p cil "$M ?e dbo:displacement ?v"; } &
{ p fab '?x dbo:manufacturer ?v'; p mod '{?x dbo:modelStartYear ?v} UNION {?x dbp:modelYears ?v}'; p prod '?x dbp:production ?v'; p marca '?x dbp:manufacturer ?v'; p var '?x dbo:variantOf ?v'; p conf "$M ?e dbo:configuration ?v"; } &
{ p motor '?x dbp:engine ?v FILTER(isLiteral(?v))'; p carr '?x dbp:bodyStyle ?v'; p clase '?x dbp:class ?v'; p thumb '?x dbo:thumbnail ?v'; } &
{ p wd '?x owl:sameAs ?v FILTER(strstarts(str(?v),"http://www.wikidata.org/entity/"))'; p img '?x dbp:image ?v'; p dis '?x dbp:designer ?v'; p caja '?x dbp:transmission ?v'; } &
wait
if [ -s $FALLAS ]; then echo "No se bajaron: $(tr '\n' ' ' < $FALLAS). Vuelve a intentarlo más tarde; no armes el registro con datos a medias."; exit 1; fi
echo listo
