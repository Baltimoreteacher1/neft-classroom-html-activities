// Robot Repair Lab on the listen-loop engine (loop-engine.js), grades 3-5. Bolt is a recycling robot that drops cans.
// A learner compares two readouts, sends an ORDERED repair instruction (approved steps, tap to build), watches what Bolt
// actually does (runSteps: the same steps always give the same run), then replaces a vague step such as "check it" with a
// particular action and a reason. The figures are made-up teaching data. Words a learner types are carried, never read.
// Spanish is a draft and needs review by a native speaker.
// biome-ignore-all format: one line per text pair keeps the English and the Spanish side by side.

const t = (en, es) => ({ en, es });
const vague = ["has_check", "==", true];
const clearOf = { not: vague };
const sensorFirst = {
  all: [
    ["at_wipe", ">", 0],
    ["at_test", ">", "@at_wipe"],
  ],
};

export const ROBOT_LAB = Object.freeze({
  schema: 1,
  id: "robot-repair",
  missionId: "fs35-robot-lab",
  revision: "1.0.0",
  minutes: 15,
  robot: "Bolt",
  scene: t(
    "Bolt the recycling robot keeps dropping cans. Read two readouts, tell Bolt what to do in order, and watch what Bolt really does.",
    "Bolt, el robot de reciclaje, deja caer las latas. Lee dos informes, dile a Bolt qué hacer y en qué orden, y mira lo que Bolt hace de verdad.",
  ),
  update: t(
    "Bolt's manual and its service log arrive. One of your steps may not tell Bolt enough.",
    "Llegan el manual de Bolt y su registro de servicio. Puede que uno de tus pasos no le diga suficiente a Bolt.",
  ),
  reflect: t(
    "Which step changed what Bolt did, and what evidence told you to change it?",
    "¿Qué paso cambió lo que hizo Bolt y qué dato te dijo que lo cambiaras?",
  ),
  budget: { units: 0, unitValue: 0, levers: [] },
  sources: [
    {
      id: "today",
      name: t("Readout from today", "Informe de hoy"),
      by: t("Bolt's sensors, after 5 dropped cans", "Sensores de Bolt, después de 5 latas caídas"),
      readings: [
        [t("Battery", "Batería"), t("92%", "92%")],
        [
          t("Claw grip sensor", "Sensor de agarre"),
          t("0 (covered in mud)", "0 (cubierto de lodo)"),
        ],
        [t("Wheels", "Ruedas"), t("Normal speed", "Velocidad normal")],
        [t("Camera", "Cámara"), t("Sees the can", "Ve la lata")],
      ],
    },
    {
      id: "friday",
      name: t("Readout from last Friday", "Informe del viernes pasado"),
      by: t(
        "Bolt's sensors, when it held every can",
        "Sensores de Bolt, cuando sostenía todas las latas",
      ),
      readings: [
        [t("Battery", "Batería"), t("91%", "91%")],
        [t("Claw grip sensor", "Sensor de agarre"), t("38", "38")],
        [t("Wheels", "Ruedas"), t("Normal speed", "Velocidad normal")],
        [t("Camera", "Cámara"), t("Sees the can", "Ve la lata")],
      ],
    },
    {
      id: "manual",
      name: t("Bolt's manual", "Manual de Bolt"),
      by: t("Written by the maker", "Escrito por el fabricante"),
    },
    {
      id: "log",
      name: t("Service log", "Registro de servicio"),
      by: t("Kept by the school's engineer", "Lo lleva la ingeniera de la escuela"),
    },
  ],
  sequence: {
    min: 2,
    max: 4,
    start: { grip: "dirty", claw: "ready", test: "none", looked: "nothing", battery: "old" },
    options: [
      {
        id: "stop",
        label: t("Stop the claw", "Parar la garra"),
        detail: t("The claw stops moving", "La garra deja de moverse"),
        effects: [
          {
            set: { claw: "stopped" },
            say: t(
              "The claw stops moving. Nothing else changes.",
              "La garra deja de moverse. No cambia nada más.",
            ),
          },
        ],
      },
      {
        id: "wipe",
        label: t("Wipe the grip sensor", "Limpiar el sensor de agarre"),
        detail: t("Use a cloth on the sensor window", "Usar un paño en la ventana del sensor"),
        effects: [
          {
            set: { grip: "clean" },
            say: t(
              "Bolt wipes the grip sensor. The mud comes off and the sensor reads 38.",
              "Bolt limpia el sensor de agarre. El lodo sale y el sensor marca 38.",
            ),
          },
        ],
      },
      {
        id: "check",
        vague: true,
        label: t("Check it", "Revisarlo"),
        detail: t("No part is named", "No dice qué parte"),
        effects: [
          {
            set: { looked: "battery" },
            say: t(
              "Bolt does not know which part you mean. It checks what it always checks first, the battery: 92%. Nothing changes.",
              "Bolt no sabe a qué parte te refieres. Revisa lo que siempre revisa primero, la batería: 92%. No cambia nada.",
            ),
          },
        ],
      },
      {
        id: "read",
        label: t("Read the grip sensor", "Leer el sensor de agarre"),
        detail: t("Look at the number only", "Solo mirar el número"),
        effects: [
          {
            when: ["grip", "==", "dirty"],
            set: { looked: "grip" },
            say: t(
              "Bolt reads the grip sensor: 0. The sensor is still covered, because reading it does not clean it.",
              "Bolt lee el sensor de agarre: 0. El sensor sigue cubierto, porque leerlo no lo limpia.",
            ),
          },
          {
            set: { looked: "grip" },
            say: t("Bolt reads the grip sensor: 38.", "Bolt lee el sensor de agarre: 38."),
          },
        ],
      },
      {
        id: "battery",
        label: t("Put in a new battery", "Poner una batería nueva"),
        detail: t("Swap the power pack", "Cambiar la batería"),
        effects: [
          {
            set: { battery: "new" },
            say: t(
              "Bolt gets a new battery. The old one was at 92%, so nothing changes.",
              "Bolt recibe una batería nueva. La vieja estaba al 92%, así que no cambia nada.",
            ),
          },
        ],
      },
      {
        id: "wheels",
        label: t("Change the wheels", "Cambiar las ruedas"),
        detail: t("Put on a new set", "Poner un juego nuevo"),
        effects: [
          {
            say: t(
              "Bolt gets new wheels. The old ones turned at normal speed, so nothing changes.",
              "Bolt recibe ruedas nuevas. Las viejas giraban a velocidad normal, así que no cambia nada.",
            ),
          },
        ],
      },
      {
        id: "test",
        label: t("Try a can", "Probar con una lata"),
        detail: t("Close the claw on one can", "Cerrar la garra sobre una lata"),
        effects: [
          {
            when: ["grip", "==", "dirty"],
            set: { test: "drops" },
            say: t(
              "Bolt closes the claw on a can. The sensor reads 0, so the claw squeezes nothing and the can falls.",
              "Bolt cierra la garra sobre una lata. El sensor marca 0, así que la garra no aprieta y la lata cae.",
            ),
          },
          {
            set: { test: "holds" },
            say: t(
              "Bolt closes the claw on a can. The sensor reads 38, so the claw holds on and the can stays up.",
              "Bolt cierra la garra sobre una lata. El sensor marca 38, así que la garra sostiene y la lata no cae.",
            ),
          },
        ],
      },
    ],
  },
  features: [
    {
      id: "bolt",
      label: t("Bolt", "Bolt"),
      states: [
        {
          id: "holds",
          when: ["end_test", "==", "holds"],
          text: t("Bolt lifts the can and holds it.", "Bolt levanta la lata y la sostiene."),
        },
        {
          id: "drops",
          when: ["end_test", "==", "drops"],
          text: t("Bolt lifts the can and drops it.", "Bolt levanta la lata y la deja caer."),
        },
        {
          id: "cleaned",
          when: ["end_grip", "==", "clean"],
          text: t(
            "The sensor is clean, but Bolt has not tried a can.",
            "El sensor está limpio, pero Bolt no ha probado con una lata.",
          ),
        },
        {
          id: "start",
          text: t(
            "Bolt has not tried a can. The sensor is still covered in mud.",
            "Bolt no ha probado con una lata. El sensor sigue cubierto de lodo.",
          ),
        },
      ],
    },
    {
      id: "sensor",
      label: t("Grip sensor", "Sensor de agarre"),
      states: [
        {
          id: "clean",
          when: ["end_grip", "==", "clean"],
          text: t("Clean. It reads 38.", "Limpio. Marca 38."),
        },
        { id: "mud", text: t("Covered in mud. It reads 0.", "Cubierto de lodo. Marca 0.") },
      ],
    },
    {
      id: "looked",
      label: t("What Bolt looked at", "Qué miró Bolt"),
      states: [
        {
          id: "battery",
          when: ["end_looked", "==", "battery"],
          text: t("The battery, 92%. It was fine.", "La batería, 92%. Estaba bien."),
        },
        {
          id: "grip",
          when: ["end_looked", "==", "grip"],
          text: t("The grip sensor reading.", "La lectura del sensor de agarre."),
        },
        { id: "nothing", text: t("Nothing extra.", "Nada extra.") },
      ],
    },
  ],
  claims: [
    {
      id: "grip",
      text: t("The grip sensor is not working.", "El sensor de agarre no funciona."),
      echo: t(
        "You think the grip sensor is the problem.",
        "Crees que el problema es el sensor de agarre.",
      ),
    },
    {
      id: "mud",
      text: t("Mud is covering the grip sensor.", "El lodo cubre el sensor de agarre."),
      echo: t(
        "You think mud is covering the grip sensor.",
        "Crees que el lodo cubre el sensor de agarre.",
      ),
    },
  ],
  facts: [
    {
      id: "f-grip",
      source: "friday",
      supports: ["grip", "mud"],
      text: t(
        "The grip sensor read 38 last Friday and reads 0 today.",
        "El sensor de agarre marcó 38 el viernes pasado y hoy marca 0.",
      ),
    },
    {
      id: "f-mud",
      source: "today",
      supports: ["mud"],
      text: t(
        "Today the grip sensor reads 0 and the note says it is covered in mud.",
        "Hoy el sensor de agarre marca 0 y la nota dice que está cubierto de lodo.",
      ),
    },
    {
      id: "f-battery",
      source: "today",
      supports: [],
      text: t("The battery is at 92% today.", "La batería está al 92% hoy."),
    },
    {
      id: "f-wheels",
      source: "friday",
      supports: [],
      text: t(
        "The wheels run at normal speed in both readouts.",
        "Las ruedas van a velocidad normal en los dos informes.",
      ),
    },
    {
      id: "f-camera",
      source: "today",
      supports: [],
      text: t(
        "The camera sees the can in both readouts.",
        "La cámara ve la lata en los dos informes.",
      ),
    },
  ],
  newFacts: [
    {
      id: "n-manual",
      source: "manual",
      supports: ["grip", "mud"],
      text: t(
        "Bolt's manual says a step must name a part and an action. 'Check' makes Bolt read the battery.",
        "El manual de Bolt dice que un paso debe nombrar una parte y una acción. 'Revisar' hace que Bolt lea la batería.",
      ),
    },
    {
      id: "n-log",
      source: "log",
      supports: ["grip", "mud"],
      text: t(
        "The service log says the grip sensor reads 38 after it is wiped.",
        "El registro de servicio dice que el sensor de agarre marca 38 después de limpiarlo.",
      ),
    },
    {
      id: "n-count",
      source: "log",
      supports: [],
      text: t("Bolt sorted 40 cans last week.", "Bolt clasificó 40 latas la semana pasada."),
    },
  ],
  reasons: [
    {
      id: "r-only",
      supports: ["grip", "mud"],
      text: t(
        "It is the only reading that is different in the two readouts.",
        "Es la única lectura distinta en los dos informes.",
      ),
    },
    {
      id: "r-feel",
      supports: ["grip", "mud"],
      text: t(
        "The claw closes only when the sensor feels the can.",
        "La garra solo se cierra cuando el sensor siente la lata.",
      ),
    },
    {
      id: "r-new",
      supports: [],
      text: t("The battery is almost new.", "La batería es casi nueva."),
    },
  ],
  whys: [
    {
      id: "rv-name",
      decision: "revise",
      when: clearOf,
      text: t(
        "I changed 'check it' to a particular action, because Bolt only reads the battery when I do not name a part.",
        "Cambié 'revisarlo' por una acción concreta, porque Bolt solo lee la batería cuando no nombro una parte.",
      ),
    },
    {
      id: "rv-order",
      decision: "revise",
      when: { all: [clearOf, sensorFirst] },
      text: t(
        "I put the wipe before the test, so the sensor is clean when Bolt tries a can.",
        "Puse la limpieza antes de la prueba, para que el sensor esté limpio cuando Bolt pruebe una lata.",
      ),
    },
    {
      id: "rv-log",
      decision: "revise",
      when: { all: [clearOf, ["has_wipe", "==", true]] },
      text: t(
        "The service log says wiping the sensor brings the reading back, so I added the wipe.",
        "El registro dice que limpiar el sensor devuelve la lectura, así que agregué la limpieza.",
      ),
    },
    {
      id: "df-held",
      decision: "defend",
      when: { all: [clearOf, ["end_test", "==", "holds"]] },
      text: t(
        "My steps name each part and action, and Bolt held the can.",
        "Mis pasos nombran cada parte y cada acción, y Bolt sostuvo la lata.",
      ),
    },
    {
      id: "df-clear",
      decision: "defend",
      when: clearOf,
      text: t(
        "I kept my steps. Each one names a part and an action, and the new evidence still points to the grip sensor.",
        "Mantuve mis pasos. Cada uno nombra una parte y una acción, y los datos nuevos siguen señalando al sensor de agarre.",
      ),
    },
  ],
  listeners: [
    { id: "okafor", name: "Dr. Okafor", role: t("Robot engineer", "Ingeniera de robots") },
  ],
  holds: {
    fact: t(
      "That reading is the same or does not point to your idea. Pick evidence that does.",
      "Esa lectura es igual o no apunta a tu idea. Elige un dato que sí lo haga.",
    ),
    reason: t(
      "That reason does not explain your idea. Pick one that does.",
      "Esa razón no explica tu idea. Elige una que sí.",
    ),
    budget: t("Finish your steps first.", "Termina tus pasos primero."),
    why: t(
      "That reason does not fit your steps. 'Check it' does not name a part or an action. Change that step, or pick a reason that fits.",
      "Esa razón no va con tus pasos. 'Revisarlo' no nombra una parte ni una acción. Cambia ese paso o elige una razón que vaya.",
    ),
    same: t(
      "These are the same steps as before. Change a step, or keep them and say why.",
      "Son los mismos pasos de antes. Cambia un paso o mantenlos y di por qué.",
    ),
    open: t(
      "You are keeping your steps, so they stay as you sent them.",
      "Mantienes tus pasos, así que quedan como los enviaste.",
    ),
  },
  branches: [
    {
      id: "b1-held",
      round: 1,
      feature: "bolt",
      when: { all: [["end_test", "==", "holds"], clearOf] },
      heard: t(
        "You told Bolt to clean the sensor and then try a can. Bolt held the can.",
        "Le dijiste a Bolt que limpiara el sensor y luego probara con una lata. Bolt sostuvo la lata.",
      ),
      ask: t(
        "Mud can come back. What should Bolt do the next time a can drops?",
        "El lodo puede volver. ¿Qué debe hacer Bolt la próxima vez que se le caiga una lata?",
      ),
      because: t(
        "Your steps ran in the order that makes the sensor clean before the test.",
        "Tus pasos se ejecutaron en el orden que deja el sensor limpio antes de la prueba.",
      ),
    },
    {
      id: "b1-held-vague",
      round: 1,
      feature: "looked",
      when: ["end_test", "==", "holds"],
      heard: t(
        "Bolt held the can, but one step said 'check it', and Bolt did not know which part to check.",
        "Bolt sostuvo la lata, pero un paso decía 'revisarlo' y Bolt no sabía qué parte revisar.",
      ),
      ask: t(
        "What did you want Bolt to check? Say the part and the action.",
        "¿Qué querías que Bolt revisara? Di la parte y la acción.",
      ),
      because: t(
        "The other steps fixed the sensor. 'Check it' only made Bolt read the battery.",
        "Los otros pasos arreglaron el sensor. 'Revisarlo' solo hizo que Bolt leyera la batería.",
      ),
    },
    {
      id: "b1-late",
      round: 1,
      feature: "bolt",
      when: {
        all: [
          ["end_test", "==", "drops"],
          ["end_grip", "==", "clean"],
        ],
      },
      heard: t(
        "Bolt tried the can first and dropped it. Then it wiped the sensor, which is clean now.",
        "Bolt probó primero con la lata y la dejó caer. Después limpió el sensor, que ahora está limpio.",
      ),
      ask: t(
        "Which step would you move so the can does not drop?",
        "¿Qué paso moverías para que la lata no se caiga?",
      ),
      because: t(
        "Your steps ran in this order: test, then wipe. The test happened while the sensor was covered.",
        "Tus pasos se ejecutaron en este orden: prueba, luego limpieza. La prueba pasó con el sensor cubierto.",
      ),
    },
    {
      id: "b1-vague",
      round: 1,
      feature: "looked",
      when: vague,
      heard: t(
        "One of your steps said 'check it'. Bolt does not know which part you mean, so it read the battery: 92%.",
        "Uno de tus pasos decía 'revisarlo'. Bolt no sabe a qué parte te refieres, así que leyó la batería: 92%.",
      ),
      ask: t(
        "Which part should Bolt check, and what should it do to that part?",
        "¿Qué parte debe revisar Bolt y qué debe hacer con ella?",
      ),
      because: t(
        "A step with no part and no action sends Bolt to its default, the battery.",
        "Un paso sin parte y sin acción manda a Bolt a lo que hace siempre, la batería.",
      ),
    },
    {
      id: "b1-drops",
      round: 1,
      feature: "bolt",
      when: ["end_test", "==", "drops"],
      heard: t(
        "Bolt tried a can with the sensor still covered, and the can fell.",
        "Bolt probó con una lata con el sensor aún cubierto, y la lata cayó.",
      ),
      ask: t(
        "Your readouts show one part that changed. What would you do to that part before the test?",
        "Tus informes muestran una parte que cambió. ¿Qué harías con esa parte antes de la prueba?",
      ),
      because: t(
        "No step cleaned the grip sensor before the test.",
        "Ningún paso limpió el sensor de agarre antes de la prueba.",
      ),
    },
    {
      id: "b1-untested",
      round: 1,
      feature: "sensor",
      when: ["end_grip", "==", "clean"],
      heard: t(
        "Bolt wiped the grip sensor, and it reads 38 again.",
        "Bolt limpió el sensor de agarre y vuelve a marcar 38.",
      ),
      ask: t(
        "Nobody tried a can. How would you show that the claw holds now?",
        "Nadie probó con una lata. ¿Cómo mostrarías que la garra ya sostiene?",
      ),
      because: t(
        "Your steps cleaned the sensor but never tested the claw.",
        "Tus pasos limpiaron el sensor pero nunca probaron la garra.",
      ),
    },
    {
      id: "b1-other",
      round: 1,
      feature: "sensor",
      when: { not: ["end_grip", "==", "clean"] },
      heard: t(
        "Bolt followed your steps, and the grip sensor is still covered in mud.",
        "Bolt siguió tus pasos y el sensor de agarre sigue cubierto de lodo.",
      ),
      ask: t(
        "Which reading in the two readouts changed? What step would fix that part?",
        "¿Qué lectura cambió entre los dos informes? ¿Qué paso arreglaría esa parte?",
      ),
      because: t(
        "None of your steps touched the part that changed.",
        "Ninguno de tus pasos tocó la parte que cambió.",
      ),
    },
    {
      id: "b2-kept",
      round: 2,
      feature: "bolt",
      when: ["decision", "==", "defend"],
      heard: t(
        "You kept your steps and told me why. The new evidence still points to the same part.",
        "Mantuviste tus pasos y me dijiste por qué. Los datos nuevos siguen señalando la misma parte.",
      ),
      ask: t(
        "I can send these steps to Bolt. What would make you change them?",
        "Puedo enviarle estos pasos a Bolt. ¿Qué te haría cambiarlos?",
      ),
      because: t(
        "You kept the steps, and your reason fits them.",
        "Mantuviste los pasos y tu razón va con ellos.",
      ),
    },
    {
      id: "b2-named",
      round: 2,
      feature: "bolt",
      when: {
        all: [
          ["decision", "==", "revise"],
          ["first.has_check", "==", true],
          ["end_test", "==", "holds"],
        ],
      },
      heard: t(
        "You changed 'check it' into a particular action, and Bolt held the can this time.",
        "Cambiaste 'revisarlo' por una acción concreta y esta vez Bolt sostuvo la lata.",
      ),
      ask: t(
        "What did Bolt do differently, and which new step made that happen?",
        "¿Qué hizo Bolt de otra manera y qué paso nuevo lo causó?",
      ),
      because: t(
        "The vague step is gone, and the new run ends with the can held.",
        "El paso vago ya no está y la nueva ejecución termina con la lata sostenida.",
      ),
    },
    {
      id: "b2-named-open",
      round: 2,
      feature: "sensor",
      when: {
        all: [
          ["decision", "==", "revise"],
          ["first.has_check", "==", true],
        ],
      },
      heard: t(
        "You took out 'check it', and Bolt now does what you say. The can is not held yet.",
        "Quitaste 'revisarlo' y ahora Bolt hace lo que dices. La lata todavía no se sostiene.",
      ),
      ask: t(
        "Look at the table. Which step still needs to change?",
        "Mira la tabla. ¿Qué paso todavía hay que cambiar?",
      ),
      because: t(
        "The vague step is gone, but the new steps do not end with a held can.",
        "El paso vago ya no está, pero los pasos nuevos no terminan con la lata sostenida.",
      ),
    },
    {
      id: "b2-moved",
      round: 2,
      feature: "bolt",
      when: ["decision", "==", "revise"],
      heard: t(
        "You changed your steps, and Bolt acted differently.",
        "Cambiaste tus pasos y Bolt actuó de otra manera.",
      ),
      ask: t(
        "Compare the two tables. Which step changed the ending?",
        "Compara las dos tablas. ¿Qué paso cambió el final?",
      ),
      because: t(
        "The steps are different, so the run is different.",
        "Los pasos son distintos, así que la ejecución es distinta.",
      ),
    },
  ],
});
