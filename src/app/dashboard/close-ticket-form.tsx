"use client";
import {venezuelaInput,venezuelaToISO} from "@/lib/visit-time";

import { useEffect, useMemo, useState, useRef, useId } from "react";
import {createPortal} from "react-dom";
import "./close-ticket-modal.css";
import { useRouter } from "next/navigation";
import {alerts} from "@/lib/alerts";
import {outcomes,closureCopy,closureMessage,type ClosureOutcome} from "@/lib/visit-outcomes";
import { BellRing, CheckCircle2, Loader2, Link2, X } from "lucide-react";

type Device = { id: string; name: string; code?: string; location?: string | null };

type Props = {
  visitId: string;
  customerName: string;
  /** true si el ticket llegó SIN equipo asociado (se puede enlazar al cerrar). */
  needsEquipment?: boolean;
  scheduledInFuture?: boolean;
  confirmed?: boolean;
};

/**
 * Recordatorio post-visita (flujo tipo tickets): el técnico o administrador
 * indica si la tarea SE COMPLETÓ o NO y registra la información del servicio.
 * El detalle se enlaza al historial del dispositivo y todo el equipo recibe
 * el resultado por correo.
 */
export default function CloseTicketForm({ visitId, customerName, needsEquipment = false, scheduledInFuture = false, confirmed = true }: Props) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [outcome,setOutcome]=useState<ClosureOutcome>(scheduledInFuture?"NOT_PERFORMED":"RESOLVED");
  const [publicNotes,setPublicNotes]=useState("");
  const [notify,setNotify]=useState(true);
  const [arrival,setArrival]=useState("");const [departure,setDeparture]=useState("");
  const [remote,setRemote]=useState(false),[travel,setTravel]=useState(false),[diagnosis,setDiagnosis]=useState(""),[work,setWork]=useState(""),[followUp,setFollowUp]=useState("");
  const technical=["RESOLVED","PARTIAL","FOLLOW_UP"].includes(outcome);
  const mode=technical?(remote?"REMOTE":"ONSITE"):outcome==="NOT_PERFORMED"?"NONE":outcome==="NO_ACCESS"||travel?"TRAVEL_ONLY":"CONTACT_ONLY";
  const performed=["ONSITE","REMOTE","TRAVEL_ONLY"].includes(mode);
  const [type, setType] = useState("");
  const [notes, setNotes] = useState("");
  const [busy, setBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ kind: "ok" | "error"; text: string } | null>(null);
  const modalRef=useRef<HTMLDivElement>(null);
  const triggerRef=useRef<HTMLButtonElement>(null);
  const titleId=useId();
  useEffect(()=>{
    if(!open)return;
    const previous=document.body.style.overflow;
    document.body.style.overflow="hidden";
    modalRef.current?.focus();
    return ()=>{document.body.style.overflow=previous;triggerRef.current?.focus();};
  },[open]);
  // Enlace de dispositivo para tickets sin equipo asociado.
  const [devices, setDevices] = useState<Device[]>([]);
  const [deviceQuery, setDeviceQuery] = useState("");
  const [selectedDevice, setSelectedDevice] = useState<string>("");

  // Cargar dispositivos cuando se abre el cierre de un ticket sin equipo.
  useEffect(() => {
    if (!open || !needsEquipment || devices.length) return;
    let alive = true;
    fetch("/api/equipos?limite=300")
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        if (alive && Array.isArray(data?.equipos)) setDevices(data.equipos);
      })
      .catch(() => {
        /* si falla la carga, igual se puede cerrar sin enlazar */
      });
    return () => {
      alive = false;
    };
  }, [open, needsEquipment, devices.length]);

  const filteredDevices = useMemo(() => {
    const q = deviceQuery.trim().toLowerCase();
    if (!q) return devices.slice(0, 30);
    return devices
      .filter((d) => d.name.toLowerCase().includes(q) || (d.code ?? "").toLowerCase().includes(q) || (d.location ?? "").toLowerCase().includes(q))
      .slice(0, 30);
  }, [devices, deviceQuery]);

  async function close(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      const answer=await alerts.fire({icon:"question",title:"¿Cerrar ticket?",text:closureCopy[outcome].label,showCancelButton:true});if(!answer.isConfirmed)return;
      const res = await fetch("/api/tickets/cerrar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          visitId,
          outcome,publicNotes,notify,serviceMode:mode,diagnosis,work,followUp,
          arrival:performed&&arrival?venezuelaToISO(arrival):undefined,
          departure:performed&&departure?venezuelaToISO(departure):undefined,
          notes,
          interventionType: type,
          equipmentId: needsEquipment && selectedDevice ? selectedDevice : undefined,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ kind: "error", text: data.error ?? "No se pudo cerrar el ticket." });
      } else {
        setFeedback({ kind: "ok", text: `Ticket cerrado. El resultado se guardó correctamente.` });
        await alerts.fire({icon:"success",title:"Ticket cerrado",text:data.notificationQueued?"Correo programado.":"Cierre registrado."});
        setOpen(false);
        setType("");
        setDiagnosis("");setWork("");setFollowUp("");setTravel(false);setRemote(false);setNotes("");setPublicNotes("");setArrival("");setDeparture("");
        router.refresh();
      }
    } catch {
      setFeedback({ kind: "error", text: "Error de conexión." });
    } finally {
      setBusy(false);
    }
  }

  async function remind() {
    setBusy(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/tickets/recordatorio", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ visitId }),
      });
      const data = await res.json().catch(() => ({}));
      setFeedback(
        res.ok
          ? { kind: "ok", text: "Recordatorio enviado al equipo por correo." }
          : { kind: "error", text: data.error ?? "No se pudo enviar el recordatorio." }
      );
    } catch {
      setFeedback({ kind: "error", text: "Error de conexión." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="propose-box">
      {feedback && !open ? <div className={`generate-status ${feedback.kind === "ok" ? "done" : "error"}`}>{feedback.text}</div> : null}
      {(
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
          {confirmed&&<button className="propose-button" onClick={remind} disabled={busy} title="Enviar recordatorio al equipo">
            <BellRing size={14} /> Recordar
          </button>}
          <button ref={triggerRef} type="button" className="propose-button send" onClick={() => {setFeedback(null);setOpen(true);}} disabled={busy}>
            <CheckCircle2 size={14} /> Cerrar ticket
          </button>
        </div>
      )}
      {open && createPortal(
        <div className="ticket-modal-overlay" style={{position:"fixed",inset:0,zIndex:1000,background:"rgba(10,25,45,.58)",display:"flex",alignItems:"center",justifyContent:"center",padding:12}}>
          <div ref={modalRef} className="ticket-modal-panel" style={{width:"100%",maxWidth:680,maxHeight:"calc(100dvh - 24px)",background:"#fff",borderRadius:16,display:"flex",flexDirection:"column",overflow:"hidden",boxShadow:"0 24px 70px rgba(0,0,0,.25)"}} role="dialog" aria-modal="true" aria-labelledby={titleId} tabIndex={-1}
            onKeyDown={e=>{
              if(busy)return;
              if(e.key==="Escape"){e.preventDefault();setOpen(false);}
              if(e.key==="Tab"){
                const items=Array.from(e.currentTarget.querySelectorAll<HTMLElement>('button:not([disabled]),input:not([disabled]),select:not([disabled]),textarea:not([disabled]),a[href]')).filter(el=>el.getClientRects().length>0);
                const first=items[0],last=items[items.length-1];
                if(!first)return;
                if(e.shiftKey&&(document.activeElement===first||document.activeElement===e.currentTarget)){e.preventDefault();last.focus();}
                else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
              }
            }}>
            <header className="ticket-modal-header"><div className="ticket-modal-heading"><span className="ticket-modal-icon"><CheckCircle2 size={22}/></span><div><h2 id={titleId}>Cerrar ticket</h2><p className="muted">{customerName} · Registrar resultado del servicio</p></div></div><button type="button" className="ticket-modal-close" aria-label="Cerrar ventana" disabled={busy} onClick={()=>setOpen(false)}><X size={20}/></button></header>
            <form onSubmit={close} className="ticket-modal-form">
              <div className="ticket-modal-body">
                {feedback?.kind==="error"&&<div role="alert" className="generate-status error">{feedback.text}</div>}
          <h3 className="ticket-modal-section">Resultado del servicio</h3><label className="form-field"><span className="field-label">Resultado de la visita *</span><select value={outcome} onChange={e=>setOutcome(e.target.value as ClosureOutcome)}>{outcomes.map(o=><option key={o} value={o}>{closureCopy[o].label}</option>)}</select></label>
          {technical&&<label>Modalidad<select value={remote?"REMOTE":"ONSITE"} onChange={e=>setRemote(e.target.value==="REMOTE")}><option value="ONSITE">Presencial</option><option value="REMOTE">Remota</option></select></label>}
          {outcome==="NO_ANSWER"&&<label className="ticket-modal-check"><input type="checkbox" checked={travel} onChange={e=>setTravel(e.target.checked)}/> Hubo desplazamiento al establecimiento</label>}
          {performed&&<div className="field-grid"><label>Llegada (Venezuela)<input required={technical} max={venezuelaInput()} type="datetime-local" value={arrival} onChange={e=>setArrival(e.target.value)}/></label><label>Salida (Venezuela)<input required={technical} max={venezuelaInput()} type="datetime-local" value={departure} onChange={e=>setDeparture(e.target.value)}/></label></div>}
          {technical&&<label className="form-field"><span className="field-label">Tipo de servicio *</span><input required maxLength={80} value={type} onChange={e=>setType(e.target.value)}/></label>}
          {technical&&<><label>Diagnóstico<textarea maxLength={2000} value={diagnosis} onChange={e=>setDiagnosis(e.target.value)}/></label><label>Trabajo realizado<textarea required maxLength={2000} value={work} onChange={e=>setWork(e.target.value)}/></label>{outcome!=="RESOLVED"&&<label>Acciones pendientes<textarea required maxLength={2000} value={followUp} onChange={e=>setFollowUp(e.target.value)}/></label>}</>}
          {needsEquipment ? (
            <div className="form-field" style={{ display: "block", marginTop: 8 }}>
              <span className="field-label"><Link2 size={13} style={{ display: "inline", verticalAlign: "-2px" }} /> Enlazar dispositivo (opcional)</span>
              <div className="muted" style={{ fontSize: 12, margin: "4px 0" }}>
                Este ticket no tiene equipo asociado. Puedes enlazarlo ahora para que el resultado quede en su historial, o cerrarlo sin enlazar.
              </div>
              <input
                value={deviceQuery}
                onChange={(e) => setDeviceQuery(e.target.value)}
                placeholder="Buscar por nombre, código de etiqueta o ubicación…"
              />
              {deviceQuery.trim() || devices.length ? (
                <select
                  style={{ width: "100%", marginTop: 6 }}
                  value={selectedDevice}
                  onChange={(e) => setSelectedDevice(e.target.value)}
                >
                  <option value="">— Sin dispositivo —</option>
                  {filteredDevices.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}{d.code ? ` (${d.code})` : ""}{d.location ? ` · ${d.location}` : ""}
                    </option>
                  ))}
                </select>
              ) : null}
            </div>
          ) : null}
          <h3 className="ticket-modal-section">Observaciones y notificación</h3><label className="form-field">
            <span className="field-label">Observaciones internas (no se envían al cliente) *</span>
            <textarea required minLength={10} rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Qué se hizo, repuestos usados, pendientes…" />
          </label>
          <label className="form-field"><span className="field-label">Observaciones para el cliente (opcional)</span><textarea rows={3} maxLength={2000} value={publicNotes} onChange={e=>setPublicNotes(e.target.value)}/></label>
          <label><input type="checkbox" checked={notify} onChange={e=>setNotify(e.target.checked)}/> Notificar al cliente</label>
          {notify&&<div className="ticket-mail-preview"><strong>Vista previa: [Soporte IT] {closureMessage(outcome,mode).subject}</strong><p>Estimado cliente, {customerName}:</p><p>{closureMessage(outcome,mode).body}</p><p>{closureCopy[outcome].label}</p><p style={{whiteSpace:"pre-wrap"}}>{publicNotes}</p><p>Atentamente, Equipo de Soporte IT.</p></div>}
              </div>
          <div className="ticket-modal-footer">
            <button className="ticket-modal-save" type="submit" disabled={busy}>
              {busy ? <Loader2 size={14} className="spin" /> : <CheckCircle2 size={14} />} Guardar y cerrar
            </button>
            <button className="ticket-modal-cancel" type="button" disabled={busy} onClick={() => setOpen(false)}>
              Cancelar
            </button>
          </div>
        </form>
          </div>
        </div>,document.body
      )}
    </div>
  );
}
