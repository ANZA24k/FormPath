import { createClient, isSuccessful } from "genlayer-js";
import { studionet } from "genlayer-js/chains";
import { asObject, addressPattern } from "./evidence.js";

export const readClient = createClient({ chain: studionet });
let wallet = null;
let account = "";
export function walletAddress(){return account;}
export function clearWallet(){wallet=null;account="";}
export async function connectWallet(){
  if(!window.ethereum)throw Error("MetaMask is not available in this browser. Use the Studio wallet workflow, or open this app in a browser with a wallet.");
  const accounts=await window.ethereum.request({method:"eth_requestAccounts"});
  if(!accounts?.length || !addressPattern.test(accounts[0]))throw Error("No wallet account was provided.");
  account=accounts[0];
  const nextAccount=account;
  const nextWallet=createClient({chain:studionet,account:nextAccount,provider:window.ethereum});
  await nextWallet.connect("studionet");
  account=nextAccount;wallet=nextWallet;
  return account;
}
export function contractAddress(){
  const configured=import.meta.env.VITE_CONTRACT_ADDRESS || sessionStorage.getItem("formpath.contract") || "";
  if(!addressPattern.test(configured))throw Error("Set the verified FormPath contract address in Network settings.");
  return configured;
}
export async function readReview(id){
  return asObject(await readClient.readContract({address:contractAddress(),functionName:"get_review",args:[String(id)]}));
}
export async function readReceipt(id,seq){
  return asObject(await readClient.readContract({address:contractAddress(),functionName:"get_receipt",args:[String(id),seq]}));
}
export async function readCount(){
  return Number(await readClient.readContract({address:contractAddress(),functionName:"get_count",args:[]}));
}
export async function write(functionName,args,onStage){
  if(!wallet || !account)throw Error("Connect MetaMask first, or execute this method with your Studio built-in wallet.");
  const write={address:contractAddress(),functionName,args};
  await wallet.connect("studionet");
  onStage({stage:"ESTIMATING",method:functionName});
  const estimate=await wallet.estimateTransactionFeesForWrite(write);
  onStage({stage:"AWAITING_SIGNATURE",method:functionName,fee:estimate.feeValue.toString()});
  const hash=await wallet.writeContract({...write,fees:{distribution:estimate.distribution,feeValue:estimate.feeValue}});
  const pending={hash,args,method:functionName,contract:contractAddress(),stage:"SUBMITTED",time:new Date().toISOString()};
  localStorage.setItem("formpath.pending",JSON.stringify(pending));
  onStage(pending);
  return await settle(pending,onStage);
}
export async function settle(pending,onStage){
  // Never turn a polling timeout into a failed transaction. Persist the hash for resumption.
  onStage({...pending,stage:"AWAITING_DECISION"});
  const decision=await readClient.waitForDecision({hash:pending.hash,interval:2500,retries:72});
  if(!isSuccessful(decision)){
    const rejected={...pending,stage:"REJECTED",receipt:decision};
    onStage(rejected);
    localStorage.removeItem("formpath.pending");
    throw Error("Contract execution did not succeed. Inspect the transaction receipt for details.");
  }
  onStage({...pending,stage:"ACCEPTED",receipt:decision});
  const receipt=await readClient.waitForFinalization({hash:pending.hash,interval:2500,retries:120});
  if(!isSuccessful(receipt)){
    localStorage.removeItem("formpath.pending"); onStage({...pending,stage:"REJECTED",receipt});
    throw Error("Transaction finalized without successful execution.");
  }
  localStorage.removeItem("formpath.pending");
  onStage({...pending,stage:"FINALIZED",receipt});
  return receipt;
}
