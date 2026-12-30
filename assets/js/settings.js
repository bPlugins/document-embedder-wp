/**
 * Settings screen: asks before a link with data-bplde-confirm is followed (Reset Insights data).
 */
document.addEventListener("click", function (event) {
  var link = event.target.closest && event.target.closest("[data-bplde-confirm]");

  if (link && !window.confirm(link.getAttribute("data-bplde-confirm"))) {
    event.preventDefault();
  }
});
