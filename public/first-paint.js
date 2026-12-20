// Paints the page's background before the first frame, since the saved layout takes a while to load. main.tsx takes it off once the app has drawn its own.
// A file of its own, because extensions don't run scripts written inside the HTML. Reads what rememberPage and rememberBackground in platform.ts save.
try {
  const page =
    sessionStorage.getItem("page") ??
    JSON.parse(localStorage.getItem("ui.page"));
  const background = localStorage.getItem(`ui.background.${page}`);
  if (background)
    document.documentElement.style.background = JSON.parse(background);
} catch (err) {
  console.error("Couldn't paint the background early", err);
}
