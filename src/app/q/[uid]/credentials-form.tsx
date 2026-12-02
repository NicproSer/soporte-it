"use client";
import { useState } from "react";
const empty = {username:"",password:"",bitlocker:"UNKNOWN",recoveryId:"",recoveryKey:""};
export default function CredentialsForm({uid}:{uid:string}) {
 const [value,setValue]=useState({...empty});
 const [adminPassword,setAdminPassword]=useState("");
 const [visible,setVisible]=useState(false);
 const [opened,setOpened]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 async function submit(action:"read"|"write") {
  setBusy(true);setMessage("");
  try {
   const res=await fetch("/api/q/"+encodeURIComponent(uid)+"/credenciales",{method:"POST",headers:{"Content-Type":"application/json"},cache:"no-store",body:JSON.stringify({action,adminPassword,...(action==="write"?{secret:value}:{})})});
   const data=await res.json();
   if(!res.ok) throw new Error(data.error||"Error de seguridad.");
   if(action==="read"){setValue(data.secret??{...empty});setOpened(true);}
   else {setVisible(false);setOpened(false);setValue({...empty});setMessage("Credenciales guardadas.");}
  } catch(e){setMessage(e instanceof Error?e.message:"Error de conexión.");}
  finally{setAdminPassword("");setBusy(false);}
 }
 return <section className="card" style={{marginTop:24}}>
  <h2 className="section-title">Credenciales y seguridad</h2>
  <p className="muted">Solo administradores. Confirma tu contraseña para consultar o guardar.</p>
  <label>Contraseña del administrador<input type="password" autoComplete="current-password" value={adminPassword} onChange={e=>setAdminPassword(e.target.value)}/></label>
  {!opened?<button type="button" disabled={busy||!adminPassword} onClick={()=>void submit("read")}>Desbloquear credenciales</button>:<>
   <div className="field-grid">
   <label>Usuario<input value={value.username} onChange={e=>setValue(v=>({...v,username:e.target.value}))}/></label>
   <label>Contraseña del equipo<input type={visible?"text":"password"} autoComplete="off" value={value.password} onChange={e=>setValue(v=>({...v,password:e.target.value}))}/></label>
   <label>BitLocker<select value={value.bitlocker} onChange={e=>setValue(v=>({...v,bitlocker:e.target.value,recoveryId:"",recoveryKey:""}))}><option value="UNKNOWN">Desconocido</option><option value="YES">Sí</option><option value="NO">No</option></select></label>
   {value.bitlocker==="YES"&&<><label>ID de recuperación<input value={value.recoveryId} onChange={e=>setValue(v=>({...v,recoveryId:e.target.value}))}/></label><label>Clave de recuperación<input type={visible?"text":"password"} value={value.recoveryKey} placeholder="000000-000000-..." onChange={e=>setValue(v=>({...v,recoveryKey:e.target.value}))}/></label></>}
   </div>
   <button type="button" onClick={()=>setVisible(v=>!v)}>{visible?"Ocultar secretos":"Mostrar secretos"}</button><button type="button" disabled={busy||!adminPassword} onClick={()=>void submit("write")}>Guardar credenciales</button>
   <button type="button" disabled={busy} onClick={()=>{setOpened(false);setValue({...empty});setAdminPassword("");}}>Ocultar</button>
  </>}
  <p role="status">{message}</p>
 </section>;
}
