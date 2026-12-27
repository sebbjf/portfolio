import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { ActionButton } from "./original/components/ui/action-button";
import { UndoList } from "./original/components/ui/undo-list";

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
createRoot(document.getElementById("root")!).render(<Demo />);
