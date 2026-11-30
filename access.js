/* Access key state shared by every page. The homepage asks for the key. Other pages call
   siteAccess.guard() from <head> and send visitors who have not entered the key in this tab
   to the homepage, which brings them back after the key is accepted.
   This static site uses a client-side gate for casual visitors. */
const siteAccess = (() => {
  // Set to false to open the whole site without the access key.
  const enabled = true;
  const storageKey = "site-access";

  function granted() {
    if (!enabled) return true;
    try {
      return sessionStorage.getItem(storageKey) === "granted";
    } catch {
      return false;
    }
  }

  function grant() {
    try {
      sessionStorage.setItem(storageKey, "granted");
    } catch {
      // Without storage the key is asked for again on the next page.
    }
  }

  // homeHref is the homepage relative to the calling page. Runs before the page is drawn.
  function guard(homeHref) {
    if (granted()) return;
    document.documentElement.hidden = true;
    const home = new URL(homeHref, location.href);
    home.searchParams.set("next", location.href.slice(new URL("./", home).href.length));
    location.replace(home);
  }

  return { granted, grant, guard };
})();
