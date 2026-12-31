# Activar en Supabase

La página funciona sin nada de esto; cada paso agrega algo.

## 1. Rendimiento y reglas (2 minutos)
Supabase → **SQL Editor** → New query → pega todo `supabase/rendimiento-y-reglas.sql` → **Run**.
Activa las reglas del catálogo dentro de la base, las cifras ligeras de Inicio, la base de fichas y el tope de gasto de la IA. Se puede correr varias veces. No borra coches.

## 2. Identificar un coche con una foto
1. Crea una llave en https://platform.claude.com/ (Settings → API keys) y ponle un límite de gasto mensual.
2. Supabase → **Edge Functions → Secrets**: agrega `ANTHROPIC_API_KEY` con esa llave. Nunca la pongas en el código ni en un chat.
3. Supabase → **Edge Functions → Deploy a new function → Via editor**: nombre `identificar-auto`, pega `supabase/functions/identificar-auto/index.ts` y despliega.

Opcionales, también en Secrets: `SERPAPI_KEY` (suma la búsqueda inversa de Google Lens), `IA_POR_USUARIO` (30 fotos al día por persona) e `IA_POR_DIA` (200 entre todos).

Sin la función, el alta por foto ofrece Google Lens con un toque y llena el formulario con el título que pegues.

## 3. Salas de retos: jugar con amigos (1 minuto)
Supabase → **SQL Editor** → New query → pega todo `supabase/salas-retos.sql` → **Run**. Se puede correr varias veces.
Crea las salas con enlace, el reloj común, los puntos por orden de llegada y el ranking. Sin este paso, "Jugar con amigos" avisa que las salas todavía no están activas; lo demás sigue igual.

## Dar de alta una marca nueva
La cuenta administradora puede publicar cualquier marca y queda dada de alta sola. O en SQL: `insert into marcas(nombre) values ('Marca');`
