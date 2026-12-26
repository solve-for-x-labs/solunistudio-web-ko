/* One request id per wording (WEB-138). Pressing send again with nothing changed keeps the id, so it stays one request.
   Any change gets a new id: the intake server returns the first record for a known id and drops the new text.
   The server also drops a new id for 15 minutes when email, problem, wanted result and current way are all the same,
   so a change elsewhere (a name, a budget) adds a short line that makes the new request arrive.
   Same rules as src/lib/intake-resend.ts; src/lib/intake-resend.test.mjs runs both. build.py puts this in front of start.js, try.js and launch.js. */
(function(root){
var SKIP={requestId:1,startedAt:1,formActiveMs:1,attribution:1,timezone:1}, MAX=5000;
function uid(){return root.crypto&&root.crypto.randomUUID?root.crypto.randomUUID():'intake-'+Date.now()+'-'+Math.random().toString(36).slice(2)}
function clean(v){return String(v||'').trim()}
root.Resend=function(note){
  var last=null, id='', n=0, mark='', seen={};
  return function(body){
    var said=JSON.stringify(body,function(k,v){return SKIP[k]?undefined:typeof v==='string'?v.trim():v});
    if(said!==last){
      var core='='+JSON.stringify([clean(body.email).toLowerCase(),clean(body.problem),clean(body.desiredOutcome),clean(body.currentFlow)]);
      last=said; id=uid(); n++; mark=seen[core]?'['+note+' '+n+']':''; seen[core]=1;
    }
    var out={}, k; for(k in body) out[k]=body[k];
    out.requestId=id;
    if(mark){
      var at=['currentFlow','desiredOutcome','problem'].filter(function(f){return clean(body[f]).length+mark.length+1<=MAX})[0];
      if(at) out[at]=(clean(body[at])+'\n'+mark).trim();
    }
    return out;
  };
};
})(typeof self!=='undefined'?self:globalThis);
/* 쓰던 양식 보고서 신청 칸 (k227695-12-24-1). 브라우저에 아무것도 저장하지 않는다. 어디서 왔는지는 from.js가 보낼 때 한 번 읽는다. */
(function(){
/* 무료 양식 쪽에서 #pump 처럼 업종을 달고 오면 그 견본을 먼저 보인다. 쪽은 맨 위에서 시작한다. */
var ex=document.getElementById('ex-'+location.hash.slice(1)); if(ex&&ex.name==='ex') ex.checked=true;
var f=document.getElementById('trf'); if(!f) return;
var D=JSON.parse(document.getElementById('trdata').textContent), T=D.f, msg=document.getElementById('trmsg'), go=document.getElementById('trgo');
var t0=null, resend=self.Resend(/^ko/.test(D.locale)?'\uACE0\uCCD0 \uB2E4\uC2DC \uBCF4\uB0B4\uC2E0 \uC2E0\uCCAD':'Edited and sent again');
/* 방문은 세지 않는다. 세는 요청의 접속 기록에 IP가 남지 않는 것을 본 뒤에만 켠다(재무 12-24, k227695-12-24-1). */
f.addEventListener('focusin',function(){if(t0===null)t0=performance.now()});
function v(n){return (f.elements[n].value||'').trim()}
var home=msg.previousElementSibling;
/* 안내 말은 고칠 칸 바로 아래에 둔다. 단추 아래에만 두면 화면이 칸으로 올라가 글이 화면 밖에 남는다. */
function fail(t,el){(el?el.closest('label'):home).after(msg); msg.textContent=t; if(el){el.focus({preventScroll:true}); el.closest('label').scrollIntoView({block:'center'})}}
/* 서버가 받지 못했을 때는 회사 메일 주소를 글로 같이 보인다. 메일 앱이 없는 컴퓨터에서도 옮겨 적을 수 있다. 누르면 적으신 답이 담긴다. */
function broken(){
  fail(T.fail); var a=document.createElement('a'); a.textContent=D.mail;
  a.href='mailto:'+D.mail+'?subject='+encodeURIComponent(T.fail_subject)+(v('answer')?'&body='+encodeURIComponent(v('answer')):'');
  msg.append(' ',a);
}
f.addEventListener('submit',function(e){
  e.preventDefault();
  if(go.disabled) return;
  if(!v('mail')) return fail(T.need_mail,f.elements.mail);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,63}$/.test(v('mail'))) return fail(T.bad_mail,f.elements.mail);
  if(!f.elements.consent.checked) return fail(T.need_consent,f.elements.consent);
  msg.textContent=''; go.disabled=true; go.textContent=T.sending;
  /* 답이 20초 안에 없으면 기다리지 않고 알린다. 그대로 다시 누르면 한 건이고, 고쳐 누르면 새 신청으로 간다(resend.js). */
  var ctl=self.AbortController?new AbortController():null, wait=ctl&&setTimeout(function(){ctl.abort()},20000);
  var body=resend({source:'service-trial',sourceApp:D.slug,email:v('mail'),problem:v('answer'),consent:true,hpToken:f.elements.hp.value,
      formActiveMs:t0===null?undefined:Math.round(performance.now()-t0),timezone:(Intl.DateTimeFormat().resolvedOptions().timeZone||''),locale:D.locale,
      attribution:self.CameFrom?self.CameFrom.get():undefined});
  fetch(D.api,{method:'POST',signal:ctl?ctl.signal:undefined,credentials:'omit',headers:{'Accept':'application/json','Content-Type':'application/json','Idempotency-Key':body.requestId},body:JSON.stringify(body)})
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
  .catch(function(e){if(e&&e.why) fail(e.why); else broken(); go.disabled=false; go.textContent=T.submit})
  .then(function(){clearTimeout(wait)});
});
})();
