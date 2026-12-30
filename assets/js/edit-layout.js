/* The shortcode button in the bar above the document form: click to copy. */
(function () {
  var el = document.querySelector(".bplde-topbar__code");
  if (!el) return;

  var text = el.getAttribute("data-clipboard-text");
  var timer;

  function fallbackCopy() {
    var input = document.createElement("textarea");
    input.value = text;
    document.body.appendChild(input);
    input.select();
    document.execCommand("copy");
    document.body.removeChild(input);
  }

  el.addEventListener("click", function (e) {
    e.preventDefault();
    if (navigator.clipboard && window.isSecureContext) {
      navigator.clipboard.writeText(text).catch(fallbackCopy);
    } else {
      fallbackCopy();
    }

    clearTimeout(timer);
    el.classList.add("is-copied");
    el.textContent = window.bpldeEditLayout.copied;
    timer = setTimeout(function () {
      el.classList.remove("is-copied");
      el.textContent = text;
    }, 2000);
  });
})();
