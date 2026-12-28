/**
 * The words of the guided help, in English and Spanish. {n/d} is drawn as a stacked fraction.
 * Each step says one thing to do on the picture, then why it worked, then asks about what is on the screen.
 * Keys must match in both languages (tools/math-fluency-lab.test.mjs checks). Spanish awaits native review.
 */
const f = ({ n, d }) => `{${n}/${d}}`;
const n1 = (n, one, many) => `${n} ${n === 1 ? one : many}`;

export const COACH = {
  en: {
    stepOf: (i, n) => `Step ${i} of ${n}`,
    doNow: "Do this",
    did: "You did it!",
    show: "Show me",
    onward: "Next step",
    typeMine: "Type my answer",
    listTip: (x, y) =>
      `How many pieces? Count by ${x}s: ${x}, ${2 * x}, ${3 * x}… Count by ${y}s: ${y}, ${2 * y}, ${3 * y}… Use the first number that is in both lists.`,

    cutTitle: "Make the pieces the same size",
    cutIntro: (a, b) =>
      `You cannot count {1/${a.d}} pieces and {1/${b.d}} pieces together. They are different sizes.`,
    cutOne: (x, y) => `Tap + next to the ${f(x)} bar until its lines match the ${f(y)} bar.`,
    cutBoth: (x, y) => `Tap + next to the ${f(x)} bar and the ${f(y)} bar until their lines match.`,
    cutBack: (x) => `That is too many cuts. Tap − next to the ${f(x)} bar.`,
    cutSmaller:
      "The lines match, so that works. Now use fewer cuts: tap − until the lines still match with the biggest pieces.",
    cutDone: (d) =>
      `Every piece in both bars is now {1/${d}}. Cutting made more, smaller pieces. The colored amount did not change.`,
    askRename: (x, d) => `Look at the ${f(x)} bar. How many {1/${d}} pieces are colored now?`,
    hintRename: (x, k) => `Each colored piece was cut into ${k}. What is ${x.n} × ${k}?`,
    factRename: (x, n, d) => `${f(x)} = {${n}/${d}}. Same amount, new name.`,
    nextName: "Rename the other fraction",

    joinTitle: "Put the amounts together",
    same: (d) => `Both fractions use {1/${d}} pieces, so you can count them together.`,
    moveFirst: (x) => `Tap the colored part of the ${f(x)} bar to send it to the answer bar.`,
    moveNext: (x) => `Good. Now tap the colored part of the ${f(x)} bar.`,
    joined: (d) => `Both amounts are in one bar. Every piece is {1/${d}}.`,
    askAdd: (d) => `How many {1/${d}} pieces are in the answer bar?`,
    hintAdd: (x, y) => `Start at ${x} and count ${y} more.`,

    takeTitle: "Take away",
    takeFirst: (x) => `Start with ${f(x)}. Tap its colored part to send it to the answer bar.`,
    takeNext: (x) => `Now tap the colored part of the ${f(x)} bar to take that much away.`,
    taken: (y, d) => `The answer bar shows ${n1(y, "piece", "pieces")} of {1/${d}} taken away.`,
    askSub: (d) => `How many {1/${d}} pieces are left?`,
    hintSub: (x, y) => `You had ${x}. You took away ${y}. What is ${x} − ${y}?`,
    short: "You need to take away more than you have. The dashed part shows what is missing.",
    askShort: (d) => `How many {1/${d}} pieces are missing?`,
    hintShort: (x, y) => `You need ${y}. You have ${x}. What is ${y} − ${x}?`,
    factShort: (n) => `${n1(n, "piece", "pieces")} short.`,

    rowsTitle: (b) => `First, show ${f(b)}`,
    ofIntro: (a, b) =>
      `${f(a)} × ${f(b)} means ${f(a)} of ${f(b)}. Build ${f(b)} first, then take part of it.`,
    rowsDo: (n) =>
      `Drag the round handle on the left side down until ${n1(n, "row is", "rows are")} gold.`,
    rowsNow: (have, need) => `You have ${n1(have, "gold row", "gold rows")}. You need ${need}.`,
    rowsDone: (b) => `The gold rows are ${f(b)} of one whole.`,
    colsTitle: (a) => `Now take ${f(a)} of it`,
    colsDo: (n) =>
      `Drag the round handle on top across until ${n1(n, "column is", "columns are")} shaded.`,
    colsNow: (have, need) =>
      `You have ${n1(have, "column", "columns")}. You need ${need}. Keep the gold rows as they are.`,
    colsDone: (a, b) => `The dark part is ${f(a)} of ${f(b)}.`,
    askDark: "How many small pieces are dark?",
    hintDark: (c, r) =>
      `The dark part has ${n1(c, "column", "columns")} and ${n1(r, "row", "rows")}. What is ${c} × ${r}?`,
    factDark: (n) => `${n1(n, "dark piece", "dark pieces")}.`,
    wholeTitle: "Count one whole",
    wholeIntro: "To name a piece, you need to know how many make one whole square.",
    askTotal: "How many small pieces are in one whole square?",
    hintTotal: (c, r) => `One whole square has ${c} columns and ${r} rows. What is ${c} × ${r}?`,
    factTotal: (over, total) => `${over} dark out of ${total} is {${over}/${total}}.`,

    groupTitle: (b) => `Count the groups of ${f(b)}`,
    groupIntro: (a, b) => `${f(a)} ÷ ${f(b)} asks: how many groups of ${f(b)} fit in ${f(a)}?`,
    mark: (b) =>
      `Tap “Mark a group”. Each tap marks one ${f(b)}. Keep going until no more full groups fit.`,
    markMore: (n) => `${n1(n, "group", "groups")} marked. Tap “Mark a group” again.`,
    markPart:
      "There is not room for another full group. Tap “Mark a group” once more to compare what is left with a full group.",
    marked: "Every full group is marked.",
    markNone: (b, a) => `${f(b)} is more than ${f(a)}, so not even one full group fits. Tap “Mark a group” to compare them.`,
    noneFull: "No full group fits here.",
    askGroups: (b) => `How many full groups of ${f(b)} did you mark?`,
    hintGroups: "Count the groups you marked, one at a time. Do not count the dashed box.",
    factGroups: (n) => `${n1(n, "full group", "full groups")}.`,
    leftTitle: "Name the part that is left",
    leftIntro: (n) =>
      `${n1(n, "small piece is", "small pieces are")} left over. The dashed box shows the size of one full group.`,
    askLeft: "How many small pieces make one full group?",
    hintLeft: (b, d) => `One group is ${f(b)}. How many {1/${d}} pieces is that?`,
    factLeft: (n, y) => `What is left is {${n}/${y}} of a group.`,

    eRename: (a, an, b, bn, d) =>
      `Make the pieces the same size: ${[a.d !== d && `${f(a)} = {${an}/${d}}`, b.d !== d && `${f(b)} = {${bn}/${d}}`].filter(Boolean).join(" and ")}.`,
    eSame: (d) => `Both fractions already use {1/${d}} pieces.`,
    eAdd: (x, y, n) => `Count all the pieces: ${x} + ${y} = ${n}.`,
    eSub: (x, y, n) => `Take away: ${x} − ${y} = ${n}.`,
    ePiece: (raw) => `Each piece is still {1/${raw.d}}, so the bottom number stays ${raw.d}. The answer is ${f(raw)}.`,
    eOf: (a, b) => `${f(a)} × ${f(b)} means ${f(a)} of ${f(b)}.`,
    eTop: (a, b, raw) =>
      `Multiply the top numbers to count the dark pieces: ${a.n} × ${b.n} = ${raw.n}.`,
    eBottom: (a, b, raw) =>
      `Multiply the bottom numbers to count one whole: ${a.d} × ${b.d} = ${raw.d}. The answer is ${f(raw)}.`,
    eFit: (an, bn, d, m) =>
      `Count how many groups of {${bn}/${d}} fit in {${an}/${d}}: ${an} ÷ ${bn} = ${m}.`,
    eMeans: (a, b, m) => `So ${f(a)} ÷ ${f(b)} = ${m}.`,
    eBelow: (a, b, short, m) =>
      `${f(b)} is more than ${f(a)}. You are ${n1(short, "piece", "pieces")} short, so the answer is less than 0: ${m}.`,

    batchTitle: "Build the groups",
    batchDo: (name, have, need) =>
      `Tap “Add a batch” until ${name} shows ${need}. Now it shows ${have}.`,
    batchBack: (name, need) => `That is past ${need}. Tap “Take one away”.`,
    batchDone: (name, need) => `Now you have ${need} for ${name}.`,
    askBatches: "How many batches did you build?",
  },
  es: {
    stepOf: (i, n) => `Paso ${i} de ${n}`,
    doNow: "Haz esto",
    did: "¡Lo lograste!",
    show: "Muéstrame",
    onward: "Siguiente paso",
    typeMine: "Escribir mi respuesta",
    listTip: (x, y) =>
      `¿Cuántas partes? Cuenta de ${x} en ${x}: ${x}, ${2 * x}, ${3 * x}… Cuenta de ${y} en ${y}: ${y}, ${2 * y}, ${3 * y}… Usa el primer número que está en las dos listas.`,

    cutTitle: "Haz partes del mismo tamaño",
    cutIntro: (a, b) =>
      `No puedes contar juntas las partes de {1/${a.d}} y las de {1/${b.d}}. Tienen tamaños diferentes.`,
    cutOne: (x, y) =>
      `Toca + junto a la barra de ${f(x)} hasta que sus líneas coincidan con las de la barra de ${f(y)}.`,
    cutBoth: (x, y) =>
      `Toca + junto a la barra de ${f(x)} y la de ${f(y)} hasta que sus líneas coincidan.`,
    cutBack: (x) => `Son demasiados cortes. Toca − junto a la barra de ${f(x)}.`,
    cutSmaller:
      "Las líneas coinciden, así que funciona. Ahora usa menos cortes: toca − para que las partes sean lo más grandes posible y las líneas sigan coincidiendo.",
    cutDone: (d) =>
      `Ahora cada parte de las dos barras es {1/${d}}. Al cortar hay más partes y más pequeñas. La cantidad de color no cambió.`,
    askRename: (x, d) =>
      `Mira la barra de ${f(x)}. ¿Cuántas partes de {1/${d}} tienen color ahora?`,
    hintRename: (x, k) => `Cada parte de color se cortó en ${k}. ¿Cuánto es ${x.n} × ${k}?`,
    factRename: (x, n, d) => `${f(x)} = {${n}/${d}}. La misma cantidad con otro nombre.`,
    nextName: "Cambia el nombre de la otra fracción",

    joinTitle: "Junta las cantidades",
    same: (d) => `Las dos fracciones usan partes de {1/${d}}, así que puedes contarlas juntas.`,
    moveFirst: (x) =>
      `Toca la parte de color de la barra de ${f(x)} para enviarla a la barra de respuesta.`,
    moveNext: (x) => `Bien. Ahora toca la parte de color de la barra de ${f(x)}.`,
    joined: (d) => `Las dos cantidades están en una barra. Cada parte es {1/${d}}.`,
    askAdd: (d) => `¿Cuántas partes de {1/${d}} hay en la barra de respuesta?`,
    hintAdd: (x, y) => `Empieza en ${x} y cuenta ${y} más.`,

    takeTitle: "Quita",
    takeFirst: (x) =>
      `Empieza con ${f(x)}. Toca su parte de color para enviarla a la barra de respuesta.`,
    takeNext: (x) =>
      `Ahora toca la parte de color de la barra de ${f(x)} para quitar esa cantidad.`,
    taken: (y, d) =>
      `La barra de respuesta muestra que quitaste ${n1(y, "parte", "partes")} de {1/${d}}.`,
    askSub: (d) => `¿Cuántas partes de {1/${d}} quedan?`,
    hintSub: (x, y) => `Tenías ${x}. Quitaste ${y}. ¿Cuánto es ${x} − ${y}?`,
    short: "Necesitas quitar más de lo que tienes. La parte con líneas punteadas muestra lo que falta.",
    askShort: (d) => `¿Cuántas partes de {1/${d}} faltan?`,
    hintShort: (x, y) => `Necesitas ${y}. Tienes ${x}. ¿Cuánto es ${y} − ${x}?`,
    factShort: (n) => `${n === 1 ? "Falta 1 parte" : `Faltan ${n} partes`}.`,

    rowsTitle: (b) => `Primero, muestra ${f(b)}`,
    ofIntro: (a, b) =>
      `${f(a)} × ${f(b)} significa ${f(a)} de ${f(b)}. Primero forma ${f(b)} y después toma una parte.`,
    rowsDo: (n) =>
      `Arrastra hacia abajo el control redondo del lado izquierdo hasta tener ${n1(n, "fila dorada", "filas doradas")}.`,
    rowsNow: (have, need) =>
      `Tienes ${n1(have, "fila dorada", "filas doradas")}. Necesitas ${need}.`,
    rowsDone: (b) => `Las filas doradas son ${f(b)} de un entero.`,
    colsTitle: (a) => `Ahora toma ${f(a)} de eso`,
    colsDo: (n) =>
      `Arrastra el control redondo de arriba hasta sombrear ${n1(n, "columna", "columnas")}.`,
    colsNow: (have, need) =>
      `Tienes ${n1(have, "columna", "columnas")}. Necesitas ${need}. Deja las filas doradas como están.`,
    colsDone: (a, b) => `La parte oscura es ${f(a)} de ${f(b)}.`,
    askDark: "¿Cuántas partes pequeñas son oscuras?",
    hintDark: (c, r) =>
      `La parte oscura tiene ${n1(c, "columna", "columnas")} y ${n1(r, "fila", "filas")}. ¿Cuánto es ${c} × ${r}?`,
    factDark: (n) => `${n1(n, "parte oscura", "partes oscuras")}.`,
    wholeTitle: "Cuenta un entero",
    wholeIntro: "Para nombrar una parte, necesitas saber cuántas forman un cuadrado entero.",
    askTotal: "¿Cuántas partes pequeñas hay en un cuadrado entero?",
    hintTotal: (c, r) =>
      `Un cuadrado entero tiene ${c} columnas y ${r} filas. ¿Cuánto es ${c} × ${r}?`,
    factTotal: (over, total) => `${n1(over, "parte oscura", "partes oscuras")} de ${total} es {${over}/${total}}.`,

    groupTitle: (b) => `Cuenta los grupos de ${f(b)}`,
    groupIntro: (a, b) =>
      `${f(a)} ÷ ${f(b)} pregunta: ¿cuántos grupos de ${f(b)} caben en ${f(a)}?`,
    mark: (b) =>
      `Toca “Marcar un grupo”. Cada toque marca ${f(b)}. Sigue hasta que no quepa otro grupo completo.`,
    markMore: (n) =>
      `${n1(n, "grupo marcado", "grupos marcados")}. Toca “Marcar un grupo” otra vez.`,
    markPart:
      "No cabe otro grupo completo. Toca “Marcar un grupo” una vez más para comparar lo que sobra con un grupo completo.",
    marked: "Todos los grupos completos están marcados.",
    markNone: (b, a) => `${f(b)} es más que ${f(a)}, así que no cabe ni un grupo completo. Toca “Marcar un grupo” para compararlos.`,
    noneFull: "Aquí no cabe ningún grupo completo.",
    askGroups: (b) => `¿Cuántos grupos completos de ${f(b)} marcaste?`,
    hintGroups: "Cuenta, uno por uno, los grupos que marcaste. No cuentes el cuadro de líneas punteadas.",
    factGroups: (n) => `${n1(n, "grupo completo", "grupos completos")}.`,
    leftTitle: "Nombra la parte que sobra",
    leftIntro: (n) =>
      `${n === 1 ? "Sobra 1 parte pequeña" : `Sobran ${n} partes pequeñas`}. El cuadro de líneas punteadas muestra el tamaño de un grupo completo.`,
    askLeft: "¿Cuántas partes pequeñas forman un grupo completo?",
    hintLeft: (b, d) => `Un grupo es ${f(b)}. ¿Cuántas partes de {1/${d}} son?`,
    factLeft: (n, y) => `Lo que sobra es {${n}/${y}} de un grupo.`,

    eRename: (a, an, b, bn, d) =>
      `Haz partes del mismo tamaño: ${[a.d !== d && `${f(a)} = {${an}/${d}}`, b.d !== d && `${f(b)} = {${bn}/${d}}`].filter(Boolean).join(" y ")}.`,
    eSame: (d) => `Las dos fracciones ya usan partes de {1/${d}}.`,
    eAdd: (x, y, n) => `Cuenta todas las partes: ${x} + ${y} = ${n}.`,
    eSub: (x, y, n) => `Quita: ${x} − ${y} = ${n}.`,
    ePiece: (raw) => `Cada parte sigue siendo {1/${raw.d}}, así que el número de abajo sigue siendo ${raw.d}. La respuesta es ${f(raw)}.`,
    eOf: (a, b) => `${f(a)} × ${f(b)} significa ${f(a)} de ${f(b)}.`,
    eTop: (a, b, raw) =>
      `Multiplica los números de arriba para contar las partes oscuras: ${a.n} × ${b.n} = ${raw.n}.`,
    eBottom: (a, b, raw) =>
      `Multiplica los números de abajo para contar un entero: ${a.d} × ${b.d} = ${raw.d}. La respuesta es ${f(raw)}.`,
    eFit: (an, bn, d, m) =>
      `Cuenta cuántos grupos de {${bn}/${d}} caben en {${an}/${d}}: ${an} ÷ ${bn} = ${m}.`,
    eMeans: (a, b, m) => `Entonces ${f(a)} ÷ ${f(b)} = ${m}.`,
    eBelow: (a, b, short, m) =>
      `${f(b)} es más que ${f(a)}. Te ${short === 1 ? "falta 1 parte" : `faltan ${short} partes`}, así que la respuesta es menor que 0: ${m}.`,

    batchTitle: "Forma los grupos",
    batchDo: (name, have, need) =>
      `Toca “Agregar un grupo” hasta que ${name} muestre ${need}. Ahora muestra ${have}.`,
    batchBack: (name, need) => `Te pasaste de ${need}. Toca “Quitar uno”.`,
    batchDone: (name, need) => `Ahora ${name} muestra ${need}.`,
    askBatches: "¿Cuántos grupos formaste?",
  },
};
