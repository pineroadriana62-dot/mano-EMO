import React, { lazy, Suspense, useState } from "react";

const HandScene = lazy(() => import("./HandScene.jsx"));
const AnatomyScene = lazy(() => import("./AnatomyScene.jsx"));

const TABS = [
  { id: "position", index: "01", label: "Posición de seguridad", icon: "◉" },
  { id: "anatomy", index: "02", label: "Mapa anatómico", icon: "⌖" },
  { id: "assessment", index: "03", label: "Evaluación", icon: "✳" },
  { id: "resources", index: "04", label: "Recursos", icon: "↗" },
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

function Header({ active, navigate, presenter, setPresenter }) {
  return (
    <>
      <header className="topbar">
        <a className="brand" href="#inicio" onClick={(event) => { event.preventDefault(); navigate("position"); }}>
          <span className="brand-mark">M<small>8</small></span><span className="brand-title">ANATOMÍA<br /><b>EN CONTEXTO</b></span>
        </a>
        <div className="seminar-label"><i /> SEMINARIO INTERACTIVO <span>/</span> GRUPO 8</div>
        <button className={`presenter-button ${presenter ? "on" : ""}`} onClick={() => setPresenter(!presenter)}><span>▣</span> {presenter ? "Cerrar secciones" : "Modo expositor"}</button>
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
      <div className="intro-number"><b>{index}</b><i />04</div>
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

function ResourcesModule() {
  const [saved, setSaved] = useState([]);
  const toggleSaved = (part) => setSaved((current) => current.includes(part) ? current.filter((value) => value !== part) : [...current, part]);
  return (
    <>
      <Intro index="04" eyebrow="PARA PROFUNDIZAR · MÓDULO 04" first="Seguir el hilo." emphasis="Ir más allá." description="Recursos organizados según el recorrido del seminario. Guarda los que quieras revisar." />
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
  const [attempts, setAttempts] = useState(readAttempts);
  const [pose, setPose] = useState(() => ({
    ...DEFAULT_POSE,
    fingerMcp: { ...DEFAULT_POSE.fingerMcp },
    fingerIf: { ...DEFAULT_POSE.fingerIf },
  }));
  const navigate = (id) => { setActive(id); setPresenter(false); window.scrollTo({ top: 0, behavior: "smooth" }); };
  const persistAttempt = (attempt) => {
    const updated = saveAttempt(attempt);
    setAttempts(updated);
    return updated;
  };
  const tab = TABS.find((item) => item.id === active);
  return <div className="app-shell">
    <Header active={active} navigate={navigate} presenter={presenter} setPresenter={setPresenter} />
    <main className="main-content" key={active}>
      <div className="mobile-location"><span>{tab.index}</span> / {tab.label}</div>
      {active === "position" && <PositionModule pose={pose} setPose={setPose} />}
      {active === "anatomy" && <AnatomyModule pose={pose} />}
      {active === "assessment" && <AssessmentModule attempts={attempts} onSave={persistAttempt} />}
      {active === "resources" && <ResourcesModule />}
    </main>
    <footer className="footer"><span>© SEMINARIO DE ANATOMÍA · GRUPO 8</span><span>APRENDER LA ESTRUCTURA. ENTENDER LA FUNCIÓN.</span><button onClick={() => navigate("position")}>VOLVER AL INICIO ↑</button></footer>
  </div>;
}
