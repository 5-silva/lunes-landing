/* Lunes · landing
   1) Aparición de secciones al entrar en pantalla (IntersectionObserver).
   2) Escenas sticky: el scroll dentro de cada [data-scene] se convierte en un paso 1..N
      (atributo data-step) y en --progress (0..1) para el CSS. Sin dependencias.
   3) Flujo: una escena con data-flow="<media query>" deja de ser fija mientras la consulta se cumple
      (clase is-flow; el CSS muestra todos sus pasos apilados y el cálculo de pasos la ignora).
   4) Riel: los botones [data-rail-step] de una escena llevan la ventana al centro del paso que indican
      y aria-current="step" sigue al paso activo. */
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
    var scene = { el: sceneEls[e], steps: parseInt(sceneEls[e].getAttribute('data-steps'), 10) || 1, step: 0, flow: false };
    scenes.push(scene);
    if (sceneEls[e].hasAttribute('data-flow')) watchFlow(scene, sceneEls[e].getAttribute('data-flow'));
  }

  /* ---- 3. Flujo ---- */
  // Mientras la media query se cumple, la escena lleva la clase is-flow y no participa en el cálculo de pasos.
  function watchFlow(scene, query) {
    if (!window.matchMedia) return;
    var mq = window.matchMedia(query);
    function apply(matches) {
      scene.flow = matches;
      scene.step = 0; // al volver a modo fijo, el siguiente update vuelve a escribir data-step
      scene.el.classList.toggle('is-flow', matches);
      schedule();
    }
    apply(mq.matches);
    if (mq.addEventListener) mq.addEventListener('change', function (ev) { apply(ev.matches); });
    else if (mq.addListener) mq.addListener(function (ev) { apply(ev.matches); }); // Safari < 14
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
      if (scene.flow) continue;                    // en flujo no hay pasos: data-step queda sin uso
      var distance = scene.rect.height - vh;      // recorrido durante el que el escenario está fijo
      var progress = distance > 0 ? -scene.rect.top / distance : 1;
      if (progress < 0) progress = 0;
      if (progress > 1) progress = 1;
      var step = Math.min(scene.steps, Math.floor(progress * scene.steps) + 1);
      if (step !== scene.step) {
        scene.step = step;
        scene.el.setAttribute('data-step', String(step));
        syncRail(scene);
      }
      scene.el.style.setProperty('--progress', progress.toFixed(4));
    }
  }

  /* ---- 4. Riel ---- */
  // Al pulsar un segmento, la ventana va al centro del paso k: el mismo punto que usa update() para decidir el paso.
  // El desplazamiento es suave por scroll-behavior del documento (que ya respeta prefers-reduced-motion).
  for (var s = 0; s < scenes.length; s++) bindRail(scenes[s]);

  function bindRail(scene) {
    var buttons = scene.el.querySelectorAll('[data-rail-step]');
    if (!buttons.length) return;
    scene.rail = buttons;
    for (var b = 0; b < buttons.length; b++) {
      buttons[b].addEventListener('click', function (ev) {
        var k = parseInt(ev.currentTarget.getAttribute('data-rail-step'), 10) - 1;
        var top = scene.el.getBoundingClientRect().top + window.pageYOffset;
        var distance = scene.el.offsetHeight - window.innerHeight;
        window.scrollTo(0, Math.round(top + distance * ((k + 0.5) / scene.steps)));
      });
    }
  }

  // aria-current="step" en el segmento del paso activo (el color lo pone el CSS a partir de data-step)
  function syncRail(scene) {
    if (!scene.rail) return;
    for (var i = 0; i < scene.rail.length; i++) {
      if (parseInt(scene.rail[i].getAttribute('data-rail-step'), 10) === scene.step) scene.rail[i].setAttribute('aria-current', 'step');
      else scene.rail[i].removeAttribute('aria-current');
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
