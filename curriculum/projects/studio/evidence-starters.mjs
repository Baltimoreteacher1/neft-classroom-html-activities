/**
 * One tap-to-use sentence starter for each evidence prompt: [English, Spanish], in the prompt's own order.
 * A starter names what to write about and leaves every number and every reason blank, so it never gives away
 * a result. English and Spanish always have the same number of blanks (tools/project-studio-easy-finish.test.mjs).
 * Units 1 and 10 (discovery, synthesis) have no entry and keep the plain boxes.
 */
export const EVIDENCE_STARTERS = {
  "pre-unit-a": [
    ["I made groups of ___. The last group has ___ people because ___.", "Hice grupos de ___. El último grupo tiene ___ personas porque ___."],
    ["I can write ___ ÷ ___ as ___ ÷ ___. The quotient stays the same because ___.", "Puedo escribir ___ ÷ ___ como ___ ÷ ___. El cociente queda igual porque ___."],
    ["Each piece is ___ long, so ___ pieces fit. I can use the leftover for ___.", "Cada pieza mide ___, así que caben ___ piezas. Puedo usar lo que sobra para ___."],
  ],
  "unit-1-a": [
    ["I need ___ tables because ___ guests sit in groups of ___.", "Necesito ___ mesas porque ___ invitados se sientan en grupos de ___."],
    ["I can buy ___ complete packs. They cost ___, and ___ is left.", "Puedo comprar ___ paquetes completos. Cuestan ___ y quedan ___."],
    ["I cut ___ of ribbon into pieces that are ___ long. I get ___ pieces.", "Corté ___ de cinta en piezas de ___ de largo. Obtengo ___ piezas."],
  ],
  "unit-1-b": [
    ["I need ___ bins. The last bin is not full, but it still counts because ___.", "Necesito ___ cajas. La última caja no está llena, pero también cuenta porque ___."],
    ["My budget is ___. Full sensor packs cost ___, so I have ___ left.", "Mi presupuesto es ___. Los paquetes completos de sensores cuestan ___, así que me quedan ___."],
    ["___ wire pieces fit. What remains is ___, which means ___.", "Caben ___ piezas de cable. Lo que sobra es ___, y eso significa ___."],
  ],
  "unit-1-c": [
    ["I need ___ pods for ___ crew members. The last pod holds ___.", "Necesito ___ cápsulas para ___ tripulantes. La última cápsula lleva ___."],
    ["___ ÷ ___ = ___. I check it with ___ × ___ = ___.", "___ ÷ ___ = ___. Lo compruebo con ___ × ___ = ___."],
    ["Each tether is ___ long, so I can cut ___. The leftover means ___.", "Cada cuerda mide ___, así que puedo cortar ___. Lo que sobra significa ___."],
  ],
  "unit-2-a": [
    ["My question is: ___? The answers will be different because ___.", "Mi pregunta es: ¿___? Las respuestas serán diferentes porque ___."],
    ["My display shows ___ in ___. The center is ___ and the spread is ___.", "Mi gráfica muestra ___ en ___. El centro es ___ y la dispersión es ___."],
    ["My sample can describe ___. It cannot describe ___ because ___.", "Mi muestra puede describir a ___. No puede describir a ___ porque ___."],
  ],
  "unit-2-b": [
    ["My question about the temperatures is: ___? The answers vary because ___.", "Mi pregunta sobre las temperaturas es: ¿___? Las respuestas varían porque ___."],
    ["I chose a ___ because it shows ___, which helps answer my question.", "Elegí ___ porque muestra ___, y eso ayuda a contestar mi pregunta."],
    ["This sample has only ___ values. It cannot predict ___ because ___.", "Esta muestra tiene solo ___ valores. No puede predecir ___ porque ___."],
  ],
  "unit-3-a": [
    ["My number line shows that ___ goes with ___ because ___.", "Mi recta numérica muestra que ___ va con ___ porque ___."],
    ["The ratio of fruit to yogurt is ___. The ratio of fruit to the whole batch is ___. They are different because ___.", "La razón de fruta a yogur es ___. La razón de fruta a toda la tanda es ___. Son diferentes porque ___."],
    ["___ and ___ are equivalent ratios because ___. The better price is Offer ___ because ___.", "___ y ___ son razones equivalentes porque ___. El mejor precio es la Oferta ___ porque ___."],
  ],
  "unit-3-b": [
    ["In my ratio, ___ counts ___ and ___ counts ___.", "En mi razón, ___ cuenta ___ y ___ cuenta ___."],
    ["I multiplied both parts by ___. The new ratio is ___.", "Multipliqué las dos partes por ___. La nueva razón es ___."],
    ["Player ___ has more points per game: ___. This is not a promise about the next game because ___.", "El jugador ___ tiene más puntos por juego: ___. No es una promesa sobre el próximo juego porque ___."],
  ],
  "unit-4-a": [
    ["My picture shows ___% shaded. That part means ___.", "Mi dibujo muestra ___% sombreado. Esa parte significa ___."],
    ["The price starts at ___. After the discount it is ___. Tax comes next because ___.", "El precio empieza en ___. Después del descuento es ___. El impuesto va después porque ___."],
    ["The discount is ___%, which is the decimal ___ and the fraction ___.", "El descuento es ___%, que es el decimal ___ y la fracción ___."],
  ],
  "unit-4-b": [
    ["The whole bar is ___. The discount part is ___ and the part left is ___.", "La barra completa es ___. La parte del descuento es ___ y la parte que queda es ___."],
    ["Tax uses the sale price because ___. The sale price is ___.", "El impuesto usa el precio rebajado porque ___. El precio rebajado es ___."],
    ["This design costs ___ and another costs ___. I think ___ is more useful because ___.", "Este diseño cuesta ___ y otro cuesta ___. Creo que ___ es más útil porque ___."],
  ],
  "unit-5-a": [
    ["I split the floor into a rectangle with area ___ and a triangle with area ___.", "Dividí el piso en un rectángulo de área ___ y un triángulo de área ___."],
    ["Another way to find the area is ___. I got ___, so ___.", "Otra manera de hallar el área es ___. Obtuve ___, así que ___."],
    ["The floor is measured in ___ units. The box volume is measured in ___ units because ___.", "El piso se mide en unidades ___. El volumen de la caja se mide en unidades ___ porque ___."],
  ],
  "unit-5-b": [
    ["The base is ___ and the height is ___. They are perpendicular because ___.", "La base es ___ y la altura es ___. Son perpendiculares porque ___."],
    ["The net area is ___. The volume is ___. The net tells me ___.", "El área del desarrollo plano es ___. El volumen es ___. El desarrollo plano me dice ___."],
    ["The flooring price includes ___. It does not include ___.", "El precio del piso incluye ___. No incluye ___."],
  ],
  "unit-6-a": [
    ["The variable is ___, the coefficient is ___ and the constant is ___. The operations are ___.", "La variable es ___, el coeficiente es ___ y la constante es ___. Las operaciones son ___."],
    ["In words, my rule says ___. In symbols, it is ___. The exponent tells me to ___.", "En palabras, mi regla dice ___. En símbolos, es ___. El exponente me dice que ___."],
    ["___ and ___ are equivalent for every x because I multiplied ___ by each part.", "___ y ___ son equivalentes para toda x porque multipliqué ___ por cada parte."],
  ],
  "unit-6-b": [
    ["I added ___ and ___. The part with x is ___ and the plain number is ___.", "Sumé ___ y ___. La parte con x es ___ y el número solo es ___."],
    ["One way to find the bundle total is ___. Another way is ___. Both give ___.", "Una manera de hallar el total del paquete es ___. Otra manera es ___. Las dos dan ___."],
    ["In my app, x means ___. The plain number means ___.", "En mi app, x significa ___. El número solo significa ___."],
  ],
  "unit-7-a": [
    ["Point A is at ___ in Quadrant ___. Point B is at ___ in Quadrant ___.", "El punto A está en ___ en el cuadrante ___. El punto B está en ___ en el cuadrante ___."],
    ["The points are ___ and ___ units from the axis. The distance between them is ___ because ___.", "Los puntos están a ___ y ___ unidades del eje. La distancia entre ellos es ___ porque ___."],
    ["The coordinate ___ is negative, but its distance from zero is ___ because ___.", "La coordenada ___ es negativa, pero su distancia al cero es ___ porque ___."],
  ],
  "unit-7-b": [
    ["A negative coordinate means ___. A positive coordinate means ___.", "Una coordenada negativa significa ___. Una coordenada positiva significa ___."],
    ["My route goes from ___ to ___. The depth stays at ___, so the route is horizontal.", "Mi ruta va de ___ a ___. La profundidad queda en ___, así que la ruta es horizontal."],
    ["The opposite of ___ is ___. Both are ___ units from zero because ___.", "El opuesto de ___ es ___. Los dos están a ___ unidades del cero porque ___."],
  ],
  "unit-8-a": [
    ["In my story, x is ___. The first equation tells that ___. The second equation tells that ___.", "En mi historia, x es ___. La primera ecuación cuenta que ___. La segunda ecuación cuenta que ___."],
    ["I used ___ to undo ___, so x = ___. I put it back in and got ___.", "Usé ___ para deshacer ___, así que x = ___. Lo puse en la ecuación y obtuve ___."],
    ["My number line starts at ___ and goes ___. The circle is ___ because ___.", "Mi recta numérica empieza en ___ y va hacia ___. El círculo es ___ porque ___."],
  ],
  "unit-8-b": [
    ["The unknown is ___. It is measured in ___.", "Lo desconocido es ___. Se mide en ___."],
    ["I used ___ to undo ___. That gives x = ___.", "Usé ___ para deshacer ___. Eso da x = ___."],
    ["“At least” includes ___ because ___.", "“Por lo menos” incluye ___ porque ___."],
  ],
  "unit-8-c": [
    ["Both locks use the secret ___. It works in ___ and in ___.", "Los dos candados usan el secreto ___. Funciona en ___ y en ___."],
    ["To open a lock, I used ___ to undo ___. I checked by ___.", "Para abrir un candado, usé ___ para deshacer ___. Lo comprobé con ___."],
    ["The gate opens for ___, ___ and more numbers. An equation is different because ___.", "La puerta se abre con ___, ___ y más números. Una ecuación es diferente porque ___."],
  ],
  "unit-9-a": [
    ["The independent variable is ___, measured in ___. The dependent variable is ___, measured in ___.", "La variable independiente es ___, medida en ___. La variable dependiente es ___, medida en ___."],
    ["When x is ___, y is ___. I can see this in the table, the graph and the equation because ___.", "Cuando x es ___, y es ___. Lo veo en la tabla, la gráfica y la ecuación porque ___."],
    ["It starts at ___ and grows by ___ each time. In real life, ___ could change.", "Empieza en ___ y crece ___ cada vez. En la vida real, ___ podría cambiar."],
  ],
  "unit-9-b": [
    ["The fixed fee is ___. Each unit of usage costs ___.", "La tarifa fija es ___. Cada unidad de uso cuesta ___."],
    ["Four points on my graph are ___, ___, ___ and ___. At zero usage, the cost is ___.", "Cuatro puntos de mi gráfica son ___, ___, ___ y ___. Con uso cero, el costo es ___."],
    ["For ___ units, one plan costs ___ and the other costs ___. I used the same amount because ___.", "Para ___ unidades, un plan cuesta ___ y el otro cuesta ___. Usé la misma cantidad porque ___."],
  ],
  "unit-10-a": [
    ["My box has ___ faces. The matching pairs are ___.", "Mi caja tiene ___ caras. Las parejas iguales son ___."],
    ["One edge could be ___. Then the volume changes from ___ to ___.", "Una arista podría medir ___. Entonces el volumen cambia de ___ a ___."],
    ["One box holds ___ and another holds ___. Capacity is about ___, but material area is about ___.", "En una caja caben ___ y en otra caben ___. La capacidad trata de ___, pero el área del material trata de ___."],
  ],
  "unit-10-b": [
    ["My net has ___ faces. The missing face is ___.", "Mi desarrollo plano tiene ___ caras. La cara que falta es ___."],
    ["The model can hold ___. The water inside could be ___ because ___.", "En el modelo caben ___. El agua adentro podría ser ___ porque ___."],
    ["Surface area uses ___ units because ___. Volume uses ___ units because ___.", "El área de superficie usa unidades ___ porque ___. El volumen usa unidades ___ porque ___."],
  ],
  "unit-10-c": [
    ["First I multiplied ___ × ___ = ___. Then I multiplied ___ × ___ = ___.", "Primero multipliqué ___ × ___ = ___. Luego multipliqué ___ × ___ = ___."],
    ["The faces that match are ___. I know because ___.", "Las caras que son iguales son ___. Lo sé porque ___."],
    ["One design holds ___ and costs ___. Another holds ___ and costs ___.", "En un diseño caben ___ y cuesta ___. En otro caben ___ y cuesta ___."],
  ],
  "statistics-a": [
    ["My question is: ___? I expect different answers because ___.", "Mi pregunta es: ¿___? Espero respuestas diferentes porque ___."],
    ["The mean is ___, the median is ___ and the spread is ___. This tells me ___.", "La media es ___, la mediana es ___ y la dispersión es ___. Esto me dice ___."],
    ["I recommend ___. My two numbers are ___ and ___. One limit is ___.", "Recomiendo ___. Mis dos números son ___ y ___. Un límite es ___."],
  ],
  "statistics-b": [
    ["My question is: ___? I measure in ___, and I am asking about ___.", "Mi pregunta es: ¿___? Mido en ___ y pregunto sobre ___."],
    ["The shape is ___, the center is ___ and the spread is ___. This sample does not show ___.", "La forma es ___, el centro es ___ y la dispersión es ___. Esta muestra no enseña ___."],
    ["If the axis started at ___, the graph would look ___. A reader could think ___.", "Si el eje empezara en ___, la gráfica se vería ___. Un lector podría pensar que ___."],
  ],
  "world-architect": [
    ["My prism is a simple model of ___. The real building is different because ___.", "Mi prisma es un modelo sencillo de ___. El edificio real es diferente porque ___."],
    ["The dimensions are ___, ___ and ___. The net shows ___, and the volume is ___.", "Las dimensiones son ___, ___ y ___. El desarrollo plano muestra ___, y el volumen es ___."],
    ["My model leaves out ___. That matters because ___.", "Mi modelo no incluye ___. Eso importa porque ___."],
  ],
  "statistics-life": [
    ["These ___ values are practice data. They measure ___.", "Estos ___ valores son datos de práctica. Miden ___."],
    ["The values vary because ___. The mean is ___, but the median is ___ because ___.", "Los valores varían porque ___. La media es ___, pero la mediana es ___ porque ___."],
    ["Someone could say the average is always ___. My display shows ___, so ___.", "Alguien podría decir que el promedio siempre es ___. Mi gráfica muestra ___, así que ___."],
  ],
};
