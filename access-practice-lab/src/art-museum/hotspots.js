// Look Closer hotspots: where each vocabulary word of an artwork sits in its 400x300 drawing.
// Each entry is [x, y, word]; the word must be one of the artwork's own vocabulary words (checked in
// tools/art-museum.test.mjs). The overlay is a set of buttons beside the picture, never inside it.
export const HOTSPOTS = Object.freeze({
  "k-collage": [[40,170,"blue"],[330,250,"red"],[303,73,"star"],[105,150,"leaf"],[262,121,"circle"]],
  "k-farm": [[115,170,"barn"],[270,200,"cow"],[330,60,"sun"],[60,262,"flower"],[200,170,"hill"]],
  "k-cave": [[110,150,"horse"],[270,190,"deer"],[345,60,"hand"],[30,30,"rock"],[160,220,"brown"]],
  "k-mosaic": [[204,152,"turtle"],[60,60,"square"],[50,250,"water"],[146,128,"green"],[350,250,"tile"]],
  "g1-garden": [[200,245,"pond"],[200,160,"flowers"],[60,170,"grass"],[200,50,"sky"],[330,120,"summer"]],
  "g1-winter": [[199,161,"snow"],[85,140,"house"],[206,224,"skate"],[70,55,"night"],[330,40,"winter"]],
  "g1-quilt": [[210,150,"pattern"],[30,62,"triangle"],[147,150,"square"],[350,260,"cloth"],[93,62,"diamond"]],
  "g1-dots": [[60,60,"dots"],[200,172,"boat"],[200,109,"sail"],[320,60,"sun"],[200,250,"water"]],
  "g23-wave": [[119,131,"wave"],[170,93,"foam"],[300,170,"mountain"],[140,250,"boat"],[211,141,"curl"]],
  "g23-cubist": [[82,204,"building"],[58,146,"window"],[200,100,"angle"],[180,190,"overlap"],[320,60,"city"]],
  "g23-harvest": [[125,181,"farmworker"],[71,214,"corn"],[143,245,"basket"],[350,220,"harvest"],[201,270,"field"]],
  "g23-castle": [[205,180,"castle"],[320,200,"ladder"],[110,264,"stone"],[200,30,"border"],[110,201,"worker"]],
  "g35-harbor": [[260,190,"reflection"],[200,60,"sunset"],[100,100,"brushstroke"],[200,230,"harbor"],[70,185,"foreground"]],
  "g35-train": [[250,60,"diagonal"],[200,170,"repeat"],[330,95,"motion"],[60,200,"streak"],[280,170,"machine"]],
  "g35-egypt": [[200,260,"river"],[200,145,"register"],[70,190,"profile"],[330,200,"reeds"],[200,70,"sail"]],
  "g35-deco": [[200,182,"skyscraper"],[200,119,"symmetry"],[90,100,"rays"],[255,230,"steps"],[200,40,"modern"]],
  "g68-grid": [[205,178,"balance"],[270,30,"asymmetry"],[350,255,"primary colors"],[150,147,"grid"],[70,55,"rectangle"]],
  "g68-swirl": [[150,50,"swirling"],[300,90,"exaggerate"],[60,110,"mood"],[350,160,"tension"],[285,195,"isolated"]],
  "g68-mural": [[200,215,"community"],[123,211,"labor"],[285,50,"public"],[60,200,"collective"],[157,159,"beam"]],
  "g68-surreal": [[200,100,"dreamlike"],[150,150,"impossible"],[320,160,"symbol"],[250,250,"shadow"],[100,270,"desert"]],
});
