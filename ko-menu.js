/* 솔유니 스튜디오 파이썬 쪽의 휴대폰 메뉴 단추 (Next 쪽 XrHeader 와 같은 움직임) */
(function(){
var b=document.querySelector('.xr-menu-btn'), n=document.getElementById('xr-nav'); if(!b||!n) return;
function set(o){n.toggleAttribute('data-open',o); b.setAttribute('aria-expanded',o); b.setAttribute('aria-label',o?'메뉴 닫기':'메뉴 열기'); b.firstElementChild.textContent=o?'×':'≡'}
b.addEventListener('click',function(){set(!n.hasAttribute('data-open'))});
n.addEventListener('click',function(){set(false)});
document.addEventListener('keydown',function(e){if(e.key==='Escape') set(false)});
})();
