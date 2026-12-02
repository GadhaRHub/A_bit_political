// Shared tab bar. Add or rename tabs here; every page includes <nav id="tabs"> and this script.
(function () {
  const TABS = [
    ["index.html", "Home"],
    ["seats.html", "Seats won"],
    ["states.html", "Seats by state"],
    ["votes.html", "Vote share"],
    ["delimitation.html", "Delimitation"],
    ["learn.html", "How Parliament works"],
  ];
  const nav = document.getElementById("tabs");
  if (!nav) return;
  const here = location.pathname.split("/").pop() || "index.html";
  nav.className = "tabs";
  nav.setAttribute("aria-label", "Site");
  nav.innerHTML = TABS.map(([href, label]) =>
    `<a href="${href}"${href === here ? ' aria-current="page"' : ""}>${label}</a>`).join("");
})();
