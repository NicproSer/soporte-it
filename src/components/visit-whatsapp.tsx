import {MessageCircle} from "lucide-react";
import {whatsappNumber} from "@/lib/visit-management";
export default function VisitWhatsapp({branchPhone,phone,branchName,contactName,equipment,date}:{branchPhone?:string|null;phone?:string|null;branchName?:string|null;contactName:string;equipment?:string|null;date?:Date|null}){
 const primary=whatsappNumber(branchPhone),number=primary||whatsappNumber(phone);if(!number)return null;
 const name=primary?branchName||contactName:contactName;
 const when=date?new Intl.DateTimeFormat("es-VE",{dateStyle:"long",timeStyle:"short",timeZone:"America/Caracas"}).format(date):null;
 const message="Hola, "+name+". Le contactamos de Soporte IT por su solicitud de asistencia"+(equipment?" para "+equipment:"")+". "+(when?"El horario registrado es "+when+" (Venezuela). ¿Podría confirmar su disponibilidad?":"¿Podríamos coordinar un horario de atención?");
 return <a className="propose-button" style={{color:"#166534"}} href={"https://wa.me/"+number+"?text="+encodeURIComponent(message)} target="_blank" rel="noopener noreferrer"><MessageCircle size={15}/> Hablar por WhatsApp</a>;
}
