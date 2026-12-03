import React, { lazy, Suspense, useEffect, useRef, useState } from "react";
import { allQuestions } from "./data/allQuestions.js";
import { createNextQuestionRound, initializeQuestionRound, QUESTION_BATCH_SIZE } from "./data/questionRotation.js";

const HandScene = lazy(() => import("./HandScene.jsx"));
const AnatomyScene = lazy(() => import("./AnatomyScene.jsx"));

const TABS = [
  { id: "position", index: "01", label: "Posición de seguridad", icon: "◉" },
  { id: "anatomy", index: "02", label: "Mapa anatómico", icon: "⌖" },
  { id: "assessment", index: "03", label: "Evaluación", icon: "✳" },
  { id: "cases", index: "04", label: "Casos Clínicos", icon: "✦" },
  { id: "resources", index: "05", label: "Recursos", icon: "↗" },
];

const DEFAULT_POSE = {
  wrist: 25,
  mcp: 80,
  thumb: "active",
  selectedFinger: "middle",
  fingerMcp: { index: 80, middle: 80, ring: 80, little: 80 },
  fingerIf: { index: 0, middle: 0, ring: 0, little: 0 },
};

const FINGERS = [
  { id: "index", label: "Índice", symbol: "1" },
  { id: "middle", label: "Medio", symbol: "2" },
  { id: "ring", label: "Anular", symbol: "3" },
  { id: "little", label: "Meñique", symbol: "4" },
];

const ANATOMY_LESSONS = {
  wrist: {
    name: "Articulación radiocarpiana",
    description: "Une el radio con los huesos proximales del carpo. Permite flexionar, extender y orientar la muñeca.",
    map: "position",
    structure: "wrist",
  },
  mcp: {
    name: "Articulación metacarpofalángica (MCF)",
    description: "Une cada metacarpiano con la falange proximal. Sus ligamentos colaterales se tensan al flexionar los nudillos y ayudan a conservar la estabilidad.",
    map: "position",
    structure: "mcp",
  },
  if: {
    name: "Articulaciones interfalángicas (IFP e IFD)",
    description: "Conectan las falanges y permiten doblar y estirar los dedos. La placa volar y los ligamentos rienda de la IFP estabilizan la articulación y limitan la hiperextensión.",
    map: "position",
    structure: "if",
  },
  thumb: {
    name: "Primer espacio interdigital",
    description: "Espacio entre el pulgar y el índice. Su apertura facilita la pinza y el agarre; mantenerlo cerrado puede favorecer rigidez y pérdida de amplitud.",
    map: "position",
    structure: "thumb",
  },
};

function assessPose(pose) {
  const findings = [];
  if (pose.wrist < 20 || pose.wrist > 30) {
    findings.push({
      key: "wrist",
      title: ANATOMY_LESSONS.wrist.name,
      value: `${pose.wrist}° de extensión`,
      message: pose.wrist < 20
        ? "La muñeca está por debajo de los 20–30° recomendados para la posición de seguridad."
        : "La muñeca supera los 30° recomendados para la posición de seguridad.",
      lesson: ANATOMY_LESSONS.wrist,
    });
  }
  for (const finger of FINGERS) {
    const angle = pose.fingerMcp[finger.id];
    if (angle < 70 || angle > 90) {
      findings.push({
        key: `mcp-${finger.id}`,
        title: `${ANATOMY_LESSONS.mcp.name} · ${finger.label}`,
        value: `${angle}° de flexión`,
        message: angle < 70
          ? `El nudillo del dedo ${finger.label.toLowerCase()} tiene menos de 70° de flexión.`
          : `El nudillo del dedo ${finger.label.toLowerCase()} supera los 90° de flexión.`,
        lesson: ANATOMY_LESSONS.mcp,
      });
    }
    const ifAngle = pose.fingerIf[finger.id];
    if (ifAngle > 0) {
      findings.push({
        key: `if-${finger.id}`,
        title: `${ANATOMY_LESSONS.if.name} · ${finger.label}`,
        value: `${ifAngle}° de flexión`,
        message: `Las articulaciones interfalángicas del dedo ${finger.label.toLowerCase()} no están en extensión completa (0°).`,
        lesson: ANATOMY_LESSONS.if,
      });
    }
  }
  if (pose.thumb !== "active") {
    findings.push({
      key: "thumb",
      title: ANATOMY_LESSONS.thumb.name,
      value: pose.thumb === "neutral" ? "posición neutra" : "posición aducida",
      message: "El pulgar no está en abducción activa, por lo que disminuye la apertura del espacio entre el pulgar y el índice.",
      lesson: ANATOMY_LESSONS.thumb,
    });
  }
  return { safe: findings.length === 0, findings };
}

const QUIZ = [
  {
    topic: "Posición de seguridad",
    question: "¿Qué postura protege mejor la longitud de los ligamentos colaterales MCF durante una inmovilización?",
    options: ["MCF en extensión e IF en flexión", "MCF en flexión de 70–90° e IF en extensión", "Muñeca en flexión y pulgar aducido", "Todas las articulaciones en posición neutra"],
    answer: 1,
    explanation: "La flexión MCF mantiene elongados los ligamentos colaterales propios; las IF extendidas ayudan a conservar la longitud de las estructuras periarticulares.",
  },
  {
    topic: "De Quervain",
    question: "¿Qué tendones atraviesan el primer compartimento dorsal afectado en la tenosinovitis de De Quervain?",
    options: ["Flexor largo y extensor largo del pulgar", "Abductor largo (APL) y extensor corto (EPB) del pulgar", "Extensor común de los dedos y extensor del índice", "Flexor radial del carpo y palmar largo"],
    answer: 1,
    explanation: "El APL y el EPB comparten el primer compartimento dorsal y su vaina sinovial; un tabique fibroso puede separarlos.",
  },
  {
    topic: "Túnel carpiano",
    question: "¿Qué distribución sensitiva es característica de la compresión del nervio mediano en el túnel carpiano?",
    options: ["Meñique y mitad cubital del anular", "Dorso de toda la mano", "Pulgar, índice, medio y mitad radial del anular", "Eminencia tenar exclusivamente"],
    answer: 2,
    explanation: "El nervio mediano lleva sensibilidad palmar del pulgar, índice, medio y mitad radial del anular. El ramo cutáneo palmar nace proximal al túnel, por lo que la eminencia tenar suele preservarse.",
  },
  {
    topic: "De Quervain",
    question: "¿Qué maniobra combina desviación cubital de la muñeca con el pulgar incluido para provocar dolor en el primer compartimento?",
    options: ["Phalen", "Tinel", "Finkelstein", "Allen"],
    answer: 2,
    explanation: "La maniobra de Finkelstein tensiona el primer compartimento dorsal y puede reproducir dolor sobre la estiloides radial.",
  },
  {
    topic: "Túnel carpiano",
    question: "¿Cuántos tendones flexores extrínsecos pasan por el túnel carpiano junto al nervio mediano?",
    options: ["Cuatro", "Seis", "Nueve", "Once"],
    answer: 2,
    explanation: "Pasan nueve: cuatro tendones del flexor superficial, cuatro del flexor profundo y uno del flexor largo del pulgar.",
  },
  {
    topic: "Posición de seguridad",
    question: "¿Qué posiciones articulares se consideran intrínseco plus para la mano?",
    options: ["Muñeca en extensión 20–30°, MCF en flexión 70–90° e IF extendidas", "Muñeca flexionada, MCF extendidas e IF flexionadas", "Muñeca neutra y todas las articulaciones flexionadas", "Muñeca extendida, MCF extendidas e IF flexionadas"],
    answer: 0,
    explanation: "La posición de seguridad o intrínseco plus combina extensión de muñeca de 20–30°, flexión MCF de 70–90° e IF en extensión.",
  },
];

const CASE_LEVELS = [
  {
    id: 1,
    title: "Básico",
    difficulty: "Más fácil",
    cases: [
      {
        question: "Una persona nota parestesias en pulgar, índice, medio y mitad radial del anular, pero conserva la sensibilidad de la eminencia tenar. ¿Qué explicación anatómica encaja mejor?",
        options: ["Compresión del nervio mediano en el túnel; el ramo cutáneo palmar nace proximalmente", "Lesión del nervio cubital dentro del túnel carpiano", "Compresión de la rama superficial radial bajo el retináculo flexor", "Afectación sensitiva aislada de la rama motora recurrente"],
        answer: 0,
        explanation: "El nervio mediano lleva sensibilidad de esos dedos dentro del túnel carpiano. El ramo cutáneo palmar se origina proximal al túnel, por lo que la sensibilidad de la eminencia tenar suele preservarse.",
      },
      {
        question: "Un paciente refiere dolor sobre la apófisis estiloides del radio al incluir el pulgar en el puño y desviar la muñeca hacia cubital. ¿Qué estructura y prueba relacionas?",
        options: ["Túnel carpiano y signo de Phalen", "Primer compartimento dorsal y maniobra de Finkelstein", "Canal de Guyon y signo de Tinel", "Ligamentos colaterales MCF y posición intrínseco plus"],
        answer: 1,
        explanation: "La maniobra de Finkelstein puede reproducir dolor sobre el primer compartimento dorsal, a nivel de la estiloides radial, donde pasan el abductor largo y el extensor corto del pulgar.",
      },
      {
        question: "Al colocar una mano en posición de seguridad, ¿qué combinación articular debes reconocer?",
        options: ["Muñeca flexionada, MCF extendidas e IF flexionadas", "Muñeca en extensión de 20–30°, MCF en flexión de 70–90° e IF extendidas", "Muñeca neutra, todas las articulaciones flexionadas y pulgar aducido", "Muñeca en extensión, MCF extendidas e IF flexionadas"],
        answer: 1,
        explanation: "La posición intrínseco plus combina muñeca en 20–30° de extensión, MCF en 70–90° de flexión e IF extendidas. El pulgar se mantiene en abducción palmar para preservar el primer espacio interdigital.",
      },
    ],
  },
  {
    id: 2,
    title: "Intermedio",
    difficulty: "Relaciona estructuras",
    cases: [
      {
        question: "En un esquema del túnel carpiano, ¿qué contenido acompaña al nervio mediano bajo el retináculo flexor?",
        options: ["Nueve tendones flexores", "Dos tendones extensores del pulgar", "Los tendones extensores de todos los dedos", "Solo el tendón del flexor largo del pulgar"],
        answer: 0,
        explanation: "El túnel carpiano está delimitado por el arco carpiano y el retináculo flexor, y contiene el nervio mediano junto con nueve tendones flexores.",
      },
      {
        question: "Durante la inmovilización, ¿por qué se flexionan las MCF a 70–90° y se mantienen extendidas las IF?",
        options: ["Para relajar los ligamentos colaterales MCF y acortar la placa volar", "Para mantener tensos los ligamentos colaterales MCF y desplegar la placa volar y los ligamentos rienda en extensión de IF", "Para comprimir el túnel carpiano y estabilizar el pulgar", "Para limitar la extensión de muñeca y cerrar el primer espacio interdigital"],
        answer: 1,
        explanation: "La flexión MCF mantiene tensos los ligamentos colaterales. La extensión de IF despliega la placa volar y los ligamentos rienda; esta postura ayuda a prevenir acortamiento y contracturas.",
      },
      {
        question: "En una tenosinovitis de De Quervain, ¿qué tendones y variación anatómica debes buscar en el primer compartimento dorsal?",
        options: ["APL y EPB; puede existir un tabique fibroso entre ellos", "Flexor largo del pulgar y flexor superficial; siempre comparten el túnel carpiano", "Extensor común y extensor del índice; el retináculo flexor los separa", "APL y extensor largo del pulgar; el nervio mediano forma el tabique"],
        answer: 0,
        explanation: "El abductor largo (APL) y el extensor corto (EPB) del pulgar atraviesan el primer compartimento dorsal. Un tabique fibroso puede separarlos y el engrosamiento fibroso/degenerativo de la vaina puede dificultar su deslizamiento.",
      },
    ],
  },
  {
    id: 3,
    title: "Avanzado",
    difficulty: "Integra la clínica",
    cases: [
      {
        question: "La presión aumenta dentro del túnel carpiano. ¿Qué secuencia describe mejor el efecto sobre el nervio mediano?",
        options: ["Isquemia y desmielinización; en casos avanzados puede aparecer daño axonal", "Engrosamiento del tendón APL y lesión directa del nervio radial", "Acortamiento primario de los ligamentos colaterales MCF", "Despliegue de la placa volar y apertura del túnel"],
        answer: 0,
        explanation: "El aumento de presión intratúnel puede comprometer la irrigación del nervio mediano y producir isquemia y desmielinización; la compresión avanzada puede causar daño axonal.",
      },
      {
        question: "Al explorar un cuadro compatible con túnel carpiano, ¿qué combinación de signos de provocación corresponde al seminario?",
        options: ["Finkelstein y desviación cubital", "Tinel por percusión sobre el túnel y Phalen con flexión sostenida de muñecas", "Extensión de IF y abducción palmar del pulgar", "Flexión MCF y palpación de la estiloides radial"],
        answer: 1,
        explanation: "Tinel consiste en la percusión sobre el túnel carpiano que puede provocar parestesias en territorio mediano. Phalen utiliza la flexión sostenida de las muñecas para reproducir los síntomas.",
      },
      {
        question: "Una compresión del mediano afecta la oposición del pulgar, pero la sensibilidad de la eminencia tenar se conserva. ¿Qué ramas ayudan a explicar este hallazgo?",
        options: ["La rama motora recurrente puede afectarse; el ramo cutáneo palmar nace antes del túnel", "La rama superficial radial lleva la sensibilidad tenar y la rama motora recurrente flexiona la muñeca", "Ambas ramas atraviesan el túnel junto con los nueve tendones", "El ramo cutáneo palmar es motor y la rama recurrente es sensitiva"],
        answer: 0,
        explanation: "La rama motora recurrente del mediano se relaciona con la función motora tenar. La sensibilidad de la eminencia tenar suele preservarse porque el ramo cutáneo palmar se desprende proximal al túnel.",
      },
    ],
  },
  {
    id: 4,
    title: "Experto",
    difficulty: "Más difícil",
    cases: [
      {
        question: "El dolor sobre la estiloides radial aparece con el deslizamiento del pulgar. ¿Qué conjunto integra correctamente anatomía, variante y estructura superficial cercana?",
        options: ["APL y EPB en el primer compartimento, posible tabique fibroso y rama superficial del nervio radial próxima", "Nervio mediano y nueve flexores bajo el retináculo flexor, con rama motora recurrente superficial", "Flexores superficial y profundo en la estiloides, separados por la placa volar", "Extensores del pulgar en el túnel carpiano, junto al ramo cutáneo palmar"],
        answer: 0,
        explanation: "De Quervain compromete el primer compartimento dorsal sobre la estiloides radial, que contiene APL y EPB y puede presentar un tabique fibroso. La rama superficial del nervio radial cruza superficialmente la región.",
      },
      {
        question: "Tras mantener una mano inmovilizada en una postura inadecuada, se busca limitar rigidez y conservar el primer espacio interdigital. ¿Qué postura reúne los objetivos biomecánicos descritos?",
        options: ["Muñeca 20–30° extendida, MCF 70–90° flexionadas, IF extendidas y pulgar en abducción palmar", "Muñeca flexionada, MCF e IF extendidas y pulgar aducido", "Muñeca neutra, MCF extendidas, IF flexionadas y pulgar cerrado", "Muñeca extendida al máximo, MCF flexionadas e IF también flexionadas"],
        answer: 0,
        explanation: "La posición de seguridad mantiene la muñeca en 20–30° de extensión, las MCF en 70–90° de flexión y las IF extendidas. La flexión MCF tensa los ligamentos colaterales; la extensión IF despliega la placa volar y los ligamentos rienda. La abducción palmar preserva el primer espacio y ayuda a prevenir acortamiento y contracturas.",
      },
      {
        question: "Un paciente presenta parestesias en territorio mediano, tenar sensitivo preservado y debilidad de musculatura tenar. ¿Qué interpretación integra mejor el trayecto y las ramas?",
        options: ["Compresión del mediano bajo el retináculo flexor; ramo cutáneo palmar proximal al túnel y posible compromiso de la rama motora recurrente", "Lesión aislada de la rama superficial radial en el primer compartimento dorsal", "Compresión del nervio cubital junto a nueve tendones extensores", "Tenosinovitis APL/EPB que explica por sí sola el territorio sensitivo y la debilidad tenar"],
        answer: 0,
        explanation: "El patrón sensitivo corresponde al mediano comprimido bajo el retináculo flexor en el túnel carpiano. La sensibilidad tenar suele conservarse por el origen proximal del ramo cutáneo palmar, mientras que la rama motora recurrente puede comprometer la función tenar.",
      },
    ],
  },
];

const ANATOMY = {
  position: {
    title: "Posición segura de la mano",
    label: "ARTICULACIONES Y LIGAMENTOS",
    description: "Compara tu postura con intrínseco plus: muñeca en extensión, nudillos flexionados, articulaciones interfalángicas extendidas y pulgar abierto.",
    structures: [
      ["wrist", "Articulación radiocarpiana", "Une el radio con el carpo. Sus movimientos de flexión y extensión orientan la mano; para la posición de seguridad se recomienda una extensión de 20–30°."],
      ["mcp", "Articulaciones MCF y ligamentos colaterales", "Las MCF unen los metacarpianos con las falanges proximales. Flexionar los nudillos a 70–90° mantiene elongados sus ligamentos colaterales y protege su movilidad."],
      ["if", "IFP: placa volar y ligamentos rienda", "Las articulaciones interfalángicas permiten doblar y estirar los dedos. La placa volar y los ligamentos rienda estabilizan la IFP y ayudan a limitar su hiperextensión; mantener las IF extendidas ayuda a evitar contracturas."],
      ["thumb", "Primer espacio interdigital", "Es el espacio entre pulgar e índice. Conservar su apertura permite la pinza y el agarre; la aducción mantenida puede reducir su amplitud."],
    ],
    facts: ["Compara cada dedo: MCF entre 70–90° e IF en extensión completa (0°).", "La muñeca debe mantenerse en 20–30° de extensión.", "El pulgar abierto conserva la amplitud del primer espacio interdigital."],
    test: "Posición intrínseco plus",
  },
  dequervain: {
    title: "Tenosinovitis de De Quervain",
    label: "PRIMER COMPARTIMENTO DORSAL",
    description: "Estrechamiento doloroso de la vaina que contiene los tendones del pulgar a nivel de la estiloides radial.",
    structures: [
      ["compartment", "Primer compartimento dorsal", "Túnel osteofibroso sobre la estiloides radial. El retináculo extensor forma su techo."],
      ["tendons", "APL + EPB y vaina sinovial", "El abductor largo (APL) y extensor corto (EPB) comparten una vaina; un tabique fibroso interno puede separarlos."],
      ["styloid", "Apófisis estiloides del radio", "Referencia anatómica palpable sobre la que cruzan los tendones del primer compartimento dorsal."],
      ["nerve", "Rama superficial del nervio radial", "Estructura sensitiva que cruza superficialmente la región; su irritación puede coexistir con dolor local."],
    ],
    facts: ["La desviación cubital con el pulgar incluido puede reproducir dolor: maniobra de Finkelstein.", "La abducción y extensión sostenidas del pulgar y la sobrecarga repetitiva pueden favorecer engrosamiento degenerativo y fibrosis.", "La compartimentalización interna puede limitar el deslizamiento independiente de APL y EPB."],
    test: "Maniobra de Finkelstein",
    areas: [["compartment", 236, 114, "1.er compartimento"], ["tendons", 197, 167, "APL + EPB"], ["styloid", 235, 226, "Estiloides radial"], ["nerve", 276, 143, "Rama radial superficial"]],
  },
  carpal: {
    title: "Síndrome del túnel carpiano",
    label: "CONDUCTO OSTEOFIBROSO ANTERIOR",
    description: "Compresión del nervio mediano dentro del túnel carpiano, un conducto delimitado por el carpo y el retináculo flexor.",
    structures: [
      ["tunnel", "Conducto osteofibroso", "El piso y las paredes forman un arco carpiano; el retináculo flexor constituye el techo anterior del túnel."],
      ["retinaculum", "Retináculo flexor y huesos", "Se inserta en tubérculos del escafoides y trapecio, y en pisiforme y gancho del ganchoso."],
      ["median", "Nervio mediano y tendones", "Comparte el túnel con nueve tendones flexores. La presión puede causar isquemia, desmielinización y, en casos avanzados, daño axonal."],
      ["sensory", "Territorio sensitivo y ramas", "Afecta pulgar, índice, medio y mitad radial del anular. El ramo cutáneo palmar nace proximal al túnel; también importa la rama motora recurrente tenar."],
    ],
    facts: ["Tinel: la percusión sobre el túnel puede provocar parestesias en territorio mediano.", "Phalen: la flexión sostenida de muñecas puede reproducir los síntomas.", "La eminencia tenar suele conservar sensibilidad por el trayecto del ramo cutáneo palmar, aunque la rama motora recurrente puede afectarse."],
    test: "Signos de Tinel y Phalen",
    areas: [["retinaculum", 169, 209, "Retináculo"], ["median", 169, 249, "N. mediano"], ["tunnel", 145, 282, "Túnel carpiano"], ["sensory", 231, 173, "Territorio sensitivo"]],
  },
};

const RESOURCES = [
  { part: "PARTE 1", title: "Tenosinovitis de De Quervain", summary: "Primer compartimento dorsal, variantes anatómicas, vaina sinovial y correlación con la maniobra de Finkelstein.", theme: "coral", symbol: "◉", link: "https://www.youtube.com/results?search_query=tenosinovitis+De+Quervain+anatomia+Finkelstein" },
  { part: "PARTE 2", title: "Posición de seguridad de la mano", summary: "Posición intrínseco plus, tensiones ligamentarias y prevención de contracturas durante la inmovilización.", theme: "sage", symbol: "↗", link: "https://www.youtube.com/results?search_query=posicion+intrinseco+plus+mano+ligamentos" },
  { part: "PARTE 3", title: "Síndrome del túnel carpiano", summary: "Límites y contenido del túnel, territorio del nervio mediano y pruebas de provocación.", theme: "stone", symbol: "⌖", link: "https://www.youtube.com/results?search_query=sindrome+del+tunel+carpiano+anatomia+Tinel+Phalen" },
];

function readAttempts() {
  try {
    const saved = window.localStorage.getItem("grupo8-mano-attempts");
    const parsed = saved ? JSON.parse(saved) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error("No se pudo leer el historial local de evaluaciones.", error);
    return [];
  }
}

function saveAttempt(attempt) {
  const updated = [attempt, ...readAttempts()].slice(0, 20);
  try {
    window.localStorage.setItem("grupo8-mano-attempts", JSON.stringify(updated));
    return updated;
  } catch (error) {
    console.error("No se pudo guardar la evaluación en este dispositivo.", error);
    throw new Error("No se pudo guardar el intento. Revisa el almacenamiento del navegador e inténtalo de nuevo.");
  }
}

function readDisplayMode() {
  try {
    return window.localStorage.getItem("grupo8-mano-display-mode") === "presentacion" ? "presentacion" : "lectura";
  } catch (error) {
    console.error("No se pudo leer la preferencia de tema.", error);
    return "lectura";
  }
}

function Header({ active, navigate, presenter, setPresenter, displayMode, setDisplayMode }) {
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#inicio" onClick={(event) => { event.preventDefault(); navigate("position"); }}>
          <img className="brand-logo" src="/manolab-logo.svg" alt="" aria-hidden="true" />
          <span className="brand-title">ManoLab<br /><b>ANATOMÍA EN CONTEXTO</b></span>
        </a>
        <div className="seminar-label"><i /> SEMINARIO INTERACTIVO <span>/</span> GRUPO 8</div>
        <div className="header-actions">
          <button
            className="theme-toggle"
            type="button"
            aria-label={`Cambiar a modo ${displayMode === "lectura" ? "presentación" : "lectura"}`}
            aria-pressed={displayMode === "presentacion"}
            onClick={() => setDisplayMode(displayMode === "lectura" ? "presentacion" : "lectura")}
          >
            <span aria-hidden="true">◐</span> Modo {displayMode === "lectura" ? "lectura" : "presentación"}
          </button>
          <button className={`presenter-button ${presenter ? "on" : ""}`} onClick={() => setPresenter(!presenter)}><span>▣</span> {presenter ? "Cerrar secciones" : "Modo expositor"}</button>
        </div>
      </header>
      <nav className="tabs" aria-label="Secciones del seminario">
        {TABS.map((tab) => <button key={tab.id} className={active === tab.id ? "tab active" : "tab"} onClick={() => navigate(tab.id)}><span className="tab-icon">{tab.icon}</span><span className="tab-index">{tab.index}</span><span>{tab.label}</span></button>)}
      </nav>
      {presenter && <div className="presenter-menu"><b>IR A UNA SECCIÓN</b>{TABS.map((tab) => <button key={tab.id} onClick={() => navigate(tab.id)}><span>{tab.index}</span>{tab.label}<i>{active === tab.id ? "EN VISTA" : "↗"}</i></button>)}</div>}
    </>
  );
}

function Intro({ eyebrow, first, emphasis, description, index }) {
  return (
    <div className="intro">
      <div><div className="eyebrow">{eyebrow}<i /></div><h1>{first}<br /><em>{emphasis}</em></h1><p>{description}</p></div>
      <div className="intro-number"><b>{index}</b><i />05</div>
    </div>
  );
}

function RangeControl({ label, value, min, max, low, high, onChange, presets }) {
  return (
    <div className="range-control">
      <div className="range-header"><label>{label}</label><b>{value}<small>°</small></b></div>
      <input type="range" min={min} max={max} value={value} aria-label={label} onChange={(event) => onChange(Number(event.target.value))} style={{ "--progress": `${((value - min) / (max - min)) * 100}%` }} />
      <div className="range-meta"><span>{min}°</span><span><i />Rango seguro {low}–{high}°</span><span>{max}°</span></div>
      <div className="presets">{presets.map((preset) => <button key={preset} onClick={() => onChange(preset)} className={preset === value ? "selected" : ""}>{preset}°</button>)}</div>
    </div>
  );
}

function PositionModule({ pose, setPose }) {
  const { wrist, mcp, thumb, selectedFinger, fingerMcp, fingerIf } = pose;
  const assessment = assessPose(pose);
  const safe = assessment.safe;
  const caution = !safe && assessment.findings.every((finding) => {
    if (finding.key === "wrist") return wrist >= 10 && wrist <= 40;
    if (finding.key.startsWith("mcp-")) {
      const angle = fingerMcp[finding.key.slice(4)];
      return angle >= 55 && angle <= 100;
    }
    if (finding.key.startsWith("if-")) return fingerIf[finding.key.slice(3)] <= 15;
    return finding.key === "thumb";
  });
  const status = safe ? "safe" : caution ? "caution" : "risk";
  const selectedLabel = FINGERS.find((finger) => finger.id === selectedFinger)?.label;
  const selectedMcp = fingerMcp[selectedFinger];
  const selectedIf = fingerIf[selectedFinger];
  const setAllMcp = (angle) => setPose((current) => ({
    ...current,
    mcp: angle,
    fingerMcp: { index: angle, middle: angle, ring: angle, little: angle },
  }));
  const setSafePose = () => setPose({ ...DEFAULT_POSE, fingerMcp: { ...DEFAULT_POSE.fingerMcp }, fingerIf: { ...DEFAULT_POSE.fingerIf } });
  const setRelaxedPose = () => setPose({ ...DEFAULT_POSE, wrist: 0, mcp: 0, thumb: "neutral", fingerMcp: { index: 0, middle: 0, ring: 0, little: 0 } });
  return (
    <>
      <Intro index="01" eyebrow="EXPLORA Y MUEVE · MÓDULO 01" first="Una mano para" emphasis="aprender jugando." description="Mueve cada dedo, cambia la postura y mira cómo se transforma la mano en 3D." />
      <div className="position-layout interactive-layout">
        <section className="model-card">
          <div className="model-heading"><div><span className="model-sparkle">✳</span><div><b>Tu mano en 3D</b><small>Arrastra un dedo para moverlo · arrastra el fondo para girar</small></div></div><span className="live-badge"><i /> EN VIVO</span></div>
          <div className="canvas-wrap"><Suspense fallback={<div className="canvas-fallback">Preparando tu modelo…</div>}><HandScene wrist={wrist} fingerMcp={fingerMcp} fingerIf={fingerIf} thumb={thumb} selectedFinger={selectedFinger} onSelectFinger={(finger) => setPose((current) => ({ ...current, selectedFinger: finger }))} onChangeFingerMcp={(finger, angle) => setPose((current) => ({ ...current, fingerMcp: { ...current.fingerMcp, [finger]: angle } }))} /></Suspense><span className="model-label mcp-label">NUDILLOS</span><span className="model-label if-label">ARTICULACIONES</span><span className="model-label thumb-label">PULGAR</span><div className="tap-hint">Arrastra un dedo para flexionarlo</div></div>
          <div className="model-caption"><span><i /> Seleccionado: <b>{selectedLabel}</b></span><span>Modelo anatómico ilustrativo</span></div>
        </section>
        <section className="control-card friendly-controls">
          <div className="control-title"><div><span className="control-emoji">👋</span><div><b>¡Pruébala!</b><small>Los cambios se ven al instante</small></div></div><span className={`status ${status}`}><i />{safe ? "POSICIÓN SEGURA" : "NO ES LA POSICIÓN SEGURA"}</span></div>
          <div className="quick-poses"><button onClick={setSafePose}><span>✦</span><b>Posición segura</b><small>Muñeca 25° · MCF 80°</small></button><button onClick={setRelaxedPose}><span>↻</span><b>Mano relajada</b><small>Vuelve a una postura neutra</small></button></div>
          <RangeControl label="Extensión de muñeca" value={wrist} min={0} max={45} low={20} high={30} onChange={(value) => setPose((current) => ({ ...current, wrist: value }))} presets={[20, 25, 30]} />
          <RangeControl label="Flexión de todos los nudillos" value={mcp} min={0} max={100} low={70} high={90} onChange={setAllMcp} presets={[0, 80, 90]} />
          <div className="finger-picker"><div className="picker-heading"><div><b>Mueve un dedo</b><small>Elige uno y flexiónalo por separado</small></div><span>👆</span></div><div className="finger-buttons">{FINGERS.map((finger) => <button key={finger.id} className={selectedFinger === finger.id ? "selected" : ""} onClick={() => setPose((current) => ({ ...current, selectedFinger: finger.id }))}><i>{finger.symbol}</i>{finger.label}</button>)}</div>
            <div className="digit-slider"><label htmlFor="selected-mcp">Nudillo · {selectedLabel}</label><span>{selectedMcp}°</span><input id="selected-mcp" type="range" min="0" max="100" value={selectedMcp} onChange={(event) => setPose((current) => ({ ...current, fingerMcp: { ...current.fingerMcp, [selectedFinger]: Number(event.target.value) } }))} /></div>
            <div className="digit-slider"><label htmlFor="selected-if">Articulaciones del dedo</label><span>{selectedIf === 0 ? "Extendidas" : `${selectedIf}° flexión`}</span><input id="selected-if" type="range" min="0" max="100" value={selectedIf} onChange={(event) => setPose((current) => ({ ...current, fingerIf: { ...current.fingerIf, [selectedFinger]: Number(event.target.value) } }))} /></div>
          </div>
          <div className="fixed-position"><span>Extensión de las IF · {selectedLabel}</span><b>{selectedIf}° <small>{selectedIf === 0 ? "completa" : "en flexión"}</small></b></div>
          <div className="thumb-control"><span>Abre o acerca el pulgar</span><div className="segmented">{[["active", "Abierto"], ["neutral", "Neutro"], ["adducted", "Cerrado"]].map(([value, label]) => <button key={value} onClick={() => setPose((current) => ({ ...current, thumb: value }))} className={thumb === value ? "selected" : ""}>{label}</button>)}</div></div>
          <div className={`feedback ${status}`} role="status" aria-live="polite"><span>{safe ? "✓" : caution ? "↗" : "!"}</span><div><b>{safe ? "¡Esta sí es la posición segura!" : "Esta no es la posición segura"}</b><p>{safe ? "La muñeca y cada articulación cumplen los rangos recomendados. Los nudillos flexionados protegen sus ligamentos y las IF extendidas ayudan a prevenir contracturas." : `${assessment.findings[0].title}: ${assessment.findings[0].message} Revisa los detalles y la función de esta estructura en el Mapa anatómico.`}</p></div></div>
        </section>
      </div>
      <div className="note"><i>✦</i><p><b>¿Qué estás viendo?</b> Al flexionar los nudillos y dejar rectas las articulaciones de los dedos, adoptas la posición de seguridad (intrínseco plus), que ayuda a prevenir rigidez.</p></div>
    </>
  );
}

function AnatomyModule({ pose }) {
  const [type, setType] = useState("position");
  const [selected, setSelected] = useState("mcp");
  const topic = ANATOMY[type];
  const structure = topic.structures.find(([id]) => id === selected) || topic.structures[0];
  const chooseType = (newType) => { setType(newType); setSelected(ANATOMY[newType].structures[0][0]); };
  const assessment = assessPose(pose);
  const openPoseStructure = (finding) => {
    setType("position");
    setSelected(finding.lesson.structure);
  };
  return (
    <>
      <Intro index="02" eyebrow="ANATOMÍA APLICADA · MÓDULO 02" first="Conoce lo que" emphasis="estás moviendo." description="Explora las estructuras en 3D y descubre qué cambia cuando una articulación sale de la posición segura." />
      <div className="anatomy-tabs" role="tablist"><button role="tab" aria-selected={type === "position"} className={type === "position" ? "selected" : ""} onClick={() => chooseType("position")}><small>01</small> Tu postura <span>{assessment.safe ? "✓" : "!"}</span></button><button role="tab" aria-selected={type === "dequervain"} className={type === "dequervain" ? "selected" : ""} onClick={() => chooseType("dequervain")}><small>02</small> De Quervain <span>↗</span></button><button role="tab" aria-selected={type === "carpal"} className={type === "carpal" ? "selected" : ""} onClick={() => chooseType("carpal")}><small>03</small> Túnel carpiano <span>↗</span></button></div>
      <section className={`pose-anatomy-check ${assessment.safe ? "safe" : "warning"}`} aria-live="polite">
        <div className="pose-check-heading"><span className="pose-check-icon">{assessment.safe ? "✓" : "!"}</span><div><small>LECTURA EN VIVO DEL SIMULADOR</small><h2>{assessment.safe ? "La mano está en posición segura" : "Esta no es la posición segura"}</h2><p>{assessment.safe ? "Tus articulaciones están en los rangos de intrínseco plus. Puedes seleccionar una estructura para aprender cómo funciona." : `Detectamos ${assessment.findings.length} ${assessment.findings.length === 1 ? "movimiento fuera" : "movimientos fuera"} de los rangos recomendados. Aquí tienes la estructura implicada y su función.`}</p></div><button onClick={() => { setType("position"); setSelected("mcp"); document.querySelector(".anatomy-tabs")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Ver postura en 3D ↗</button></div>
        <div className="pose-finding-list">{assessment.safe
          ? <div className="pose-safe-summary"><b>Intrínseco plus</b><span>Muñeca 20–30° · MCF 70–90° · IF extendidas a 0° · pulgar abierto</span></div>
          : assessment.findings.map((finding) => <article key={finding.key} className="pose-finding"><div className="pose-finding-top"><span>ESTRUCTURA</span><b>{finding.title}</b><i>{finding.value}</i></div><p>{finding.message}</p><div className="pose-function"><b>Qué es y cómo funciona</b><span>{finding.lesson.description}</span></div><button onClick={() => openPoseStructure(finding)}>Ver esta estructura en el mapa anatómico <span>↗</span></button></article>)}
        </div>
      </section>
      <div className="anatomy-layout">
        <section className="diagram-card"><div className="anatomy-scene-heading"><div><span className="model-sparkle">✳</span><div><b>{type === "position" ? "Las articulaciones en contexto" : "Explora la anatomía en 3D"}</b><small>{type === "position" ? "Mapa funcional · postura intrínseco plus" : type === "carpal" ? "Vista palmar · túnel carpiano" : "Vista dorsorradial · pulgar"}</small></div></div><span className="scene-gesture">Gira y acerca el modelo</span></div><div className="diagram"><Suspense fallback={<div className="anatomy-loading">Preparando el modelo anatómico…</div>}><AnatomyScene type={type} selected={selected} onSelect={setSelected} pose={pose} assessment={assessment} /></Suspense><span className="anatomy-scene-caption">{type === "position" ? "ARTICULACIONES · LIGAMENTOS" : type === "carpal" ? "VISTA PALMAR" : "VISTA DORSORRADIAL"} <i>·</i> MODELO 3D INTERACTIVO</span></div><div className="diagram-hint">Selecciona una etiqueta en la escena o una estructura en la ficha para destacarla.</div></section>
        <section className="clinical-card"><div className="clinical-title"><div><small>CORRELACIÓN CLÍNICA</small><h2>{topic.title}</h2></div><span>0{type === "dequervain" ? "1" : "2"}</span></div><p className="clinical-summary">{topic.description}</p>
          <div className="structure-list">{topic.structures.map(([id, label]) => <button key={id} onClick={() => setSelected(id)} className={selected === id ? "selected" : ""}>{label}<i>{selected === id ? "−" : "+"}</i></button>)}</div>
          <div className="structure-detail"><small>ESTRUCTURA SELECCIONADA</small><b>{structure[1]}</b><p>{structure[2]}</p></div>
          <div className="test-callout"><span>◎</span><div><small>PRUEBA CLÍNICA</small><b>{topic.test}</b></div><i>↗</i></div>
        </section>
      </div>
      <div className="clinical-facts"><div><small>EN CONSULTA</small><b>Lo que debes relacionar</b></div>{topic.facts.map((fact, index) => <p key={fact}><i>0{index + 1}</i>{fact}</p>)}</div>
    </>
  );
}

function AssessmentModule({ attempts, onSave }) {
  const [name, setName] = useState("");
  const [answers, setAnswers] = useState({});
  const [result, setResult] = useState(null);
  const [saveError, setSaveError] = useState("");
  const latest = attempts[0];
  const complete = Object.keys(answers).length === QUIZ.length;
  const score = QUIZ.reduce((sum, item, index) => sum + (answers[index] === item.answer ? 1 : 0), 0);
  const submit = (event) => {
    event.preventDefault();
    if (!complete) return;
    setSaveError("");
    const attempt = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: name.trim() || "Estudiante",
      score,
      total: QUIZ.length,
      percentage: Math.round((score / QUIZ.length) * 100),
      date: new Date().toISOString(),
      answers: QUIZ.map((question, index) => ({ topic: question.topic, selected: answers[index], correct: question.answer, isCorrect: answers[index] === question.answer, explanation: question.explanation })),
    };
    try {
      const saved = onSave(attempt);
      setResult(attempt);
      setAnswers({});
      setName("");
      return saved;
    } catch (error) {
      setSaveError(error.message);
    }
  };
  const topics = ["De Quervain", "Posición de seguridad", "Túnel carpiano"];
  const topicResults = (attempt) => topics.map((topic) => {
    const answersForTopic = attempt.answers.filter((answer) => answer.topic === topic);
    return { topic, correct: answersForTopic.filter((answer) => answer.isCorrect).length, total: answersForTopic.length };
  });
  return (
    <>
      <Intro index="03" eyebrow="CASOS CLÍNICOS · MÓDULO 03" first="Piensa como" emphasis="en la clínica." description="Responde los casos, revisa por qué y obtén una boleta personal guardada en este dispositivo." />
      <div className="assessment-layout">
        <section className="exam-card">
          {result ? <div className="result-sheet">
            <div className="result-heading"><div><small>BOLETA DE RESULTADOS</small><h2>{result.name}</h2></div><span>✓</span></div>
            <div className="grade-block"><b>{result.percentage}<small>%</small></b><div><strong>{result.score} / {result.total} correctas</strong><span>Nota en escala de 0 a 10: <b>{(result.score / result.total * 10).toFixed(1)}</b></span></div></div>
            <div className="topic-breakdown"><small>DESGLOSE POR TEMA</small>{topicResults(result).map(({ topic, correct, total }) => <div key={topic}><span>{topic}</span><b>{correct}/{total}</b><div className="breakdown-track"><i style={{ width: `${total ? correct / total * 100 : 0}%` }} /></div></div>)}</div>
            <div className="answer-review"><small>REVISIÓN Y EXPLICACIONES</small>{result.answers.map((answer, index) => <article key={`${answer.topic}-${index}`} className={answer.isCorrect ? "right" : "wrong"}><div><i>{answer.isCorrect ? "✓" : "×"}</i><span>CASO 0{index + 1} · {answer.topic}</span></div><p>{answer.explanation}</p></article>)}</div>
            <div className="result-actions"><span>Guardado en este dispositivo · {new Date(result.date).toLocaleString("es", { dateStyle: "medium", timeStyle: "short" })}</span><button onClick={() => { setResult(null); setAnswers({}); setSaveError(""); }}>Repetir evaluación ↗</button></div>
          </div> : <form onSubmit={submit}>
            <div className="exam-topline"><span>BOLETA DE EVALUACIÓN</span><span>6 CASOS · OPCIÓN MÚLTIPLE</span></div>
            {latest && <div className="last-grade"><span>ÚLTIMA NOTA · {latest.name}</span><b>{latest.percentage}%</b><small>{new Date(latest.date).toLocaleDateString("es")}</small></div>}
            <label className="name-label" htmlFor="student-name">NOMBRE O ALIAS <span>OPCIONAL</span></label>
            <input id="student-name" className="name-input" value={name} onChange={(event) => setName(event.target.value)} placeholder="¿Cómo te llamamos?" maxLength={50} />
            <div className="exam-progress"><span>{Object.keys(answers).length} DE {QUIZ.length} RESPONDIDAS</span><div>{QUIZ.map((_, index) => <i key={index} className={answers[index] !== undefined ? "complete" : ""} />)}</div></div>
            {QUIZ.map((item, index) => <fieldset className="question" key={item.question}><legend><span>CASO 0{index + 1}</span> {item.question}</legend><div className="options">{item.options.map((option, optionIndex) => <label key={option} className={answers[index] === optionIndex ? "chosen" : ""}><input type="radio" name={`question-${index}`} value={optionIndex} checked={answers[index] === optionIndex} onChange={() => setAnswers((current) => ({ ...current, [index]: optionIndex }))} /><i>{String.fromCharCode(65 + optionIndex)}</i>{option}</label>)}</div></fieldset>)}
            {saveError && <p className="save-error" role="alert">{saveError}</p>}
            <button type="submit" className="submit-exam" disabled={!complete}>Entregar evaluación <span>{complete ? "↗" : `${Object.keys(answers).length}/${QUIZ.length}`}</span></button>
            <p className="privacy-note">Tu intento y tu nota se guardan únicamente en este navegador. No se envían a ningún servidor.</p>
          </form>}
        </section>
        <aside className="assessment-aside"><div className="score-emblem">G<span>8</span></div><small>UN REPASO CON PROPÓSITO</small><h3>Comprender.<br /><em>Relacionar.</em><br />Recordar.</h3><p>Seis casos sobre anatomía, biomecánica y exploración clínica de la mano.</p>
          <div className="history"><b>HISTORIAL EN ESTE DISPOSITIVO</b>{attempts.length ? attempts.slice(0, 5).map((attempt) => <div key={attempt.id}><span>{attempt.name}<small>{new Date(attempt.date).toLocaleDateString("es")}</small></span><strong>{attempt.percentage}%</strong></div>) : <p>Aún no hay intentos guardados. Completa la evaluación para ver aquí tu nota.</p>}</div>
        </aside>
      </div>
    </>
  );
}

const ALARM_SOUNDS = [
  { id: "digital", name: "Doble beep digital" },
  { id: "classic", name: "Timbre clásico" },
  { id: "countdown", name: "Pulsos de cuenta regresiva" },
  { id: "ascending", name: "Alarma ascendente" },
];

const ALARM_PATTERNS = {
  digital: [
    { frequency: 880, duration: 0.13, gap: 0.1 },
    { frequency: 880, duration: 0.13, gap: 0.24 },
    { frequency: 880, duration: 0.13, gap: 0.1 },
    { frequency: 880, duration: 0.13, gap: 0 },
  ],
  classic: [
    { frequency: 660, duration: 0.2, gap: 0.08, waveform: "square" },
    { frequency: 880, duration: 0.2, gap: 0.22, waveform: "square" },
    { frequency: 660, duration: 0.2, gap: 0.08, waveform: "square" },
    { frequency: 880, duration: 0.2, gap: 0, waveform: "square" },
  ],
  countdown: Array.from({ length: 6 }, (_, index) => ({
    frequency: 740 + index * 35,
    duration: 0.08,
    gap: index === 5 ? 0 : 0.06,
  })),
  ascending: [440, 554, 659, 880].map((frequency, index) => ({
    frequency,
    duration: index === 3 ? 0.28 : 0.14,
    gap: index === 3 ? 0 : 0.025,
    waveform: "sine",
  })),
};

function readAlarmSound() {
  try {
    const saved = window.localStorage.getItem("manolab-alarm-sound");
    return ALARM_SOUNDS.some(({ id }) => id === saved) ? saved : ALARM_SOUNDS[0].id;
  } catch (error) {
    console.error("No se pudo leer el sonido de alarma guardado.", error);
    return ALARM_SOUNDS[0].id;
  }
}

function readAlarmMuted() {
  try {
    return window.localStorage.getItem("manolab-alarm-muted") === "true";
  } catch (error) {
    console.error("No se pudo leer la preferencia de silencio.", error);
    return false;
  }
}

async function getAudioContext(audioContextRef) {
  const AudioContextConstructor = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextConstructor) throw new Error("Este navegador no admite Web Audio API.");
  if (!audioContextRef.current || audioContextRef.current.state === "closed") {
    audioContextRef.current = new AudioContextConstructor();
  }
  await audioContextRef.current.resume();
  return audioContextRef.current;
}

async function playAlarmSound(soundId, audioContextRef) {
  const context = await getAudioContext(audioContextRef);
  const pattern = ALARM_PATTERNS[soundId];
  if (!pattern) throw new Error("El sonido de alarma seleccionado no está disponible.");

  let startAt = context.currentTime + 0.02;
  pattern.forEach(({ frequency, duration, gap, waveform }) => {
    const oscillator = context.createOscillator();
    const volume = context.createGain();
    oscillator.type = waveform || "square";
    oscillator.frequency.setValueAtTime(frequency, startAt);
    volume.gain.setValueAtTime(0.0001, startAt);
    volume.gain.exponentialRampToValueAtTime(0.11, startAt + 0.015);
    volume.gain.exponentialRampToValueAtTime(0.0001, startAt + duration);
    oscillator.connect(volume);
    volume.connect(context.destination);
    oscillator.start(startAt);
    oscillator.stop(startAt + duration);
    startAt += duration + gap;
  });
}

function useTimerChallenge() {
  const [timerEnabled, setTimerEnabled] = useState(false);
  const [timerDuration, setTimerDuration] = useState(300);
  const [secondsLeft, setSecondsLeft] = useState(300);
  const [timerRunning, setTimerRunning] = useState(false);
  const [timerLocked, setTimerLocked] = useState(false);
  const [selectedSound, setSelectedSound] = useState(readAlarmSound);
  const [muted, setMuted] = useState(readAlarmMuted);
  const [preferenceError, setPreferenceError] = useState("");
  const [audioError, setAudioError] = useState("");
  const audioContextRef = useRef(null);
  const alarmPlayedRef = useRef(false);

  useEffect(() => {
    try {
      window.localStorage.setItem("manolab-alarm-sound", selectedSound);
      setPreferenceError("");
    } catch (error) {
      console.error("No se pudo guardar el sonido de alarma.", error);
      setPreferenceError("No se pudo guardar la preferencia de sonido en este dispositivo.");
    }
  }, [selectedSound]);

  useEffect(() => {
    try {
      window.localStorage.setItem("manolab-alarm-muted", String(muted));
    } catch (error) {
      console.error("No se pudo guardar la preferencia de silencio.", error);
      setPreferenceError("No se pudo guardar la preferencia de sonido en este dispositivo.");
    }
  }, [muted]);

  useEffect(() => {
    if (!timerRunning) return undefined;
    const intervalId = window.setInterval(() => {
      setSecondsLeft((current) => Math.max(0, current - 1));
    }, 1000);
    return () => window.clearInterval(intervalId);
  }, [timerRunning]);

  useEffect(() => {
    if (secondsLeft !== 0 || !timerEnabled) return;
    setTimerRunning(false);
    setTimerLocked(true);
    if (alarmPlayedRef.current) return;
    alarmPlayedRef.current = true;
    if (!muted) {
      playAlarmSound(selectedSound, audioContextRef).catch((error) => {
        console.error("No se pudo reproducir la alarma de fin de tiempo.", error);
        setAudioError("No se pudo reproducir el sonido. Puedes seguir usando el temporizador.");
      });
    }
  }, [secondsLeft, timerEnabled, muted, selectedSound]);

  useEffect(() => () => {
    if (audioContextRef.current && audioContextRef.current.state !== "closed") {
      audioContextRef.current.close().catch((error) => {
        console.error("No se pudo cerrar el contexto de audio.", error);
      });
    }
  }, []);

  const toggleEnabled = (enabled) => {
    setTimerEnabled(enabled);
    if (!enabled) setTimerRunning(false);
  };
  const changeDuration = (duration) => {
    setTimerRunning(false);
    setTimerDuration(duration);
    setSecondsLeft(duration);
  };
  const start = () => {
    if (!timerEnabled || timerLocked || secondsLeft === 0) return;
    alarmPlayedRef.current = false;
    setAudioError("");
    getAudioContext(audioContextRef).catch((error) => {
      console.error("No se pudo activar el audio del temporizador.", error);
      setAudioError("El sonido requiere permiso de audio del navegador; el temporizador seguirá funcionando.");
    });
    setTimerRunning(true);
  };
  const reset = () => {
    setTimerRunning(false);
    setSecondsLeft(timerDuration);
    setTimerLocked(false);
    alarmPlayedRef.current = false;
    setAudioError("");
  };
  const preview = (soundId) => {
    setAudioError("");
    playAlarmSound(soundId, audioContextRef).catch((error) => {
      console.error("No se pudo preescuchar el sonido de alarma.", error);
      setAudioError("No se pudo reproducir el sonido en este navegador.");
    });
  };
  const formatTime = (seconds) => `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(seconds % 60).padStart(2, "0")}`;

  return {
    timerEnabled,
    timerDuration,
    secondsLeft,
    timerRunning,
    timerLocked,
    selectedSound,
    muted,
    preferenceError,
    audioError,
    toggleEnabled,
    changeDuration,
    start,
    setTimerRunning,
    reset,
    preview,
    setSelectedSound,
    setMuted,
    formatTime,
  };
}

function TimerPanel({ timer, onReset, summary }) {
  return (
    <div className={`case-timer ${timer.secondsLeft <= 10 && timer.timerEnabled ? "urgent" : ""}`}>
      <small>TEMPORIZADOR OPCIONAL · RETO AMISTOSO</small>
      <b>{timer.formatTime(timer.secondsLeft)}</b>
      <p className="timer-friendly-copy">Actívalo para comparar qué tan rápido responde el grupo; también pueden jugar sin cronómetro.</p>
      <label className="timer-toggle">
        <input type="checkbox" checked={timer.timerEnabled} disabled={timer.timerLocked} onChange={(event) => timer.toggleEnabled(event.target.checked)} />
        <span>Activar temporizador</span>
      </label>
      <label htmlFor="timer-duration">Duración de la ronda</label>
      <select id="timer-duration" value={timer.timerDuration} disabled={timer.timerRunning || timer.timerLocked} onChange={(event) => timer.changeDuration(Number(event.target.value))}>
        <option value="30">30 segundos</option>
        <option value="60">1 minuto</option>
        <option value="120">2 minutos</option>
        <option value="300">5 minutos</option>
        <option value="600">10 minutos</option>
      </select>
      <fieldset className="alarm-selector">
        <legend>Alarma al terminar</legend>
        {ALARM_SOUNDS.map((sound) => <div className="alarm-option" key={sound.id}>
          <label><input type="radio" name="manolab-alarm-sound" value={sound.id} checked={timer.selectedSound === sound.id} onChange={() => timer.setSelectedSound(sound.id)} /><span>{sound.name}</span></label>
          <button type="button" onClick={() => timer.preview(sound.id)}>Escuchar</button>
        </div>)}
      </fieldset>
      <label className="timer-toggle timer-mute">
        <input type="checkbox" checked={timer.muted} onChange={(event) => timer.setMuted(event.target.checked)} />
        <span>Silenciar alarma</span>
      </label>
      <div className="timer-actions">
        <button type="button" disabled={!timer.timerEnabled || timer.timerLocked} onClick={() => timer.timerRunning ? timer.setTimerRunning(false) : timer.start()}>{timer.timerRunning ? "Pausar" : timer.timerLocked ? "Tiempo agotado" : "Iniciar reto"}</button>
        <button type="button" onClick={onReset}>Reiniciar ronda</button>
      </div>
      {!timer.timerEnabled && <p>Temporizador apagado: responde a tu ritmo.</p>}
      {timer.timerRunning && <p>El reloj avanza durante toda la ronda.</p>}
      {timer.timerLocked && <div className="timer-expired" role="alert"><b>Tiempo agotado.</b> {summary} Pulsa «Reiniciar ronda» para volver a intentarlo.</div>}
      {timer.preferenceError && <p className="timer-error" role="alert">{timer.preferenceError}</p>}
      {timer.audioError && <p className="timer-error" role="alert">{timer.audioError}</p>}
    </div>
  );
}

function QuestionBankModule({ answers, onAnswer, onClearAnswers, timer }) {
  const [round, setRound] = useState(() => initializeQuestionRound(allQuestions));
  const [questionIndex, setQuestionIndex] = useState(0);
  const [roundNotice, setRoundNotice] = useState("");
  const currentQuestion = round.questions[questionIndex];
  const answerKey = `bank-${currentQuestion.id}`;
  const selectedAnswer = answers[answerKey];
  const answeredCount = round.questions.filter(({ id }) => answers[`bank-${id}`] !== undefined).length;
  const correctCount = round.questions.reduce(
    (total, question) => total + (answers[`bank-${question.id}`] === question.correctAnswer ? 1 : 0),
    0,
  );
  const isCorrect = selectedAnswer === currentQuestion.correctAnswer;

  const startNewRound = () => {
    const nextRound = createNextQuestionRound(allQuestions, round.seenIds);
    onClearAnswers(nextRound.questions.map(({ id }) => `bank-${id}`));
    setRound(nextRound);
    setQuestionIndex(0);
    timer.reset();
    setRoundNotice(nextRound.cycleRestarted
      ? "Ya recorriste las 400 preguntas. Comienza un nuevo ciclo."
      : "Tanda nueva lista con preguntas que aún no habías visto.");
  };
  const resetRound = () => {
    onClearAnswers(round.questions.map(({ id }) => `bank-${id}`));
    setQuestionIndex(0);
    timer.reset();
    setRoundNotice("Ronda reiniciada: vuelve a responder cuando quieras.");
  };
  const difficulty = ["Básico", "Intermedio", "Avanzado", "Experto"][currentQuestion.level - 1];

  return (
    <>
      <section className="cases-dashboard" aria-label="Progreso del banco ManoLab">
        <div className="cases-dashboard-heading">
          <div><small>PREGUNTAS ÚNICAS RECORRIDAS</small><b>{round.seenIds.length} <span>/ 400</span></b></div>
          <div><small>RESULTADO DE ESTA TANDA</small><b>{correctCount} <span>/ {QUESTION_BATCH_SIZE} correctas</span></b></div>
        </div>
        <div className="cases-progress-track" role="progressbar" aria-label="Preguntas únicas recorridas" aria-valuemin="0" aria-valuemax="400" aria-valuenow={round.seenIds.length}><i style={{ width: `${round.seenIds.length / allQuestions.length * 100}%` }} /></div>
      </section>
      <div className="bank-toolbar">
        <div><span className="bank-kicker">BANCO MANOLAB</span><span className="bank-count">{answeredCount} de {QUESTION_BATCH_SIZE} respondidas</span></div>
        <button className="bank-new-round" type="button" disabled={timer.timerLocked} onClick={startNewRound}>Nueva tanda <span aria-hidden="true">↻</span></button>
      </div>
      {roundNotice && <p className="bank-round-notice" role="status">{roundNotice}</p>}
      {round.storageError && <p className="save-error" role="alert">{round.storageError}</p>}
      <section className="case-workspace">
        <div className="case-main">
          <div className="case-heading">
            <div><small>NIVEL {currentQuestion.level} · {difficulty.toUpperCase()} · {currentQuestion.topic.toUpperCase()}</small><h2>Relaciona estructura y función</h2></div>
            <span>PREGUNTA {String(questionIndex + 1).padStart(2, "0")} / {QUESTION_BATCH_SIZE}</span>
          </div>
          <div className="case-indicators" aria-label="Preguntas de esta tanda">
            {round.questions.map((question, index) => {
              const savedAnswer = answers[`bank-${question.id}`];
              return <button
                key={question.id}
                type="button"
                className={`${index === questionIndex ? "current " : ""}${savedAnswer !== undefined ? savedAnswer === question.correctAnswer ? "correct" : "incorrect" : ""}`}
                aria-label={`Pregunta ${index + 1}${savedAnswer !== undefined ? savedAnswer === question.correctAnswer ? ", correcta" : ", respondida" : ""}`}
                aria-current={index === questionIndex ? "step" : undefined}
                disabled={timer.timerLocked}
                onClick={() => setQuestionIndex(index)}
              >{String(index + 1).padStart(2, "0")}</button>;
            })}
          </div>
          <p className="case-question">{currentQuestion.question}</p>
          <div className="case-options" role="group" aria-label="Opciones de respuesta">
            {currentQuestion.options.map((option, index) => {
              const chosen = selectedAnswer === index;
              const correctOption = index === currentQuestion.correctAnswer;
              const resultClass = selectedAnswer === undefined ? "" : correctOption ? " right" : chosen ? " wrong" : "";
              return <button key={option} type="button" disabled={timer.timerLocked} className={`case-option${chosen ? " chosen" : ""}${resultClass}`} aria-pressed={chosen} onClick={() => onAnswer(answerKey, index)}>
                <i>{String.fromCharCode(65 + index)}</i><span>{option}</span><b>{selectedAnswer !== undefined && correctOption ? "✓" : chosen && !isCorrect ? "×" : ""}</b>
              </button>;
            })}
          </div>
          {selectedAnswer !== undefined && <div className={`case-feedback ${isCorrect ? "right" : "wrong"}`} role="status" aria-live="polite">
            <b>{isCorrect ? "¡Correcto! Así se relaciona la estructura." : "Revisa la relación anatómica."}</b><p>{currentQuestion.explanation}</p>
          </div>}
          <div className="case-navigation">
            <button type="button" onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))} disabled={questionIndex === 0 || timer.timerLocked}>← Anterior</button>
            <span>{answeredCount}/{QUESTION_BATCH_SIZE} respondidas · {correctCount}/{QUESTION_BATCH_SIZE} correctas</span>
            <button type="button" onClick={() => setQuestionIndex((index) => Math.min(round.questions.length - 1, index + 1))} disabled={questionIndex === round.questions.length - 1 || timer.timerLocked}>Siguiente →</button>
          </div>
        </div>
        <aside className="case-sidebar">
          <TimerPanel timer={timer} onReset={resetRound} summary={`${answeredCount} de ${QUESTION_BATCH_SIZE} respondidas y ${correctCount} correctas.`} />
          <div className="level-score"><small>AVANCE DE LA TANDA</small><b>{answeredCount}<span> / {QUESTION_BATCH_SIZE}</span></b><div className="cases-progress-track"><i style={{ width: `${answeredCount / QUESTION_BATCH_SIZE * 100}%` }} /></div><p>{round.seenIds.length} preguntas únicas recorridas</p></div>
          <div className="case-study-note"><span>✦</span><p>Cada pregunta incluye una explicación breve. Las preguntas nuevas tienen prioridad hasta recorrer las 400.</p></div>
        </aside>
      </section>
    </>
  );
}

function CasesModule({ answers, onAnswer, onClearAnswers }) {
  const [practiceMode, setPracticeMode] = useState("bank");
  const [levelId, setLevelId] = useState(1);
  const [questionIndex, setQuestionIndex] = useState(0);
  const timer = useTimerChallenge();
  const level = CASE_LEVELS.find((item) => item.id === levelId);
  const currentCase = level.cases[questionIndex];
  const answerKey = `${levelId}-${questionIndex}`;
  const selectedAnswer = answers[answerKey];
  const answeredCount = CASE_LEVELS.reduce(
    (total, item) => total + item.cases.filter((_, index) => answers[`${item.id}-${index}`] !== undefined).length,
    0,
  );
  const totalCorrect = CASE_LEVELS.reduce((total, item) => total + item.cases.reduce(
    (score, caseItem, index) => score + (answers[`${item.id}-${index}`] === caseItem.answer ? 1 : 0),
    0,
  ), 0);
  const levelAnswers = level.cases.map((_, index) => answers[`${levelId}-${index}`]);
  const levelCorrect = levelAnswers.reduce((score, answer, index) => score + (answer === level.cases[index].answer ? 1 : 0), 0);
  const levelAnswered = levelAnswers.filter((answer) => answer !== undefined).length;
  const isCorrect = selectedAnswer === currentCase.answer;

  const chooseLevel = (id) => {
    setLevelId(id);
    setQuestionIndex(0);
  };
  const resetLegacyRound = () => {
    const answerKeys = CASE_LEVELS.flatMap((item) => item.cases.map((_, index) => `${item.id}-${index}`));
    onClearAnswers(answerKeys);
    setLevelId(1);
    setQuestionIndex(0);
    timer.reset();
  };

  return (
    <>
      <Intro index="04" eyebrow="PRÁCTICA GUIADA · MÓDULO 04" first="Casos" emphasis="clínicos." description="Resuelve escenarios por niveles, explora la anatomía implicada y recibe una explicación inmediata basada en el seminario." />
      <div className="practice-mode-switch" role="tablist" aria-label="Tipo de práctica">
        <button type="button" role="tab" aria-selected={practiceMode === "bank"} className={practiceMode === "bank" ? "selected" : ""} disabled={timer.timerLocked} onClick={() => { timer.reset(); setPracticeMode("bank"); }}>Banco ManoLab · 400</button>
        <button type="button" role="tab" aria-selected={practiceMode === "seminar"} className={practiceMode === "seminar" ? "selected" : ""} disabled={timer.timerLocked} onClick={() => { timer.reset(); setPracticeMode("seminar"); }}>Casos del seminario · 12</button>
      </div>
      {practiceMode === "bank" ? <QuestionBankModule answers={answers} onAnswer={onAnswer} onClearAnswers={onClearAnswers} timer={timer} /> : <>
      <section className="cases-dashboard" aria-label="Progreso general">
        <div className="cases-dashboard-heading"><div><small>PROGRESO GENERAL</small><b>{totalCorrect} <span>/ 12 correctas</span></b></div><div><small>PREGUNTAS RESPONDIDAS</small><b>{answeredCount} <span>/ 12</span></b></div></div>
        <div className="cases-progress-track" role="progressbar" aria-label="Casos respondidos" aria-valuemin="0" aria-valuemax="12" aria-valuenow={answeredCount}><i style={{ width: `${answeredCount / 12 * 100}%` }} /></div>
      </section>
      <div className="cases-levels" role="tablist" aria-label="Seleccionar nivel">
        {CASE_LEVELS.map((item) => {
          const itemAnswered = item.cases.filter((_, index) => answers[`${item.id}-${index}`] !== undefined).length;
          const itemCorrect = item.cases.reduce((score, caseItem, index) => score + (answers[`${item.id}-${index}`] === caseItem.answer ? 1 : 0), 0);
          return <button key={item.id} type="button" role="tab" aria-selected={levelId === item.id} className={levelId === item.id ? "selected" : ""} disabled={timer.timerLocked} onClick={() => chooseLevel(item.id)}>
            <span className="cases-level-index">0{item.id}</span><span className="cases-level-name">Nivel {item.id}<b>{item.title}</b></span><small>{item.difficulty}</small><strong>{itemCorrect}/{item.cases.length}</strong><i>{itemAnswered === item.cases.length ? "COMPLETADO" : `${itemAnswered}/3`}</i>
          </button>;
        })}
      </div>
      <section className="case-workspace">
        <div className="case-main">
          <div className="case-heading"><div><small>NIVEL {level.id} · {level.title.toUpperCase()}</small><h2>¿Qué harías si un paciente tiene…?</h2></div><span>CASO 0{questionIndex + 1} / 03</span></div>
          <div className="case-indicators" aria-label="Preguntas del nivel">
            {level.cases.map((caseItem, index) => {
              const savedAnswer = answers[`${levelId}-${index}`];
              return <button key={caseItem.question} type="button" className={`${index === questionIndex ? "current " : ""}${savedAnswer !== undefined ? savedAnswer === caseItem.answer ? "correct" : "incorrect" : ""}`} aria-label={`Pregunta ${index + 1}${savedAnswer !== undefined ? savedAnswer === caseItem.answer ? ", correcta" : ", respondida" : ""}`} aria-current={index === questionIndex ? "step" : undefined} disabled={timer.timerLocked} onClick={() => setQuestionIndex(index)}>{String(index + 1).padStart(2, "0")}</button>;
            })}
          </div>
          <p className="case-question">{currentCase.question}</p>
          <div className="case-options" role="group" aria-label="Opciones de respuesta">
            {currentCase.options.map((option, index) => {
              const chosen = selectedAnswer === index;
              const correctOption = index === currentCase.answer;
              const resultClass = selectedAnswer === undefined ? "" : correctOption ? " right" : chosen ? " wrong" : "";
              return <button key={option} disabled={timer.timerLocked} className={`case-option${chosen ? " chosen" : ""}${resultClass}`} aria-pressed={chosen} onClick={() => onAnswer(answerKey, index)}>
                <i>{String.fromCharCode(65 + index)}</i><span>{option}</span><b>{selectedAnswer !== undefined && correctOption ? "✓" : chosen && !isCorrect ? "×" : ""}</b>
              </button>;
            })}
          </div>
          {selectedAnswer !== undefined && <div className={`case-feedback ${isCorrect ? "right" : "wrong"}`} role="status" aria-live="polite">
            <b>{isCorrect ? "¡Correcto! Así se relaciona la estructura." : "Revisa la relación anatómica."}</b><p>{currentCase.explanation}</p>
          </div>}
          <div className="case-navigation"><button type="button" onClick={() => setQuestionIndex((index) => Math.max(0, index - 1))} disabled={questionIndex === 0 || timer.timerLocked}>← Anterior</button><span>{levelAnswered}/3 respondidas · {levelCorrect}/3 correctas</span><button type="button" onClick={() => setQuestionIndex((index) => Math.min(level.cases.length - 1, index + 1))} disabled={questionIndex === level.cases.length - 1 || timer.timerLocked}>Siguiente →</button></div>
        </div>
        <aside className="case-sidebar">
          <TimerPanel timer={timer} onReset={resetLegacyRound} summary={`${answeredCount} de 12 respondidas y ${totalCorrect} correctas.`} />
          <div className="level-score"><small>PUNTAJE DEL NIVEL {level.id}</small><b>{levelCorrect}<span> / 3</span></b><div className="cases-progress-track"><i style={{ width: `${levelAnswered / 3 * 100}%` }} /></div><p>{levelAnswered} casos respondidos</p></div>
          <div className="case-study-note"><span>✦</span><p>Al terminar el tiempo se bloquean todas las respuestas hasta reiniciar la ronda.</p></div>
        </aside>
      </section>
      </>}
    </>
  );
}

function ResourcesModule() {
  const [saved, setSaved] = useState([]);
  const toggleSaved = (part) => setSaved((current) => current.includes(part) ? current.filter((value) => value !== part) : [...current, part]);
  return (
    <>
      <Intro index="05" eyebrow="PARA PROFUNDIZAR · MÓDULO 05" first="Seguir el hilo." emphasis="Ir más allá." description="Recursos organizados según el recorrido del seminario. Guarda los que quieras revisar." />
      <div className="resource-heading"><div><small>LECTURAS Y VIDEO</small><b>Una ruta para repasar</b></div><span>3 RECURSOS <i>·</i> {saved.length} GUARDADOS</span></div>
      <div className="resource-grid">{RESOURCES.map((resource, index) => <article className={`resource-card ${resource.theme}`} key={resource.part}>
        <div className="resource-card-top"><span>{resource.part} <i>—</i> SEMINARIO</span><button onClick={() => toggleSaved(resource.part)} aria-label={saved.includes(resource.part) ? "Quitar de guardados" : "Guardar recurso"}>{saved.includes(resource.part) ? "◆" : "◇"}</button></div>
        <div className="resource-art"><span>{resource.symbol}</span><i>0{index + 1}</i></div>
        <small className="resource-tag">{index === 0 ? "ANATOMÍA · EXPLORACIÓN" : index === 1 ? "BIOMECÁNICA · REHABILITACIÓN" : "ANATOMÍA · NEUROPATÍA"}</small>
        <h2>{resource.title}</h2><p>{resource.summary}</p>
        <a href={resource.link} target="_blank" rel="noreferrer">Explorar videos recomendados <span>↗</span></a>
      </article>)}</div>
      <div className="resource-note"><span>↗</span><p>Los enlaces abren una búsqueda temática para explorar videos y demostraciones relacionados con cada parte del seminario.</p><a href="https://www.youtube.com/results?search_query=anatomia+clinica+mano+mu%C3%B1eca" target="_blank" rel="noreferrer">Ver todos los temas ↗</a></div>
      <div className="seminar-signature"><b>M<span>8</span></b><div><strong>Correlación estructural y clínica de la mano</strong><small>Seminario · Grupo 8</small></div><span>ANATOMÍA EN CONTEXTO · 2025</span></div>
    </>
  );
}

export default function App() {
  const [active, setActive] = useState("position");
  const [presenter, setPresenter] = useState(false);
  const [displayMode, setDisplayMode] = useState(readDisplayMode);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const progressTrackRef = useRef(null);
  const progressFillRef = useRef(null);
  const [attempts, setAttempts] = useState(readAttempts);
  const [caseAnswers, setCaseAnswers] = useState({});
  const [pose, setPose] = useState(() => ({
    ...DEFAULT_POSE,
    fingerMcp: { ...DEFAULT_POSE.fingerMcp },
    fingerIf: { ...DEFAULT_POSE.fingerIf },
  }));
  const sectionIndex = Math.max(0, TABS.findIndex((item) => item.id === active));
  const navigate = (id) => { setActive(id); setPresenter(false); window.scrollTo({ top: 0, behavior: "smooth" }); };
  useEffect(() => {
    try {
      window.localStorage.setItem("grupo8-mano-display-mode", displayMode);
    } catch (error) {
      console.error("No se pudo guardar la preferencia de tema.", error);
    }
  }, [displayMode]);
  useEffect(() => {
    const updateScrollProgress = () => {
      const maxScroll = document.documentElement.scrollHeight - window.innerHeight;
      const scrollRatio = maxScroll > 0 ? Math.min(1, Math.max(0, window.scrollY / maxScroll)) : 0;
      const progress = ((sectionIndex + scrollRatio) / TABS.length) * 100;
      if (progressFillRef.current) progressFillRef.current.style.transform = `scaleX(${progress / 100})`;
      if (progressTrackRef.current) progressTrackRef.current.setAttribute("aria-valuenow", progress.toFixed(0));
      const shouldShowBackToTop = window.scrollY > 320;
      setShowBackToTop((isVisible) => (isVisible === shouldShowBackToTop ? isVisible : shouldShowBackToTop));
    };
    updateScrollProgress();
    window.addEventListener("scroll", updateScrollProgress, { passive: true });
    window.addEventListener("resize", updateScrollProgress);
    return () => {
      window.removeEventListener("scroll", updateScrollProgress);
      window.removeEventListener("resize", updateScrollProgress);
    };
  }, [sectionIndex]);
  const persistAttempt = (attempt) => {
    const updated = saveAttempt(attempt);
    setAttempts(updated);
    return updated;
  };
  const clearCaseAnswers = (keys) => setCaseAnswers((current) => {
    const updated = { ...current };
    keys.forEach((key) => { delete updated[key]; });
    return updated;
  });
  const tab = TABS.find((item) => item.id === active);
  return <div className="app-shell" data-theme={displayMode}>
    <div
      className="reading-progress"
      ref={progressTrackRef}
      role="progressbar"
      aria-label="Progreso del seminario"
      aria-valuemin="0"
      aria-valuemax="100"
      aria-valuenow="0"
    >
      <span ref={progressFillRef} />
    </div>
    <Header active={active} navigate={navigate} presenter={presenter} setPresenter={setPresenter} displayMode={displayMode} setDisplayMode={setDisplayMode} />
    <main className="main-content" key={active}>
      <div className="mobile-location"><span>{tab.index}</span> / {tab.label}</div>
      {active === "position" && <PositionModule pose={pose} setPose={setPose} />}
      {active === "anatomy" && <AnatomyModule pose={pose} />}
      {active === "assessment" && <AssessmentModule attempts={attempts} onSave={persistAttempt} />}
      {active === "cases" && <CasesModule answers={caseAnswers} onAnswer={(key, answer) => setCaseAnswers((current) => ({ ...current, [key]: answer }))} onClearAnswers={clearCaseAnswers} />}
      {active === "resources" && <ResourcesModule />}
    </main>
    <footer className="footer"><span>© SEMINARIO DE ANATOMÍA · GRUPO 8</span><span>APRENDER LA ESTRUCTURA. ENTENDER LA FUNCIÓN.</span><button onClick={() => navigate("position")}>VOLVER AL INICIO ↑</button></footer>
    {showBackToTop && <button className="back-to-top" type="button" onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}><span aria-hidden="true">↑</span> Subir</button>}
  </div>;
}
