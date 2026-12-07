/* Loads Mona's rig and the shared animation engine. */
(function () {
  document.body.classList.add('skin-mona');
  window.QQ_SKIN = 'mona';
  ['cat/rig.js', 'keyboard.js', 'sound.js', 'mic.js', 'cat/pet.js'].forEach((f) => {
    const s = document.createElement('script');
    s.src = f;
    s.async = false; // keep execution order
    document.body.appendChild(s);
  });
})();
