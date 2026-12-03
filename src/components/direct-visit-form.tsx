"use client";
import {venezuelaInput,venezuelaToISO} from "@/lib/visit-time";
import {useState} from "react";
import {useRouter} from "next/navigation";
import {Plus,Save} from "lucide-react";
import {alerts} from "@/lib/alerts";
type Device={id:string;name:string;code?:string;location?:string|null};
const localNow=()=>venezuelaInput();
export default function DirectVisitForm({equipment}:{equipment?:Device}){
 const router=useRouter();
 const [open,setOpen]=useState(false),[busy,setBusy]=useState(false),[devices,setDevices]=useState<Device[]>([]),[id,setId]=useState(equipment?.id??""),[query,setQuery]=useState(""),[requestId,setRequestId]=useState("");
 const [outcome,setOutcome]=useState("RESOLVED");
 async function search(q:string){try{const r=await fetch("/api/equipos?limite=300&q="+encodeURIComponent(q));if(!r.ok)throw Error();setDevices((await r.json()).equipos??[]);}catch{await alerts.fire({icon:"error",title:"No se pudieron cargar los equipos"});}}
 function start(){setRequestId(Array.from(crypto.getRandomValues(new Uint8Array(12)),b=>b.toString(16).padStart(2,"0")).join(""));setOutcome("RESOLVED");setOpen(true);if(!equipment)void search("");}
 async function submit(e:React.FormEvent<HTMLFormElement>){e.preventDefault();const f=new FormData(e.currentTarget);setBusy(true);try{const r=await fetch("/api/visitas/directa",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({equipmentId:id,requestId,type:f.get("type"),arrival:venezuelaToISO(String(f.get("arrival"))),departure:venezuelaToISO(String(f.get("departure"))),issue:f.get("issue"),diagnosis:f.get("diagnosis"),work:f.get("work"),outcome,followUp:f.get("followUp")??"",notify:f.has("notify")})});const d=await r.json();if(!r.ok)throw Error(d.error||"No se pudo guardar.");setOpen(false);router.refresh();await alerts.fire({icon:"success",title:"Visita registrada",text:d.notificationQueued?"Notificación en cola.":"Intervención guardada."});}catch(e){await alerts.fire({icon:"error",title:"No se pudo registrar",text:e instanceof Error?e.message:"Error de conexión"});}finally{setBusy(false);}}
 const field={width:"100%",padding:"10px 12px",border:"1px solid #cbd5e1",borderRadius:10,marginTop:6};
 return <><button type="button" className="generate-button" onClick={start}><Plus size={16}/> Registrar visita realizada</button>{open&&<div style={{position:"fixed",inset:0,zIndex:1000,background:"rgba(10,25,45,.58)",display:"grid",placeItems:"center",padding:16}}><section role="dialog" aria-modal="true" aria-label="Registrar visita" style={{background:"white",borderRadius:16,padding:22,width:"100%",maxWidth:680,maxHeight:"90vh",overflowY:"auto"}}><h2 className="section-title">Registrar visita no programada</h2><p className="muted">El responsable será tu usuario. Los detalles técnicos son privados.</p><form onSubmit={submit} style={{display:"grid",gap:12}}>
 {equipment?<strong>{equipment.name}</strong>:<><label>Buscar equipo<input style={field} value={query} onChange={e=>setQuery(e.target.value)}/></label><button type="button" className="btn-ghost" onClick={()=>void search(query)}>Buscar</button><label>Equipo<select required style={field} value={id} onChange={e=>setId(e.target.value)}><option value="">Seleccionar equipo</option>{devices.map(d=><option key={d.id} value={d.id}>{d.name} · {d.code} · {d.location}</option>)}</select></label></>}
 <label>Tipo de servicio<select name="type" style={field}>{["Mantenimiento correctivo","Mantenimiento preventivo","Diagnóstico","Instalación","Configuración","Soporte técnico","Otro"].map(t=><option key={t}>{t}</option>)}</select></label>
 <div className="field-grid"><label>Llegada (Venezuela)<input required name="arrival" type="datetime-local" defaultValue={localNow()} style={field}/></label><label>Finalización (Venezuela)<input required name="departure" type="datetime-local" defaultValue={localNow()} style={field}/></label></div>
 {["issue","diagnosis","work"].map((n,i)=><label key={n}>{["Problema reportado","Diagnóstico","Trabajo realizado"][i]}<textarea name={n} required={n!=="diagnosis"} maxLength={2000} rows={3} style={field}/></label>)}
 <label>Resultado<select style={field} value={outcome} onChange={e=>setOutcome(e.target.value)}>{[["RESOLVED","Solucionado"],["PARTIAL","Parcial"],["FOLLOW_UP","Seguimiento"],["REPLACEMENT","Requiere repuestos"]].map(([v,t])=><option key={v} value={v}>{t}</option>)}</select></label>
 {outcome!=="RESOLVED"&&<label>Acciones pendientes<textarea required name="followUp" maxLength={2000} style={field}/></label>}
 <label><input type="checkbox" name="notify" defaultChecked/> Notificar al contacto de la sucursal</label><p className="muted">El administrador podrá publicar un resumen desde el historial del equipo.</p>
 <div style={{display:"flex",gap:8,flexWrap:"wrap"}}><button disabled={busy} className="generate-button"><Save size={15}/> Guardar visita</button><button type="button" disabled={busy} className="btn-ghost" onClick={()=>setOpen(false)}>Cancelar</button></div></form></section></div>}</>;
}
