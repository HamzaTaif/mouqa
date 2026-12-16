const bytes=str=>Uint8Array.from(atob(str),c=>c.charCodeAt(0));
const sparrow=mountBird($('#guide canvas'),bytes(window.mauqaBird));
if(sparrow){
  $('#guide img').hidden=true;$('#guide canvas').hidden=false;
  for(const ev of ['mouseenter','focus','mouseleave','blur'])$('#guide').addEventListener(ev,()=>sparrow.setActive(ev==='focus'||ev==='mouseenter'));
}
mountSky($('#orbit'),bytes(window.mauqaSky),all('.star'));
delete window.mauqaBird;delete window.mauqaSky;
