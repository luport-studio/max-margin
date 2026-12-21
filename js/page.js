(function(){
  var d=document.documentElement;

  /* Sprache: DE/EN, gemerkt unter luport-lang, folgt auch der Host-Seite */
  function setLang(l){
    if(l!=='de'&&l!=='en')return;
    d.lang=l;
    try{localStorage.setItem('luport-lang',l);}catch(e){}
    [].forEach.call(document.querySelectorAll('[data-set-lang]'),function(b){
      b.setAttribute('aria-pressed',b.getAttribute('data-set-lang')===l?'true':'false');
    });
    [].forEach.call(document.querySelectorAll('img[data-alt-'+l+']'),function(i){i.alt=i.getAttribute('data-alt-'+l);});
    document.title='Max Margin – Behind every price tag is a business model';
  }
  [].forEach.call(document.querySelectorAll('[data-set-lang]'),function(b){
    b.addEventListener('click',function(){setLang(b.getAttribute('data-set-lang'));});
  });
  window.addEventListener('message',function(e){
    if(e.source===window.parent&&e.data&&e.data.type==='luport:lang')setLang(e.data.lang);
  });
  setLang(d.lang);
})();
