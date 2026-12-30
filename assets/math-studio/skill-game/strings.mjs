/* Every word the game says, English and Spanish, and text helpers. */
const S={
	games:["Pick a game","Elige un juego"],
	same:["Each game uses the questions from this lesson.","Cada juego usa las preguntas de esta lección."],
	flight:["Flight","Vuelo"],
	flightHow:["Steer into the ring with the right answer.","Dirige la nave al aro con la respuesta correcta."],
	duel:["Showdown","Duelo"],
	duelHow:["Pick a move, answer, and power down {rival}.","Elige una jugada, responde y deja sin energía a {rival}."],
	build:["Build","Construye"],
	buildHow:["Each right answer adds a piece: {thing}.","Cada respuesta correcta suma una pieza: {thing}."],
	best:["Best: {n} of 3 stars","Mejor: {n} de 3 estrellas"],
	notYet:["Not played yet","Aún sin jugar"],
	sound:["Sound","Sonido"],calm:["Calm motion","Menos movimiento"],
	speed:["Speed run in Flight","Vuelo con reloj"],
	on:["on","sí"],off:["off","no"],
	back:["Games","Juegos"],leave:["Close games","Cerrar juegos"],
	progress:["Question {n} of {t}","Pregunta {n} de {t}"],
	returned:["This one is back for another try","Esta pregunta vuelve para otro intento"],
	answers:["Answers","Respuestas"],
	triedTag:["already tried","ya la probaste"],removedTag:["removed","quitada"],
	bigger:["Bigger picture","Imagen más grande"],smaller:["Close picture","Cerrar imagen"],
	right:["Right","Correcto"],notThis:["Not {a}","No es {a}"],
	retry:["Try again","Intenta otra vez"],next:["Next","Siguiente"],finish:["See the finish","Ver el final"],
	comesBack:["You will see this one again later.","Verás esta pregunta otra vez más tarde."],
	move:["Your move","Tu jugada"],
	steady:["Steady","Segura"],steadyHow:["Hits for 1. A miss gives back 1","Quita 1. Si fallas, devuelve 1"],
	charge:["Big charge","Gran carga"],chargeHow:["Hits for 2. A miss gives back 2","Quita 2. Si fallas, devuelve 2"],
	meter:["Special: {n} of 2","Especial: {n} de 2"],
	use:["Use {s}","Usa {s}"],ready:["{s} is on","{s} activo"],
	pickSpecial:["You earned a special. Pick one:","Ganaste un especial. Elige uno:"],
	shield:["Shield","Escudo"],shieldHow:["A miss gives nothing back","Si fallas, no devuelve nada"],
	double:["Double","Doble"],doubleHow:["Your hit counts twice","Tu golpe vale el doble"],
	reveal:["Reveal","Pista"],revealHow:["Removes one wrong answer","Quita una respuesta incorrecta"],
	noHint:["Only two are left. Save it","Solo quedan dos. Guárdala"],
	power:["{rival}: {n} of {t} power","{rival}: {n} de {t} de energía"],
	hitLine:["{rival} loses {n} power.","{rival} pierde {n} de energía."],
	backLine:["{rival} gets {n} power back.","{rival} recupera {n} de energía."],
	shieldLine:["Your shield held. {rival} gets nothing back.","Tu escudo aguantó. {rival} no recupera nada."],
	piece:["Piece {n} of {t} is in place.","La pieza {n} de {t} está en su lugar."],
	light:["You added a string of lights.","Agregaste una guirnalda de luces."],
	endFlight:["You reached the end of the route","Llegaste al final de la ruta"],
	endDuel:["{rival} is out of power and wants to be friends","{rival} se quedó sin energía y quiere ser tu amigo"],
	endGrand:["Full power finish. {rival} wants to be friends","Final con toda la energía. {rival} quiere ser tu amigo"],
	endBuild:["Finished: {thing}","Terminado: {thing}"],
	stars:["{n} of 3 stars","{n} de 3 estrellas"],
	firsts:["{n} of {t} right on the first try","{n} de {t} correctas al primer intento"],
	fixed:["{n} fixed when they came back","{n} corregidas cuando volvieron"],
	time:["Your time: {n}","Tu tiempo: {n}"],bestTime:["Best time: {n}","Mejor tiempo: {n}"],
	look:["Look at these again","Mira estas otra vez"],
	again:["Play again","Jugar otra vez"],other:["Try another game","Probar otro juego"],
	stop:["Stop this game?","¿Dejar este juego?"],
	stopNote:["Your best stars are saved. This run is not.","Tus mejores estrellas están guardadas. Esta partida no."],
	keep:["Keep playing","Seguir jugando"],stopYes:["Stop","Dejar"],
	clock:["Time","Tiempo"],
};

export const pick=(pair,lang)=>pair[lang==="es"?1:0];
export const tr=(lang,key,vars={})=>
	pick(S[key],lang).replace(/\{(\w+)\}/g,(_,name)=>String(vars[name]??""));
export const STRING_PAIRS=S;

/** Lesson text in the page language; Spanish is only stored when it differs. */
export const say=(obj,key,lang)=>String((lang==="es"&&obj[`${key}Es`])||obj[key]||"");

export const esc=(s)=>
	String(s).replace(/[&<>"]/g,(c)=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"})[c]);

/** Real minus signs and stacked fractions. `hw-frac` tells the page's own fraction script this one is done. */
export const minus=(s)=>String(s).replace(/(^|[\s(=<>,:+×÷|])-(?=[\d.a-z(])/g,"$1−");
export const mathHtml=(s)=>
	esc(minus(s)).replace(
		/(^|[^\w/.])(\d{1,4})\/(\d{1,4})(?!(?!s\b)[\w/])/g,
		'$1<span class="hw-frac sg-frac"><span class="hw-frac-num">$2</span><span class="hw-frac-slash">/</span><span class="hw-frac-den">$3</span></span>',
	);

export const clockText=(sec)=>`${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, "0")}`;
