// Pages opened as /mod/<regular address>: window.modPath.boards lists the boards that work the same way.
(function () {
  const PAGE = /^\/([^/]+)(?:\/(?:(?:\d+|index|catalog|archive|subback|(?:archive\/)?thread\/\d+)(?:\.html)?)?)?$/;
  const boards = new Set([...(window.modPath?.boards || []), 'all']);

  window.sitePath = () => window.location.pathname.replace(/^\/mod(?=\/)/, '');

  window.toModPath = function toModPath(href) {
    let url;
    try {
      url = new URL(href, window.location.href);
    } catch {
      return href;
    }
    const match = url.origin === window.location.origin && PAGE.exec(url.pathname);
    if (!match || !boards.has(decodeURIComponent(match[1]))) return href;
    return `/mod${url.pathname}${url.search}${url.hash}`;
  };

  // Quote previews and the like read the plain address, so links are only changed for the moment the browser follows them.
  function follow(event, restoreAfter) {
    if (event.defaultPrevented) return;
    const link = event.target instanceof Element && event.target.closest('a[href]');
    if (!link) return;
    const plain = link.getAttribute('href');
    const target = window.toModPath(plain);
    if (target === plain) return;
    link.setAttribute('href', target);
    setTimeout(() => link.setAttribute('href', plain), restoreAfter);
  }

  window.addEventListener('click', (event) => follow(event, 0));
  window.addEventListener('auxclick', (event) => event.button === 1 && follow(event, 0));
  window.addEventListener('contextmenu', (event) => follow(event, 3000));
})();
