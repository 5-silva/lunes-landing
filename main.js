/* Lunes · landing
   1) Aparición de secciones al entrar en pantalla (IntersectionObserver).
   2) Escenas sticky: el scroll dentro de cada [data-scene] se convierte en un paso 1..N
      (atributo data-step) y en --progress (0..1) para el CSS. Sin dependencias. */
(function () {
  'use strict';

  document.documentElement.classList.remove('no-js');

  /* ---- 1. Aparición ---- */
  var revealTargets = document.querySelectorAll('[data-reveal]');
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      for (var i = 0; i < entries.length; i++) {
        if (entries[i].isIntersecting) {
          entries[i].target.classList.add('is-visible');
          io.unobserve(entries[i].target);
        }
      }
    }, { threshold: 0.12, rootMargin: '0px 0px -6% 0px' });
    for (var r = 0; r < revealTargets.length; r++) io.observe(revealTargets[r]);
  } else {
    for (var k = 0; k < revealTargets.length; k++) revealTargets[k].classList.add('is-visible');
  }

  /* ---- 2. Escenas ---- */
  var scenes = [];
  var sceneEls = document.querySelectorAll('[data-scene]');
  for (var e = 0; e < sceneEls.length; e++) {
    scenes.push({ el: sceneEls[e], steps: parseInt(sceneEls[e].getAttribute('data-steps'), 10) || 1, step: 0 });
  }

  function update() {
    var vh = window.innerHeight;
    var i, scene;
    // Primero todas las lecturas de layout, después todas las escrituras (evita reflows forzados).
    for (i = 0; i < scenes.length; i++) {
      scenes[i].rect = scenes[i].el.getBoundingClientRect();
    }
    for (i = 0; i < scenes.length; i++) {
      scene = scenes[i];
      var distance = scene.rect.height - vh;      // recorrido durante el que el escenario está fijo
      var progress = distance > 0 ? -scene.rect.top / distance : 1;
      if (progress < 0) progress = 0;
      if (progress > 1) progress = 1;
      var step = Math.min(scene.steps, Math.floor(progress * scene.steps) + 1);
      if (step !== scene.step) {
        scene.step = step;
        scene.el.setAttribute('data-step', String(step));
      }
      scene.el.style.setProperty('--progress', progress.toFixed(4));
    }
  }

  var scheduled = false;
  function schedule() {
    if (scheduled) return;
    scheduled = true;
    window.requestAnimationFrame(function () {
      scheduled = false;
      update();
    });
  }

  if (scenes.length) {
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    schedule(); // la primera lectura se hace en el siguiente frame, después del primer pintado
  }
})();
