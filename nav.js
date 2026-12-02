// Shared tab bar. Add or rename tabs here; every page includes <nav id="tabs"> and this script.
(function () {
  const TABS = [
    ["index.html", "Home"],
    ["learn.html", "How Parliament works"],
    ["seats.html", "Seats"],
    ["votes.html", "Vote share"],
    ["states.html", "Seats by state"],
    ["members.html", "Members"],
    ["changes.html", "What's changed"],
    ["promises.html", "Promises tracker"],
    ["delimitation.html", "Delimitation"],
  ];
  const nav = document.getElementById("tabs");
  if (!nav) return;
  const here = location.pathname.split("/").pop() || "index.html";
  nav.className = "tabs";
  nav.setAttribute("aria-label", "Site");
  nav.innerHTML = TABS.map(([href, label]) =>
    `<a href="${href}"${href === here ? ' aria-current="page"' : ""}>${label}</a>`).join("");
})();
