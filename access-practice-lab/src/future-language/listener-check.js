// In each mini-scene, both messages make sense. Only one gives this listener what they asked for.
import { html, icon, toHtml } from "../util.js";

function scene(request, useful, other, understood, stillMissing) {
  return { request, useful, other, understood, stillMissing };
}

const SCENES = {
  K: {
    Inform: scene(
      ["I lost my mitten. Where is it?", "Perdí mi manopla. ¿Dónde está?"],
      ["It is under the chair.", "Está debajo de la silla."], ["It is red and soft.", "Es roja y suave."],
      ["Under the chair! I know where to look.", "¡Debajo de la silla! Ya sé dónde buscar."],
      ["Red and soft. That's my mitten! Where should I look?", "Roja y suave. ¡Es mi manopla! ¿Dónde la busco?"]),
    Explain: scene(
      ["My paper boat moved. What made it go?", "Mi barco de papel se movió. ¿Qué lo movió?"],
      ["I blew on the sail.", "Soplé la vela."], ["It went across the tub.", "Cruzó la tina."],
      ["Your puff of air pushed my boat!", "¡Tu soplido empujó mi barco!"],
      ["I saw it cross. What pushed it?", "Lo vi cruzar. ¿Qué lo empujó?"]),
    Narrate: scene(
      ["I saw the egg crack. What happened next?", "Vi que el huevo se rompió. ¿Qué pasó después?"],
      ["A chick peeked out.", "Se asomó un pollito."], ["The egg was small.", "El huevo era pequeño."],
      ["First a crack, then a little beak!", "¡Primero una grieta y luego un piquito!"],
      ["I can picture the egg. What came out?", "Me imagino el huevo. ¿Qué salió?"]),
    Argue: scene(
      ["Our puppy needs a nap. Which spot would you pick?", "Nuestro perrito necesita dormir. ¿Qué lugar elegirías?"],
      ["The rug. It's soft.", "La alfombra. Es suave."], ["The rug. It's blue.", "La alfombra. Es azul."],
      ["Soft sounds cozy for a nap.", "Qué cómodo dormir en algo suave."],
      ["I see the blue rug. How will it help him rest?", "Veo la alfombra azul. ¿Cómo le ayudará a descansar?"]),
  },
  1: {
    Explain: scene(
      ["How did the little car get to the bottom?", "¿Cómo llegó abajo el carrito?"],
      ["The ramp tipped, so the car rolled down.", "La rampa se inclinó y por eso bajó el carrito."],
      ["The little car has four black wheels.", "El carrito tiene cuatro ruedas negras."],
      ["Oh! Raising one end made the car roll.", "¡Ah! Al levantar un extremo, el carrito empezó a rodar."],
      ["I see the wheels. What made them start rolling?", "Veo las ruedas. ¿Qué hizo que empezaran a rodar?"]),
    Inform: scene(
      ["I want to draw your bug. How many legs do I draw?", "Quiero dibujar tu insecto. ¿Cuántas patas dibujo?"],
      ["Draw six legs, three on each side.", "Dibuja seis patas, tres a cada lado."],
      ["Draw a tiny bug on a big leaf.", "Dibuja un insecto pequeño en una hoja grande."],
      ["Three here and three there. I can draw them now.", "Tres aquí y tres allá. Ya puedo dibujarlas."],
      ["I drew the leaf. How many legs does my bug need?", "Ya dibujé la hoja. ¿Cuántas patas le pongo al insecto?"]),
    Narrate: scene(
      ["The bell rang during our play. What did Jo do next?", "Sonó la campana durante nuestra obra. ¿Qué hizo Jo después?"],
      ["Jo bowed and waved to the crowd.", "Jo hizo una reverencia y saludó al público."],
      ["Before the play, Jo made a paper crown.", "Antes de la obra, Jo hizo una corona de papel."],
      ["Now I can act out the ending!", "¡Ya puedo representar el final!"],
      ["I know how Jo got ready. What happened after the bell?", "Ya sé cómo se preparó Jo. ¿Qué pasó después de la campana?"]),
    Argue: scene(
      ["Our seedlings need labels that last. Which labels should we use?", "Las plantas necesitan etiquetas que duren. ¿Cuáles usamos?"],
      ["Use sticks. Paper tears when it gets wet.", "Usemos palitos. El papel mojado se rompe."],
      ["Use paper. We have some yellow sheets.", "Usemos papel. Tenemos hojas amarillas."],
      ["Good point. We'll still be able to read the sticks after we water.", "Es cierto. Podremos leer los palitos después de regar."],
      ["Yellow is easy to see. Will the paper hold up when we water?", "El amarillo se ve bien. ¿Resistirá el papel cuando reguemos?"]),
  },
  "2-3": {
    Inform: scene(
      ["I'm at the school gate. How do I find the book swap?", "Estoy en la entrada de la escuela. ¿Cómo llego al intercambio de libros?"],
      ["Walk past the office. Turn left at the mural.", "Pasa por la oficina. Gira a la izquierda en el mural."],
      ["Bring a book you would like to trade.", "Lleva un libro que quieras intercambiar."],
      ["Past the office, then left. I can follow those steps.", "Paso por la oficina y luego giro a la izquierda. Puedo seguir esos pasos."],
      ["My book is ready. Which way do I walk?", "Ya tengo mi libro. ¿Por dónde voy?"]),
    Explain: scene(
      ["Two ice cubes started the same size. Why is the sunny one smaller now?", "Los dos hielos eran del mismo tamaño. ¿Por qué el que está al sol es más pequeño ahora?"],
      ["The sun warmed the ice, so it melted faster.", "El sol calentó el hielo, así que se derritió más rápido."],
      ["The sunny ice cube is about as small as a grape.", "El hielo que está al sol ya es del tamaño de una uva."],
      ["So the extra warmth changed how fast the ice melted.", "Entonces, el calor hizo que ese hielo se derritiera más rápido."],
      ["That helps me picture its size. Why did it shrink faster?", "Eso me ayuda a imaginar el tamaño. ¿Por qué se derritió más rápido?"]),
    Narrate: scene(
      ["The trail of crumbs stopped at a cupboard. What did the detective do?", "El rastro de migas terminaba frente a una alacena. ¿Qué hizo la detective?"],
      ["She opened the door and found a mouse with a cracker.", "Abrió la puerta y encontró un ratón con una galleta."],
      ["She wore a red coat with two very deep pockets.", "Llevaba un abrigo rojo con dos bolsillos muy hondos."],
      ["The crumbs led her to the mouse. I see how she solved it.", "Las migas la guiaron hasta el ratón. Ya sé cómo resolvió el caso."],
      ["I can picture her coat. What did she find behind the door?", "Puedo imaginar su abrigo. ¿Qué encontró detrás de la puerta?"]),
    Argue: scene(
      ["We share one box of markers. What would help everyone get a turn?", "Compartimos una caja de marcadores. ¿Cómo podemos asegurarnos de que todos tengan un turno?"],
      ["Pass the box after each drawing so every table gets it.", "Pasemos la caja después de cada dibujo para que llegue a todas las mesas."],
      ["Keep the markers by the window so we can see the colors.", "Dejemos los marcadores junto a la ventana para ver bien los colores."],
      ["Passing the box gives each table a chance to draw.", "Si pasamos la caja, cada mesa podrá dibujar."],
      ["I can see the colors there. How will each table get a turn?", "Desde ahí se ven los colores. ¿Cómo tendrá su turno cada mesa?"]),
  },
  "3-5": {
    Explain: scene(
      ["Two paper spinners fell from the same height. Why did the wide one land later?", "Soltamos dos hélices de papel desde la misma altura. ¿Por qué la más ancha tardó más en caer?"],
      ["Its wide blades met more air resistance, which slowed its fall.", "Sus aspas anchas encontraron más resistencia del aire, lo que retrasó su caída."],
      ["The wide spinner took three seconds to reach the floor.", "La hélice ancha tardó tres segundos en llegar al suelo."],
      ["Now I understand what the air did to the wider blades.", "Ahora entiendo cómo actuó el aire sobre las aspas más anchas."],
      ["Three seconds tells me how long. What slowed the spinner down?", "Tres segundos me dice cuánto tardó. ¿Qué hizo que cayera más despacio?"]),
    Inform: scene(
      ["My group is doing the shadow test tomorrow. What must we mark before lunch?", "Mi grupo hará la prueba de las sombras mañana. ¿Qué debemos marcar antes del almuerzo?"],
      ["Mark the tip of the pole's shadow and write the time next to it.", "Marquen la punta de la sombra del poste y anoten la hora al lado."],
      ["The pole's shadow will look different after lunch.", "La sombra del poste se verá diferente después del almuerzo."],
      ["We'll have a spot and a time to compare with the afternoon mark.", "Tendremos un punto y una hora para compararlos con la marca de la tarde."],
      ["I know to expect a change. Where exactly do I put my mark?", "Sé que habrá un cambio. ¿Dónde exactamente pongo la marca?"]),
    Narrate: scene(
      ["I'm drawing the next panel. Show me the moment the goalie realized the ball was missing.", "Voy a dibujar la siguiente viñeta. Muéstrame el momento en que la portera se dio cuenta de que faltaba la pelota."],
      ["Her glove closed on empty grass. She spun toward the net.", "Cerró el guante sobre el pasto vacío y se volvió hacia la portería."],
      ["At the final whistle, the goalie shook hands with both teams.", "Al oír el silbato final, la portera les dio la mano a los dos equipos."],
      ["I can draw her empty glove and her head turning.", "Puedo dibujar el guante vacío y cómo gira la cabeza."],
      ["That's a scene for later. What could I draw at the instant she noticed?", "Esa escena viene después. ¿Qué dibujo en el instante en que se da cuenta?"]),
    Argue: scene(
      ["We can buy one class cart. Which one will carry our heaviest books?", "Podemos comprar un solo carrito para la clase. ¿Cuál aguantará nuestros libros más pesados?"],
      ["Choose Oak. In our test it held all ten books without bending.", "Elijamos Oak. En la prueba sostuvo los diez libros sin doblarse."],
      ["Choose Pine. It comes in the same colors as our classroom.", "Elijamos Pine. Tiene los mismos colores que nuestro salón."],
      ["The ten-book test gives me a reason to trust Oak with the load.", "La prueba con diez libros me convence de que Oak aguantará el peso."],
      ["The colors would match. What do we know about the weight it can hold?", "Los colores combinan. ¿Qué sabemos sobre el peso que soporta?"]),
  },
  "6-8": {
    Explain: scene(
      ["Both trays got the same rain. Why did less water run off the planted tray?", "Las dos bandejas recibieron la misma lluvia. ¿Por qué escurrió menos agua de la bandeja con plantas?"],
      ["The stems slowed the flow, giving water more time to soak into the soil.", "Los tallos frenaron la corriente, lo que dio al agua más tiempo para infiltrarse en el suelo."],
      ["We collected 40 milliliters less runoff beneath the planted tray.", "Recogimos 40 mililitros menos de agua de escorrentía bajo la bandeja con plantas."],
      ["I can follow the link from stems to slower flow to water entering the soil.", "Entiendo la relación entre los tallos, la corriente más lenta y el agua que entra al suelo."],
      ["The measurement shows the difference. What process could account for it?", "La medida muestra la diferencia. ¿Qué proceso podría explicarla?"]),
    Inform: scene(
      ["I'm editing the caption. What exactly does the dotted line on this map show?", "Estoy editando el pie de imagen. ¿Qué indica exactamente la línea punteada del mapa?"],
      ["The dotted line marks the proposed bus route. The solid line shows today's route.", "La línea punteada marca la ruta de autobús propuesta. La línea continua muestra la ruta actual."],
      ["The buses serve three neighborhoods and stop outside our school.", "Los autobuses pasan por tres barrios y paran frente a nuestra escuela."],
      ["Now readers can tell which route they can actually ride today.", "Ahora los lectores pueden distinguir cuál es la ruta que funciona hoy."],
      ["That gives me background. Which route does the dotted line represent?", "Eso me da contexto. ¿Qué ruta representa la línea punteada?"]),
    Narrate: scene(
      ["Retell the missed bus from the driver's seat. What could the driver actually see?", "Cuenta la escena del autobús perdido desde el asiento de quien conduce. ¿Qué pudo ver desde allí?"],
      ["In the mirror I saw a red scarf at the corner, just as the doors shut.", "En el espejo vi una bufanda roja en la esquina, justo cuando se cerraban las puertas."],
      ["At the corner, the runner wondered whether her coach would forgive another late arrival.", "En la esquina, la corredora se preguntó si su entrenadora le perdonaría otro retraso."],
      ["The mirror keeps me in the driver's seat. I can picture that glimpse of red.", "El espejo me sitúa en el asiento de quien conduce. Puedo imaginar ese destello rojo."],
      ["That gives me the runner's private thoughts. What did the driver notice?", "Eso me cuenta lo que pensaba la corredora. ¿Qué notó quien conducía?"]),
    Argue: scene(
      ["A headline says our whole school favors later lunch. Only eight students answered. What can we publish?", "Un titular dice que toda la escuela quiere almorzar más tarde. Solo respondieron ocho estudiantes. ¿Qué podemos publicar?"],
      ["Six of the eight respondents favored later lunch. Ask more classes before claiming a schoolwide majority.", "Seis de las ocho personas encuestadas prefirieron almorzar más tarde. Consultemos a más clases antes de afirmar que hay una mayoría escolar."],
      ["Three quarters voted yes, so the school has clearly agreed on a later lunch.", "Tres cuartas partes votaron que sí, así que la escuela claramente acordó almorzar más tarde."],
      ["I can report the count and explain whose views are still missing.", "Puedo informar el resultado y explicar qué opiniones aún faltan."],
      ["Three quarters of whom? Readers need to know how many students actually answered.", "¿Tres cuartas partes de quiénes? El público necesita saber cuántos estudiantes respondieron."]),
  },
};

export function listenerScene(mission) {
  return SCENES[mission.gradeBand]?.[mission.keyLanguageUse];
}

export function listenerCheckHTML(I, mission) {
  const s = listenerScene(mission);
  if (!s) return "";
  const usefulFirst = [...mission.id].reduce((total, letter) => total + letter.charCodeAt(0), 0) % 2 === 0;
  return html`<details class="fl-listener">
    <summary>${icon("conversation")}${I.T("Try a listener check", "Prueba con otra persona")}</summary>
    <div class="fl-listener-body">
      <p class="fl-listener-invite">${I.T("Try a new scene. Which message answers the listener’s question?", "Prueba con otra escena. ¿Qué mensaje responde a la pregunta?")}</p>
      <blockquote>${I.T(...s.request)}</blockquote>
      <button type="button" class="fl-mini-btn" data-fl-speak="${s.request[0]} ${s[usefulFirst ? "useful" : "other"][0]} ${s[usefulFirst ? "other" : "useful"][0]}">${icon("volume")} ${I.T("Hear the question and messages in English", "Escuchar la pregunta y los mensajes en inglés")}</button>
      <div class="fl-listener-choices" role="group" aria-label="${I.S("Choose a message", "Elige un mensaje")}">
        ${(usefulFirst ? ["useful", "other"] : ["other", "useful"]).map((kind, index) => html`
          <button type="button" data-fl-listener-pick="${kind}" aria-pressed="false">
            <span aria-hidden="true" class="fl-listener-letter">${index === 0 ? "A" : "B"}</span>
            <span lang="en">${I.TARGET(...s[kind])}</span>
          </button>`)}
      </div>
      <div data-fl-listener-reply role="status"></div>
      <button class="fl-secondary-btn" type="button" data-fl-listener-revise data-fl-focus-draft hidden>${I.T("Back to my words", "Volver a mi respuesta")}</button>
    </div>
  </details>`;
}

export function chooseListenerMessage(button, I, mission) {
  const scene = listenerScene(mission);
  const panel = button.closest(".fl-listener");
  if (!scene || !panel) return;
  const understood = button.dataset.flListenerPick === "useful";
  for (const option of panel.querySelectorAll("[data-fl-listener-pick]")) {
    option.setAttribute("aria-pressed", String(option === button));
  }
  const cue = mission.rubric.languageFeatures[0]?.modelCue;
  const reply = understood ? scene.understood : scene.stillMissing;
  panel.querySelector("[data-fl-listener-reply]").innerHTML = toHtml(html`
    <div class="fl-listener-result">
      <strong>${I.T("Your listener says", "Quien escucha responde")}</strong>
      <p>“${I.T(...reply)}”</p>
      ${understood && cue
        ? html`<p class="fl-listener-tip"><strong>${I.T("In your mission", "En tu misión")}</strong> ${I.T(cue.en, cue.es)}</p>`
        : html`<p class="fl-listener-tip">${I.T("Try the other message. What changes for the listener?", "Prueba el otro mensaje. ¿Qué cambia para quien escucha?")}</p>`}
    </div>`);
  panel.querySelector("[data-fl-listener-revise]").hidden = !understood;
}
