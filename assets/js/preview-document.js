/* Report the rendered height so the editor can size the preview iframe to its content. */
(function () {
  var origin = window.bpldePreviewDocument.origin;
  var last = 0;

  function send() {
    var height = Math.ceil(document.documentElement.scrollHeight);
    if (!height || Math.abs(height - last) < 4) return;
    last = height;
    try {
      window.parent.postMessage({ type: "bplde-preview-height", height: height }, origin);
    } catch (e) {}
  }

  window.addEventListener("load", send);
  [200, 800, 2000, 4000].forEach(function (delay) {
    setTimeout(send, delay);
  });
  if (window.ResizeObserver) {
    new window.ResizeObserver(send).observe(document.body);
  }
})();
