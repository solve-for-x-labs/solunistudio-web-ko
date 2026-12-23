/* 쓰던 양식 보고서 신청 칸 (k227695-12-24-1). 브라우저에 아무것도 저장하지 않는다. 어디서 왔는지는 from.js가 보낼 때 한 번 읽는다. */
(function(){
var f=document.getElementById('trf'); if(!f) return;
var D=JSON.parse(document.getElementById('trdata').textContent), T=D.f, msg=document.getElementById('trmsg'), go=document.getElementById('trgo');
var t0=null, rid=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('tr-'+Date.now()+'-'+Math.random().toString(36).slice(2));
/* 방문은 횟수만 센다. 우리가 확인하러 여는 것(?own=1)과 맥 미리보기는 세지 않는다. */
if(!new URLSearchParams(location.search).has('own')&&!/^(127\.|localhost$)/.test(location.hostname))
  fetch(D.visit,{method:'POST',credentials:'omit',keepalive:true,headers:{'Content-Type':'application/json'},body:JSON.stringify({trial:D.slug})}).catch(function(){});
f.addEventListener('focusin',function(){if(t0===null)t0=performance.now()});
function v(n){return (f.elements[n].value||'').trim()}
function fail(t,el){msg.textContent=t; if(el) el.focus()}
f.addEventListener('submit',function(e){
  e.preventDefault();
  if(go.disabled) return;
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,63}$/.test(v('mail'))) return fail(T.need_mail,f.elements.mail);
  if(!f.elements.consent.checked) return fail(T.need_consent,f.elements.consent);
  msg.textContent=''; go.disabled=true; go.textContent=T.sending;
  fetch(D.api,{method:'POST',credentials:'omit',headers:{'Accept':'application/json','Content-Type':'application/json','Idempotency-Key':rid},
    body:JSON.stringify({requestId:rid,source:'service-trial',sourceApp:D.slug,email:v('mail'),problem:v('answer'),consent:true,hpToken:f.elements.hp.value,
      formActiveMs:t0===null?undefined:Math.round(performance.now()-t0),timezone:(Intl.DateTimeFormat().resolvedOptions().timeZone||''),locale:D.locale,
      attribution:self.CameFrom?self.CameFrom.get():undefined})})
  .then(function(r){return r.json().then(function(j){return {ok:r.ok,j:j}})})
  .then(function(x){
    if(!x.ok||!x.j.success){ /* 서버가 까닭을 알려 주면(너무 빨리 보냄, 주소가 이상함) 그 글을 보인다 */
      var why=Object.keys(x.j.fieldErrors||{}).map(function(k){return x.j.fieldErrors[k]}).join(' '), err=new Error('fail'); err.why=why; throw err;
    }
    var h=document.getElementById('trh'), p=document.getElementById('trlead'), sent=x.j.emailVerificationStatus==='EMAIL_VERIFICATION_SENT';
    h.textContent=T.done_h;
    p.textContent=(sent?T.done_sent:T.done).replace('{m}',x.j.maskedEmail||v('mail')).replace('{id}',x.j.intakeId||'');
    f.hidden=true; h.focus();
  })
  .catch(function(e){fail(e&&e.why||T.fail); go.disabled=false; go.textContent=T.submit});
});
})();
