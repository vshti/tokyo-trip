# Tokyo trip

A day by day Tokyo itinerary with a map, made for phones. It is a plain static site with no build step.

- `index.html` holds the pages and all the places: `days`, `food`, `quiet` and `anime`.
- `added.js` holds places added later, one per line.
- `positions.json` holds where each place is: Google place id, then latitude, longitude, name and type (food, cafe, sight, park, shop, anime or station).
- `map.js` and `map.css` are the map. It loads the first time it is opened.
- `map.js`, `flat.js`, `near.js` or `viral.js` changed? Give the `?v=` in `index.html` a new value, so phones fetch the new files.
- `img/` holds the photos, and `img/t/` a 220 pixel square copy of each for lists and cards.
- `lib/` holds MapLibre GL JS 5.24.1 and Leaflet 1.9.4, unchanged, with their licenses.
- `near.js` reads the other places around from the street map's own tiles, for Nearby and the small dots. It needs no key and sends no position. When a place is tapped it also asks for that one place's hours, kind of food, website and phone from OpenStreetMap (public Overpass servers that welcome any project: ovp.dresel.systems, then overpass.private.coffee), and for a photo and a line of text from Wikimedia if the place links to one. Answers are kept until the page closes. Overpass servers have usage rules, so never load details for many places at once.
- `viral.js` holds places that went viral on social media, one per line, each with the post or article, and a list of areas for the links to TikTok and YouTube. They show only in Nearby on the map, and they are in no day. The links are plain: they carry an area's or a place's name and nothing about the visitor.
- `flat.js` draws a plain map with Leaflet in browsers that have no WebGL.

## Adding a place

Add one line to `added.js`. It then shows as a new idea in its area, in the Food or Places list and on the map.

```
{"area":"gin","kind":"food","name":"Name of the place","id":"Google place id","lat":35.67,"lng":139.76,"what":"What it is","know":"Hours and one thing to know."},
```

To put it in a day instead, add it to `days` in `index.html` and give it a line in `positions.json`.

Keep personal details out: no names of travellers, hotels, dates, flights or bookings.

## Credits

Street map: OpenFreeMap, © OpenMapTiles, data from OpenStreetMap. Pin positions: Overture Maps and © OpenStreetMap contributors. Photo credits are on the pages. Details of nearby places: © OpenStreetMap contributors, Wikidata, Wikipedia and Wikimedia Commons.
