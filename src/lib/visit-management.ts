export const canCloseVisit=(status:string)=>["PENDING","PROPOSED","AWAITING_CONFIRMATION","RESCHEDULE_REQUESTED","CONFIRMED"].includes(status);
export function whatsappNumber(value:string|null|undefined){
 const raw=(value??"").trim();if(!/^\+?[\d\s().-]+$/.test(raw))return null;
 let n=raw.replace(/\D/g,"");if(n.startsWith("00"))n=n.slice(2);
 if(/^04\d{9}$/.test(n))n="58"+n.slice(1);
 else if(/^4\d{9}$/.test(n))n="58"+n;
 if(!/^[1-9]\d{7,14}$/.test(n)||(!raw.startsWith("+")&&!raw.startsWith("00")&&!/^584\d{9}$/.test(n)))return null;
 if(n.startsWith("58")&&!/^584\d{9}$/.test(n))return null;
 return n;
}
