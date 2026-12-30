/* 솔유니 스튜디오 한국어 홈페이지의 방문 세기 (order_id: brandweb-12-24-2).
   보내는 것은 셋뿐이다: 어느 쪽인지, 어디서 왔는지의 갈래(찾기·다른 사이트·우리 다른 곳·바로·안에서), 무엇을 했는지의 갈래.
   쿠키나 저장 칸을 쓰지 않고, 들어온 곳의 주소와 찾은 말은 보내지 않는다. 브라우저의 '추적 안 함'을 켠 분은 세지 않는다.
   모든 쪽에 넣는 곳: scripts/publish-soluni.py. 우리가 확인하러 열 때는 주소 뒤에 ?own=1 을 붙인다. */
(function(root){
var SEARCH=/^((www|m|cn)\.)?(google\.[a-z.]{2,6}|bing\.com|duckduckgo\.com|ecosia\.org|baidu\.com)$|^([a-z0-9-]+\.)*search\.(naver|daum|yahoo|brave)\.(com|net|co\.jp)$|^search\.zum\.com$|^yandex\.[a-z.]+$/;
var OURS=/(^|\.)(solve-for-x\.net|solunistudio\.com)$/;
var ACTS={check_start:1,check_done:1,check_apply:1};
function from(referrer,loc){
  if(/[?&]via=search(&|$)/.test(loc.search)) return 'search'; // 옛 주소를 거쳐 온 찾기(scripts/split-site.mjs)
  var h=''; try{h=new URL(referrer).hostname.toLowerCase()}catch(_){return 'direct'}
  return h===loc.hostname?'inside':SEARCH.test(h)?'search':OURS.test(h)?'ours':'site';
}
root.SoluniCount={from:from};
if(typeof document==='undefined') return;
var nav=root.navigator;
if(/[?&]own\b/.test(root.location.search)||nav.globalPrivacyControl||nav.doNotTrack==='1') return;
/* 사람이 연 것만 센다(12-30). 서버에서도 거르게 해 두었지만, 서버 앞을 지나며 이름표가 바뀌는지 로봇이 그대로 세어졌다. 여기서 보고 아무것도 보내지 않는다.
   저절로 도는 브라우저, 검색 로봇, 우리 작업 창의 브라우저(Claude 앱), 다른 쪽 안에 끼워 넣은 화면(일하는 팀의 3D). 본 이름표는 보내지도 적지도 않는다. */
if(nav.webdriver||/bot|crawl|spider|slurp|yeti|headless|lighthouse|preview|claude\//i.test(nav.userAgent||'')||(root.top&&root.top!==root.self)) return;
var came=from(document.referrer,root.location), last='';
function send(act){
  root.fetch('https://ops.solve-for-x.net/api/intake/service-trial/visit',{method:'POST',headers:{'Content-Type':'application/json'},credentials:'omit',referrerPolicy:'no-referrer',keepalive:true,
    body:JSON.stringify({page:last,from:came,act:act})}).catch(function(){});
}
function open(){
  var p=root.location.pathname.replace(/(index\.html)?$/,'').replace(/\/?$/,'/');
  if(p===last) return;
  if(last) came='inside';
  last=p; send('open');
}
/* 메뉴로 옮겨 다닐 때는 쪽을 새로 받지 않으므로 주소가 바뀌는 것을 본다. */
var push=root.history.pushState;
root.history.pushState=function(){var r=push.apply(this,arguments); setTimeout(open,0); return r};
root.addEventListener('popstate',function(){setTimeout(open,0)});
root.addEventListener('soluni-count',function(e){if(ACTS[e.detail]) send(e.detail)});
/* 옛 주소가 붙인 표시는 주소에서 지운다. 쪽이 다 열리기 전에 지우면 화면 프로그램(Next)이 되돌려 놓으므로 그 뒤에 지운다. */
function clean(){
  var l=root.location; if(!/[?&]via=search(&|$)/.test(l.search)) return;
  root.history.replaceState(root.history.state,'',l.pathname+l.search.replace(/([?&])via=search(&|$)/,function(_,a,b){return b?a:''})+l.hash);
}
root.addEventListener('load',function(){setTimeout(clean,800)});
open();
})(typeof window!=='undefined'?window:globalThis);
