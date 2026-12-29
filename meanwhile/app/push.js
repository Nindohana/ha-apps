'use strict';
// Notifications web push, sans dépendance : chiffrement aes128gcm (RFC 8291) et signature VAPID (RFC 8292).
const crypto=require('crypto');
const b64=b=>Buffer.from(b).toString('base64url'),un=s=>Buffer.from(String(s),'base64url');
// services de notification des navigateurs ; aucune autre adresse n'est contactée
const HOSTS=/^(fcm\.googleapis\.com|[a-z0-9.-]+\.push\.apple\.com|[a-z0-9.-]+\.push\.services\.mozilla\.com|[a-z0-9.-]+\.notify\.windows\.com)$/;
function newKeys(){const e=crypto.createECDH('prime256v1');e.generateKeys();return{pub:b64(e.getPublicKey()),priv:b64(e.getPrivateKey())}}
function valid(s,test){try{const u=new URL(s.endpoint);return(test||(u.protocol==='https:'&&!u.port&&HOSTS.test(u.hostname)))&&s.endpoint.length<1000&&un(s.keys.p256dh).length===65&&un(s.keys.auth).length===16}catch{return false}}
const hkdf=(salt,ikm,info,n)=>Buffer.from(crypto.hkdfSync('sha256',ikm,salt,info,n));
function encrypt(text,keys){
 const theirs=un(keys.p256dh),auth=un(keys.auth),e=crypto.createECDH('prime256v1');e.generateKeys();
 const mine=e.getPublicKey(),salt=crypto.randomBytes(16);
 const ikm=hkdf(auth,e.computeSecret(theirs),Buffer.concat([Buffer.from('WebPush: info\0'),theirs,mine]),32);
 const key=hkdf(salt,ikm,Buffer.from('Content-Encoding: aes128gcm\0'),16),nonce=hkdf(salt,ikm,Buffer.from('Content-Encoding: nonce\0'),12);
 const c=crypto.createCipheriv('aes-128-gcm',key,nonce),head=Buffer.alloc(21);salt.copy(head);head.writeUInt32BE(4096,16);head[20]=65;
 return Buffer.concat([head,mine,c.update(Buffer.concat([Buffer.from(text),Buffer.from([2])])),c.final(),c.getAuthTag()])}
function vapid(endpoint,k,subject){
 const pub=un(k.pub),key=crypto.createPrivateKey({format:'jwk',key:{kty:'EC',crv:'P-256',x:b64(pub.subarray(1,33)),y:b64(pub.subarray(33)),d:k.priv}});
 const t=b64('{"typ":"JWT","alg":"ES256"}')+'.'+b64(JSON.stringify({aud:new URL(endpoint).origin,exp:Math.floor(Date.now()/1e3)+12*3600,sub:subject}));
 return`vapid t=${t}.${b64(crypto.sign('sha256',Buffer.from(t),{key,dsaEncoding:'ieee-p1363'}))}, k=${k.pub}`}
// renvoie le code HTTP ; 404 et 410 veulent dire que l'appareil n'est plus abonné
async function send(sub,data,k,subject){
 const r=await fetch(sub.endpoint,{method:'POST',signal:AbortSignal.timeout(15e3),redirect:'error',headers:{authorization:vapid(sub.endpoint,k,subject),'content-encoding':'aes128gcm','content-type':'application/octet-stream',ttl:'86400',urgency:'normal'},body:encrypt(JSON.stringify(data),sub.keys)});
 await r.arrayBuffer().catch(()=>{});return r.status}
module.exports={newKeys,valid,send,encrypt,vapid};
