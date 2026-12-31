// Learn-and-review content for each operation: big idea, strategies with worked examples (revealed one step at a
// time), concept checks that ask for a prediction, explanation or comparison, and an optional mini-lesson.
import { T, decimalDivisionItem } from "./core.js";

const strategy = (name, idea, problem, steps) => ({ name, idea, problem, steps });
const check = (type, q, choices, answer, why) => ({ type, q, choices, answer, why });
const same = (s) => T(s, s);

export const CONTENT = {
  addition: {
    card: T("Join amounts, make tens, add by place value, and reach fractions and integers.", "Une cantidades, completa decenas, suma por valor posicional y llega a fracciones y enteros."),
    idea: T("Addition joins parts to make a whole. You can change the order or the grouping of the parts and the total stays the same.", "La suma une partes para formar un todo. Puedes cambiar el orden o la agrupación de las partes y el total no cambia."),
    key: T("Add equal things: ones with ones, tenths with tenths, equal-size pieces with equal-size pieces.", "Suma cosas iguales: unidades con unidades, décimos con décimos, partes iguales con partes iguales."),
    models: ["tenframe", "blocks", "numberline"],
    lab: [["make-ten", T("Make a ten", "Completar diez")], ["number-bond", T("Number bonds", "Familias de números")]],
    strategies: [
      strategy(T("Make a ten", "Completar diez"), T("Fill a ten first, then add what is left.", "Completa primero diez y luego suma lo que queda."), same("8 + 6"), [T("8 needs 2 more to make 10.", "A 8 le faltan 2 para llegar a 10."), T("Break 6 into 2 + 4.", "Separa 6 en 2 + 4."), T("8 + 2 = 10, and 10 + 4 = 14.", "8 + 2 = 10, y 10 + 4 = 14.")]),
      strategy(T("Break apart by place value", "Descomponer por valor posicional"), T("Add tens with tens and ones with ones.", "Suma decenas con decenas y unidades con unidades."), same("47 + 35"), [same("47 = 40 + 7, 35 = 30 + 5."), T("Tens: 40 + 30 = 70.", "Decenas: 40 + 30 = 70."), T("Ones: 7 + 5 = 12.", "Unidades: 7 + 5 = 12."), same("70 + 12 = 82.")]),
      strategy(T("Friendly number, then adjust", "Número fácil y ajustar"), T("Add a round number, then take away the extra.", "Suma un número redondo y luego quita lo que sobra."), same("264 + 198"), [T("198 is 2 less than 200.", "198 es 2 menos que 200."), same("264 + 200 = 464."), same("464 − 2 = 462.")]),
      strategy(T("Common pieces for fractions", "Partes iguales en fracciones"), T("Rename with a common denominator before you add.", "Escribe con un denominador común antes de sumar."), same("1/2 + 1/3"), [T("Halves and thirds are different sizes.", "Los medios y los tercios tienen distinto tamaño."), same("1/2 = 3/6, 1/3 = 2/6."), same("3/6 + 2/6 = 5/6.")]),
    ],
    checks: [
      check("predict", T("Without adding exactly, which is 39 + 43 closest to?", "Sin sumar exactamente, ¿a qué número se acerca más 39 + 43?"), [same("60"), same("80"), same("100")], 1, T("39 is almost 40 and 43 is a little more than 40, so the sum is near 80.", "39 es casi 40 y 43 es un poco más que 40, así que la suma está cerca de 80.")),
      check("explain", T("Why can 7 + 5 be solved as 10 + 2?", "¿Por qué 7 + 5 se puede resolver como 10 + 2?"), [T("3 moves from the 5 to the 7, and the total stays the same.", "3 pasan del 5 al 7 y el total no cambia."), T("Any addition can be changed to 10 + 2.", "Cualquier suma se puede cambiar a 10 + 2."), T("7 and 10 are the same size.", "7 y 10 son del mismo tamaño.")], 0, T("Moving objects from one part to the other keeps the whole the same.", "Pasar objetos de una parte a otra deja el todo igual.")),
      check("compare", T("Which is a more efficient way to find 99 + 57?", "¿Qué forma es más eficiente para hallar 99 + 57?"), [T("Count on 57 ones from 99.", "Contar 57 unidades desde 99."), T("Add 100 + 57, then subtract 1.", "Sumar 100 + 57 y luego restar 1.")], 1, T("99 is 1 away from 100, so one small adjustment finishes the job. Counting works too, but takes many more steps.", "A 99 le falta 1 para 100, así que basta un ajuste pequeño. Contar también sirve, pero toma muchos más pasos.")),
      check("explain", T("Sam says 1/2 + 1/2 = 2/4. What is wrong?", "Sam dice que 1/2 + 1/2 = 2/4. ¿Qué está mal?"), [T("The denominators were added, but the size of the pieces did not change.", "Sumó los denominadores, pero el tamaño de las partes no cambió."), T("You cannot add two equal fractions.", "No se pueden sumar dos fracciones iguales."), T("The answer should be 1/4.", "La respuesta debe ser 1/4.")], 0, T("Two halves make one whole: 1/2 + 1/2 = 2/2 = 1.", "Dos mitades forman un entero: 1/2 + 1/2 = 2/2 = 1.")),
    ],
  },
  subtraction: {
    card: T("Take away, find the difference, count up, regroup, and subtract integers.", "Quita, halla la diferencia, cuenta hacia adelante, reagrupa y resta enteros."),
    idea: T("Subtraction can mean take away, or find the distance between two numbers. It undoes addition.", "La resta puede significar quitar o hallar la distancia entre dos números. Deshace la suma."),
    key: T("Check every difference with addition: difference + amount subtracted = the starting number.", "Comprueba cada resta con una suma: diferencia + cantidad restada = número inicial."),
    models: ["takeaway", "blocks", "numberline"],
    lab: [["number-bond", T("Number bonds", "Familias de números")], ["story", T("Story problems", "Problemas con cuentos")]],
    strategies: [
      strategy(T("Think addition", "Pensar en la suma"), T("Ask what you add to the smaller number.", "Pregunta qué le sumas al número menor."), same("14 − 8"), [T("8 + ? = 14.", "8 + ? = 14."), T("8 + 2 = 10, then 10 + 4 = 14.", "8 + 2 = 10, luego 10 + 4 = 14."), T("2 + 4 = 6, so 14 − 8 = 6.", "2 + 4 = 6, entonces 14 − 8 = 6.")]),
      strategy(T("Count up on a number line", "Contar hacia adelante en la recta"), T("The jumps from the small number to the large one add up to the difference.", "Los saltos del número menor al mayor suman la diferencia."), same("503 − 296"), [T("From 296 to 300 is 4.", "De 296 a 300 hay 4."), T("From 300 to 503 is 203.", "De 300 a 503 hay 203."), same("4 + 203 = 207.")]),
      strategy(T("Regroup by place value", "Reagrupar por valor posicional"), T("Trade one ten for ten ones when there are not enough ones.", "Cambia una decena por diez unidades cuando no hay suficientes unidades."), same("62 − 27"), [T("62 is 5 tens and 12 ones.", "62 son 5 decenas y 12 unidades."), T("12 ones − 7 ones = 5 ones.", "12 unidades − 7 unidades = 5 unidades."), T("5 tens − 2 tens = 3 tens.", "5 decenas − 2 decenas = 3 decenas."), same("62 − 27 = 35.")]),
      strategy(T("Add the opposite (integers)", "Sumar el opuesto (enteros)"), T("Subtracting a number is adding its opposite.", "Restar un número es sumar su opuesto."), same("3 − (−5)"), [T("The opposite of −5 is 5.", "El opuesto de −5 es 5."), same("3 − (−5) = 3 + 5."), same("3 + 5 = 8.")]),
    ],
    checks: [
      check("predict", T("Will 82 − 49 be more or less than 40?", "¿82 − 49 será más o menos que 40?"), [T("More than 40", "Más que 40"), T("Less than 40", "Menos que 40")], 1, T("82 − 40 is 42, and you still have to take away 9 more.", "82 − 40 es 42, y todavía falta quitar 9 más.")),
      check("explain", T("Why does adding 3 to both numbers in 71 − 47 keep the same answer?", "¿Por qué sumar 3 a ambos números en 71 − 47 da la misma respuesta?"), [T("The distance between the two numbers stays the same.", "La distancia entre los dos números no cambia."), T("Adding 3 never changes any problem.", "Sumar 3 nunca cambia ningún problema."), T("Subtraction ignores the ones.", "La resta no toma en cuenta las unidades.")], 0, T("Both points slide 3 along the number line, so the gap is unchanged: 74 − 50.", "Los dos puntos se mueven 3 en la recta, así que la distancia es igual: 74 − 50.")),
      check("compare", T("Which strategy fits 1,000 − 997 best?", "¿Qué estrategia conviene más para 1,000 − 997?"), [T("Regroup across three zeros.", "Reagrupar a través de tres ceros."), T("Count up from 997 to 1,000.", "Contar de 997 a 1,000.")], 1, T("The numbers are very close, so counting up takes one small jump.", "Los números están muy cerca, así que basta un salto pequeño.")),
      check("explain", T("Ana says 52 − 38 = 26 because 8 − 2 = 6. What happened?", "Ana dice que 52 − 38 = 26 porque 8 − 2 = 6. ¿Qué pasó?"), [T("Ana subtracted the ones in the wrong order instead of regrouping.", "Restó las unidades al revés en vez de reagrupar."), T("Ana added the tens.", "Sumó las decenas."), T("Nothing. 26 is correct.", "Nada. 26 es correcto.")], 0, T("2 − 8 needs a ten traded for ten ones: 12 − 8 = 4, and 4 tens − 3 tens = 1 ten.", "Para 2 − 8 hay que cambiar una decena por diez unidades: 12 − 8 = 4, y 4 decenas − 3 decenas = 1 decena.")),
    ],
  },
  multiplication: {
    card: T("See equal groups, arrays and area models, then grow to multi-digit, fraction, decimal and integer products.", "Mira grupos iguales, arreglos y modelos de área, y avanza a productos de varios dígitos, fracciones, decimales y enteros."),
    idea: T("Multiplication counts equal groups. An array or a rectangle shows the groups as rows.", "La multiplicación cuenta grupos iguales. Un arreglo o un rectángulo muestra los grupos como filas."),
    key: T("You can split a factor into easier parts, multiply each part, and add the results.", "Puedes separar un factor en partes más fáciles, multiplicar cada parte y sumar los resultados."),
    models: ["array", "groups"],
    lab: [["equal-groups", T("Equal groups", "Grupos iguales")], ["array", T("Arrays", "Arreglos")]],
    strategies: [
      strategy(T("Equal groups and skip counting", "Grupos iguales y conteo salteado"), T("Count one group at a time.", "Cuenta un grupo a la vez."), same("4 × 5"), [T("4 groups of 5.", "4 grupos de 5."), T("Count: 5, 10, 15, 20.", "Cuenta: 5, 10, 15, 20."), same("4 × 5 = 20.")]),
      strategy(T("Split an array", "Separar un arreglo"), T("Break one side into parts you know.", "Separa un lado en partes que conoces."), same("7 × 8"), [T("Split 7 rows into 5 rows and 2 rows.", "Separa 7 filas en 5 filas y 2 filas."), same("5 × 8 = 40."), same("2 × 8 = 16."), same("40 + 16 = 56.")]),
      strategy(T("Area model", "Modelo de área"), T("Each part of one factor multiplies each part of the other.", "Cada parte de un factor multiplica cada parte del otro."), same("23 × 14"), [same("23 = 20 + 3, 14 = 10 + 4."), same("20 × 10 = 200, 20 × 4 = 80."), same("3 × 10 = 30, 3 × 4 = 12."), same("200 + 80 + 30 + 12 = 322.")]),
      strategy(T("Part of a part (fractions)", "Parte de una parte (fracciones)"), T("A fraction times a fraction is a part of a part.", "Una fracción por una fracción es una parte de una parte."), same("2/3 × 3/4"), [T("Cut a square into 4 columns and shade 3.", "Divide un cuadrado en 4 columnas y sombrea 3."), T("Cut it into 3 rows and take 2 of them.", "Divídelo en 3 filas y toma 2."), T("6 of 12 small rectangles: 6/12 = 1/2.", "6 de 12 rectángulos pequeños: 6/12 = 1/2.")]),
    ],
    checks: [
      check("predict", T("Which is larger: 6 × 9 or 6 × 10?", "¿Qué es mayor: 6 × 9 o 6 × 10?"), [same("6 × 9"), same("6 × 10")], 1, T("6 × 10 has one more in each of the 6 groups, so it is 6 larger.", "6 × 10 tiene uno más en cada uno de los 6 grupos, así que es 6 más.")),
      check("explain", T("Why are 3 × 7 and 7 × 3 equal?", "¿Por qué 3 × 7 y 7 × 3 son iguales?"), [T("Turning an array swaps rows and columns but keeps every square.", "Girar un arreglo cambia filas por columnas, pero conserva todos los cuadros."), T("Both use an odd number.", "Ambos usan un número impar."), T("3 + 7 = 7 + 3, so multiplication is addition.", "3 + 7 = 7 + 3, así que multiplicar es sumar.")], 0, T("The same rectangle can be read as 3 rows of 7 or 7 rows of 3.", "El mismo rectángulo se puede leer como 3 filas de 7 o 7 filas de 3.")),
      check("compare", T("Which way finds 25 × 16 with less work?", "¿Qué forma halla 25 × 16 con menos trabajo?"), [T("Add 25 sixteen times.", "Sumar 25 dieciséis veces."), T("Think 25 × 4 = 100, and 16 is 4 fours.", "Pensar 25 × 4 = 100, y 16 son 4 cuatros.")], 1, T("25 × 16 = (25 × 4) × 4 = 100 × 4 = 400.", "25 × 16 = (25 × 4) × 4 = 100 × 4 = 400.")),
      check("predict", T("Is 0.5 × 18 more or less than 18?", "¿0.5 × 18 es más o menos que 18?"), [T("More than 18", "Más que 18"), T("Less than 18", "Menos que 18")], 1, T("Half of a number is smaller. Multiplication does not always make things bigger.", "La mitad de un número es menor. Multiplicar no siempre agranda.")),
    ],
  },
  division: {
    card: T("Share fairly, group, use multiplication backwards, and handle remainders, long division, decimals and fractions.", "Reparte por igual, agrupa, usa la multiplicación al revés y trabaja con residuos, división larga, decimales y fracciones."),
    idea: T("Division asks how many are in each group, or how many groups there are. It undoes multiplication.", "La división pregunta cuántos hay en cada grupo, o cuántos grupos hay. Deshace la multiplicación."),
    key: T("Check with: divisor × quotient + remainder = dividend.", "Comprueba con: divisor × cociente + residuo = dividendo."),
    models: ["share", "array"],
    lab: [["sharing", T("Fair sharing", "Repartir por igual")], ["array", T("Arrays", "Arreglos")]],
    strategies: [
      strategy(T("Share or group", "Repartir o agrupar"), T("Deal one to each group, or take out one group at a time.", "Da uno a cada grupo, o saca un grupo a la vez."), same("12 ÷ 3"), [T("Start with 12 and 3 groups.", "Empieza con 12 y 3 grupos."), T("Give one to each group until none are left.", "Da uno a cada grupo hasta que no queden."), T("Each group has 4.", "Cada grupo tiene 4.")]),
      strategy(T("Use the inverse", "Usar la operación inversa"), T("Turn division into a missing factor.", "Convierte la división en un factor que falta."), same("56 ÷ 7"), [same("7 × ? = 56."), same("7 × 8 = 56."), same("56 ÷ 7 = 8.")]),
      strategy(T("Partial quotients", "Cocientes parciales"), T("Take out friendly chunks of groups and add them.", "Saca grupos en partes fáciles y súmalos."), same("157 ÷ 6"), [same("6 × 20 = 120, 157 − 120 = 37."), same("6 × 6 = 36, 37 − 36 = 1."), T("20 + 6 = 26 groups, 1 left over: 26 R 1.", "20 + 6 = 26 grupos, sobra 1: 26 R 1.")]),
      strategy(T("How many fit? (fractions)", "¿Cuántos caben? (fracciones)"), T("Count how many of the divisor fit in the dividend.", "Cuenta cuántas veces cabe el divisor en el dividendo."), same("3/4 ÷ 1/8"), [same("3/4 = 6/8."), T("Six pieces of 1/8 fit in 6/8.", "En 6/8 caben seis partes de 1/8."), same("3/4 ÷ 1/8 = 6.")]),
      strategy(T("Share tenths and hundredths", "Repartir décimos y centésimos"), T("Rename a decimal by place value before sharing.", "Expresa un decimal según su valor posicional antes de repartir."), same("1.2 ÷ 3"), decimalDivisionItem(1.2, 3, 0.4).steps),
      strategy(T("Scale both operands", "Multiplicar ambos números"), T("Multiply both by the same power of ten to make a decimal divisor whole.", "Multiplica ambos por la misma potencia de diez para convertir el divisor en entero."), same("2.4 ÷ 0.6"), decimalDivisionItem(2.4, 0.6, 4).steps),
    ],
    checks: [
      check("predict", T("Will 196 ÷ 4 be closer to 5, 50 or 500?", "¿196 ÷ 4 estará más cerca de 5, 50 o 500?"), [same("5"), same("50"), same("500")], 1, T("4 × 50 = 200, and 196 is just under 200.", "4 × 50 = 200, y 196 es un poco menos que 200.")),
      check("explain", T("Why can a remainder never be as large as the divisor?", "¿Por qué el residuo nunca puede ser tan grande como el divisor?"), [T("There would be enough for one more full group.", "Alcanzaría para un grupo completo más."), T("Remainders are always 1.", "Los residuos siempre son 1."), T("The divisor changes at the end.", "El divisor cambia al final.")], 0, T("If what is left can fill a group, the quotient is not finished.", "Si lo que sobra alcanza para un grupo, el cociente no está terminado.")),
      check("compare", T("29 students ride in vans that hold 8. How many vans are needed?", "29 estudiantes viajan en camionetas de 8. ¿Cuántas camionetas se necesitan?"), [same("3"), same("4"), T("3 R 5 vans", "3 R 5 camionetas")], 1, T("29 ÷ 8 = 3 R 5. The 5 students left over still need a van, so the answer in this story is 4.", "29 ÷ 8 = 3 R 5. Los 5 que sobran también necesitan camioneta, así que la respuesta en este cuento es 4.")),
      check("predict", T("Is 6 ÷ 1/2 more or less than 6?", "¿6 ÷ 1/2 es más o menos que 6?"), [T("More than 6", "Más que 6"), T("Less than 6", "Menos que 6")], 0, T("Twelve halves fit in 6. Dividing does not always make things smaller.", "En 6 caben doce mitades. Dividir no siempre hace el número más pequeño.")),
      check("explain", T("Why is 1.2 ÷ 3 equal to 0.4, not 4?", "¿Por qué 1.2 ÷ 3 es 0.4 y no 4?"), [T("Twelve tenths shared among three groups give four tenths each.", "Doce décimos repartidos entre tres grupos dan cuatro décimos a cada uno."), T("The decimal point disappears.", "El punto decimal desaparece.")], 0, T("Four tenths = 0.4 = 4/10 = 2/5.", "Cuatro décimos = 0.4 = 4/10 = 2/5.")),
      check("predict", T("Share 0.84 equally among 4 groups.", "Reparte 0.84 por igual entre 4 grupos."), [same("21"), same("0.21"), same("2.1")], 1, T("84 hundredths ÷ 4 = 21 hundredths = 0.21.", "84 centésimos ÷ 4 = 21 centésimos = 0.21.")),
    ],
  },
};
