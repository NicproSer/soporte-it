"use client";
import { useState } from "react";
import { alerts } from "@/lib/alerts";
import { ShieldCheck, Lock, Save, Eye } from "lucide-react";
const field={width:"100%",padding:"10px 12px",border:"1px solid #cbd5e1",borderRadius:10,marginTop:6,fontSize:14};
const button={background:"#1456c0",color:"#fff",border:0,borderRadius:9,padding:"10px 14px",fontWeight:700,marginRight:8,marginTop:8};
const empty = {username:"",password:"",bitlocker:"UNKNOWN",recoveryId:"",recoveryKey:""};
export default function CredentialsForm({uid}:{uid:string}) {
 const [value,setValue]=useState({...empty});

 const [visible,setVisible]=useState(false);
 const [opened,setOpened]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function submit(action:"read"|"write") {
  setBusy(true);setMessage("");
  const confirmation=await alerts.fire({title:"Confirmar identidad",input:"password",inputLabel:"Contraseña administrativa",inputAttributes:{autocomplete:"current-password"},showCancelButton:true,inputValidator:v=>v?undefined:"Introduce tu contraseña"});
  if(!confirmation.isConfirmed){setBusy(false);return;}
  const adminPassword=confirmation.value;
  try {
   const res=await fetch("/api/q/"+encodeURIComponent(uid)+"/credenciales",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({action,adminPassword,...(action==="write"?{secret:value}:{})})});
   const data=await res.json();
   if(!res.ok) throw new Error(data.error||"Error de seguridad.");
   if(action==="read"){setValue(data.secret??{...empty});setOpened(true);}
   else {setVisible(false);setOpened(false);setValue({...empty});setMessage("Credenciales guardadas.");await alerts.fire({icon:"success",title:"Credenciales guardadas"});}
  } catch(e){await alerts.fire({icon:"error",title:"No se pudo completar",text:e instanceof Error?e.message:"Error de conexión."});}
  finally{setBusy(false);}
 }
 return <section className="card" style={{marginTop:24}}>
  <h2 className="section-title"><ShieldCheck size={17} color="#1456c0"/> Credenciales y seguridad</h2>
  <p className="muted">Solo administradores. Confirma tu contraseña para consultar o guardar.</p>
  {!opened?<button style={button} type="button" disabled={busy} onClick={()=>void submit("read")}><Lock size={14}/> Desbloquear credenciales</button>:<>
   <div className="field-grid">
   <label>Usuario<input style={field} value={value.username} onChange={e=>setValue(v=>({...v,username:e.target.value}))}/></label>
   <label>Contraseña del equipo<input style={field} type={visible?"text":"password"} autoComplete="off" value={value.password} onChange={e=>setValue(v=>({...v,password:e.target.value}))}/></label>
   <label>BitLocker<select style={field} value={value.bitlocker} onChange={e=>setValue(v=>({...v,bitlocker:e.target.value,recoveryId:"",recoveryKey:""}))}><option value="UNKNOWN">Desconocido</option><option value="YES">Sí</option><option value="NO">No</option></select></label>
   {value.bitlocker==="YES"&&<><label>ID de recuperación<input style={field} value={value.recoveryId} onChange={e=>setValue(v=>({...v,recoveryId:e.target.value}))}/></label><label>Clave de recuperación<input style={field} type={visible?"text":"password"} value={value.recoveryKey} placeholder="000000-000000-..." onChange={e=>setValue(v=>({...v,recoveryKey:e.target.value}))}/></label></>}
   </div>
   <button style={button} type="button" onClick={()=>setVisible(v=>!v)}><Eye size={14}/> {visible?"Ocultar secretos":"Mostrar secretos"}</button><button style={button} type="button" disabled={busy} onClick={()=>void submit("write")}><Save size={14}/> Guardar credenciales</button>
   <button style={button} type="button" disabled={busy} onClick={()=>{setOpened(false);setValue({...empty});setVisible(false);}}>Ocultar</button>
  </>}
  <p role="status">{message}</p>
 </section>;
}
