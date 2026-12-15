# Skins del juego (con modelo, estilo Fortnite)

No son personajes: son aspectos que se ponen sobre **cualquier** peleador (pestaña SKIN → "SKINS DEL JUEGO")
y usan todas sus animaciones, armas y cosméticos. Los demás jugadores también la ven (va en la presencia como `sm`).

## Agregar una skin nueva

```
python tools/skin_modelo.py <modelo.bbmodel> <id> "<Nombre>"
```

- El `.bbmodel` debe tener los huesos `head`, `body`/`torso`, `right_arm`, `left_arm`, `right_leg`, `left_leg`
  (los sub-huesos como antebrazo, falda o pelo se hornean dentro de su parte).
- Copia el modelo y la textura a `skins_juego/<id>/` y escribe `js/graficos/skins_modelo.js`.
- Después, subir la versión de `skins_modelo.js` en `index.html` (`?v=N`).

Skins actuales: **Ali** (`ali`).
