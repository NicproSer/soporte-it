import {prisma} from "@/lib/prisma";
import {sendClosureCustomerEmail} from "@/lib/mail";
import {closureMessage,isClosureOutcome} from "@/lib/visit-outcomes";
export async function deliverClosure(id:string){
 const v=await prisma.visitRequest.findUnique({where:{id},include:{equipment:{include:{branch:true}}}});
 if(!v||!v.closureEmailTo||!isClosureOutcome(v.outcome)||!["COMPLETED","CANCELLED"].includes(v.status))return false;
 const attempt=new Date();
 const claim=await prisma.visitRequest.updateMany({where:{id,closureEmailStatus:{in:["PENDING","FAILED"]}},data:{closureEmailStatus:"SENDING",closureEmailAttemptAt:attempt}});
 if(!claim.count)return false;
 try{await sendClosureCustomerEmail({id,customerName:v.equipment?.branch?.contactEmail===v.closureEmailTo?(v.equipment.branch.contactName||v.customerName):(v.contactName||v.customerName),email:v.closureEmailTo,...closureMessage(v.outcome,v.serviceMode),publicNotes:v.closurePublicNotes??""});}
 catch{await prisma.visitRequest.updateMany({where:{id,closureEmailStatus:"SENDING",closureEmailAttemptAt:attempt},data:{closureEmailStatus:"FAILED"}});return false;}
 await prisma.visitRequest.updateMany({where:{id,closureEmailStatus:"SENDING",closureEmailAttemptAt:attempt},data:{closureEmailStatus:"SENT"}});return true;
}
