// mattelab.no – sider som har flyttet. <p data-videre="ny.html"> sender videre med en gang,
// og tar med det som står etter ? og #. Uten JavaScript står det en lenke på siden.
const el = document.querySelector("[data-videre]");
if (el) location.replace(new URL(el.dataset.videre, location.href).pathname + location.search + location.hash);
