/* 쓰던 양식 보고서 신청 칸 (k227695-12-24-1). 브라우저에 아무것도 저장하지 않는다. 어디서 왔는지는 from.js가 보낼 때 한 번 읽는다. */
(function(){
/* 무료 양식 쪽에서 #pump 처럼 업종을 달고 오면 그 견본을 먼저 보인다. 쪽은 맨 위에서 시작한다. */
var ex=document.getElementById('ex-'+location.hash.slice(1)); if(ex&&ex.name==='ex') ex.checked=true;
var f=document.getElementById('trf'); if(!f) return;
var D=JSON.parse(document.getElementById('trdata').textContent), T=D.f, msg=document.getElementById('trmsg'), go=document.getElementById('trgo');
var t0=null, rid=(window.crypto&&crypto.randomUUID)?crypto.randomUUID():('tr-'+Date.now()+'-'+Math.random().toString(36).slice(2));
/* 방문은 세지 않는다. 세는 요청의 접속 기록에 IP가 남지 않는 것을 본 뒤에만 켠다(재무 12-24, k227695-12-24-1). */
f.addEventListener('focusin',function(){if(t0===null)t0=performance.now()});
function v(n){return (f.elements[n].value||'').trim()}
var home=msg.previousElementSibling;
/* 안내 말은 고칠 칸 바로 아래에 둔다. 단추 아래에만 두면 화면이 칸으로 올라가 글이 화면 밖에 남는다. */
function fail(t,el){(el?el.closest('label'):home).after(msg); msg.textContent=t; if(el){el.focus({preventScroll:true}); el.closest('label').scrollIntoView({block:'center'})}}
f.addEventListener('submit',function(e){
  e.preventDefault();
  if(go.disabled) return;
  if(!v('mail')) return fail(T.need_mail,f.elements.mail);
  if(!/^[^\s@]+@[^\s@]+\.[^\s@]{2,63}$/.test(v('mail'))) return fail(T.bad_mail,f.elements.mail);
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
