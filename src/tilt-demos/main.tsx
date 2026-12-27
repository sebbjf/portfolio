import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { ActionButton } from "./original/components/ui/action-button";
import { UndoList } from "./original/components/ui/undo-list";
import { PhotoFolder } from "./original/components/ui/photo-folder";

const query = new URLSearchParams(location.search);
const isEs = query.get("lang") === "es";
const isAction = query.get("demo") === "action";
document.documentElement.lang = isEs ? "es" : "en";
const words = isEs ? {
  fast: "Rápido", works: "Funciona", slow: "Lento", fails: "Falla", reset: "Reiniciar",
  save: "Guardar cambios", saving: "Guardando", saved: "Guardado", retry: "Reintentar",
  archive: "Archivar", undo: "Deshacer", empty: "No queda nada aquí", error: "No se pudo archivar. Los elementos han vuelto.", inbox: "Bandeja de entrada",
  items: [["Factura 1042","Facturación"],["Viaje a Lisboa","Reservas"],["¿Comida el viernes?","Bruno Salas"],["Recibo del alquiler","Goran Ilić"]],
  removed: (n: number) => n === 1 ? "1 elemento archivado" : n + " elementos archivados"
} : {
  fast: "Fast", works: "Works", slow: "Slow", fails: "Fails", reset: "Reset",
  save: "Save changes", saving: "Saving", saved: "Saved", retry: "Try again",
  archive: "Archive", undo: "Undo", empty: "Nothing left here", error: "Could not archive. The items are back.", inbox: "Inbox",
  items: [["Invoice 1042","Billing"],["Trip to Lisbon","Bookings"],["Lunch on Friday?","Bruno Salas"],["Rent receipt","Goran Ilić"]],
  removed: (n: number) => n === 1 ? "1 archived" : n + " archived"
};
// Stock photos of Porto from Unsplash, the same ones as in Tilt UI.
const photos = ([
  ["1555881400-89d5a9c86668", "Barcos bajo el puente Dom Luís", "Boats under the Dom Luís bridge"],
  ["1614807254023-133d1a7a3c41", "Una iglesia cubierta de azulejos", "A church covered in blue tiles"],
  ["1533285860212-c85e7140a408", "Las salas de madera de una librería antigua", "The wooden halls of an old bookshop"],
  ["1503910027356-1d2980e2ffef", "Un barco en el Duero, desde arriba", "A boat on the Douro, from above"],
  ["1657601825389-8073988c2728", "Casas apiladas en la colina", "Houses stacked up the hill"],
  ["1591028544607-57e17c55e8c9", "El río junto al casco antiguo", "The river bending past the old town"]
] as const).map(([id, es, en]) => ({ id, alt: isEs ? es : en, src: `https://images.unsplash.com/photo-${id}?w=600&h=400&fit=crop&q=75&auto=format` }));
const loadPhotos = () => new Promise<typeof photos>(resolve => setTimeout(() => resolve(photos), 500));
function FolderDemo() {
  return <section className="folder-stage">
    <PhotoFolder title={isEs ? "Recuerdos" : "Memories"} description={isEs ? "Viaje a Oporto" : "Porto trip"} date={isEs ? "10 ago" : "10 Aug"} cover={photos[0]!.src} count={50} countText={n => n + (isEs ? " fotos" : " photos")} loadPhotos={loadPhotos} loadingText={isEs ? "Cargando fotos" : "Loading photos"} errorText={isEs ? "No se pudo abrir. Prueba otra vez." : undefined} />
  </section>;
}
type Mode = "fast" | "works" | "slow" | "fails";
const paths = ["M7 3h10v18l-3-2-2 2-2-2-3 2zM9 8h6M9 12h6", "M3 11l18-7-7 17-3-7z", "M4 5h16v12h-9l-5 4v-4H4z", "M4 11l8-7 8 7v9h-5v-6H9v6H4z"];
const items = words.items.map(([title, description], i) => ({
  id: String(i), title, description,
  icon: <svg aria-hidden="true" viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round"><path d={paths[i]}/></svg>
}));
function Demo() {
  const [mode, setMode] = useState<Mode>(isAction ? "fast" : "works");
  const [version, setVersion] = useState(0);
  const modes: Mode[] = [isAction ? "fast" : "works", "slow", "fails"];
  const reset = () => setVersion(v => v + 1);
  const request = async () => {
    await new Promise(resolve => setTimeout(resolve, mode === "fast" ? 90 : mode === "slow" ? 2800 : 700));
    if (mode === "fails") throw new Error("The simulated server rejected the request.");
  };
  return <section className={"layout " + (isAction ? "action-layout" : "")}>
    <div className="controls">
      <div className="modes" role="group" aria-label={isEs ? "Servidor simulado" : "Simulated server"}>
        {modes.map(m => <button key={m} type="button" className="mode" aria-pressed={mode === m} onClick={() => { setMode(m); reset(); }}>{words[m]}</button>)}
      </div>
      {!isAction && <button className="reset" type="button" onClick={reset}>{words.reset}</button>}
    </div>
    {isAction ? <div className="action-stage"><ActionButton key={version} action={request} pendingText={words.saving} successText={words.saved} errorText={words.retry} className="min-w-40">{words.save}</ActionButton></div> :
      <div className="undo-stage"><UndoList key={version} label={words.inbox} defaultItems={items} onCommit={request} actionText={words.archive} undoText={words.undo} emptyText={words.empty} errorText={words.error} removedText={rows => words.removed(rows.length)} /></div>}
  </section>;
}
createRoot(document.getElementById("root")!).render(query.get("demo") === "folder" ? <FolderDemo /> : <Demo />);
