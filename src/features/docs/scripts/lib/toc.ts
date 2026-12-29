type TocLink = {
  slug: string;
  link: HTMLAnchorElement;
  section: HTMLElement;
};

const initTocObserver = () => {
  const links = document.querySelectorAll<HTMLAnchorElement>('[data-toc-link]');
  if (!links.length) return;

  const tocLinks: TocLink[] = [];
  const visibleSlugs = new Set<string>();
  let lastScrollY = window.scrollY;

  const roots = document.querySelectorAll<HTMLElement>('[data-toc-root]');

  const findSlugAboveViewport = () => {
    let closestSlug = '';
    let maxTop = -Infinity;

    for (const { slug, section } of tocLinks) {
      const { top } = section.getBoundingClientRect();
      if (top <= 0 && top > maxTop) {
        maxTop = top;
        closestSlug = slug;
      }
    }

    return closestSlug;
  };

  const updateActiveLinks = () => {
    const scrollY = window.scrollY;
    const scrollingDown = scrollY >= lastScrollY;
    lastScrollY = scrollY;

    const fallbackSlug = visibleSlugs.size > 0 ? null : findSlugAboveViewport() || tocLinks[0]?.slug;
    const activeSlugs: string[] = [];

    for (const { slug } of tocLinks) {
      if (visibleSlugs.has(slug) || slug === fallbackSlug) activeSlugs.push(slug);
    }

    const edgeSlug = scrollingDown ? activeSlugs[activeSlugs.length - 1] : activeSlugs[0];

    for (const { slug, link } of tocLinks) {
      const isActive = visibleSlugs.has(slug) || slug === fallbackSlug;
      isActive ? link.setAttribute('data-active', 'true') : link.removeAttribute('data-active');
    }

    for (const root of roots) {
      const overlay = root.querySelector<HTMLElement>('[data-toc-overlay]');
      const active = root.querySelectorAll<HTMLAnchorElement>('[data-toc-link][data-active="true"]');
      const first = active[0]?.closest<HTMLElement>('li');
      const last = active[active.length - 1]?.closest<HTMLElement>('li');
      if (!overlay || !first || !last || !root.getClientRects().length) continue;

      overlay.style.setProperty('--toc-top', `${first.offsetTop - 9}px`);
      overlay.style.setProperty('--toc-bottom', `${last.offsetTop + last.offsetHeight - 3}px`);

      for (const marker of overlay.querySelectorAll<HTMLElement>('[data-toc-marker]')) {
        marker.dataset.tocMarker === edgeSlug
          ? marker.setAttribute('data-active-edge', scrollingDown ? 'bottom' : 'top')
          : marker.removeAttribute('data-active-edge');
      }
    }
  };

  const handleIntersection = (entries: IntersectionObserverEntry[]) => {
    for (const entry of entries) {
      const slug = entry.target.id;
      entry.isIntersecting ? visibleSlugs.add(slug) : visibleSlugs.delete(slug);
    }
    updateActiveLinks();
  };

  const observer = new IntersectionObserver(handleIntersection, { threshold: 0 });

  for (const link of links) {
    const slug = link.dataset.headingSlug;
    const section = slug ? document.getElementById(slug) : null;
    if (!slug || !section) continue;

    tocLinks.push({ slug, link, section });
    observer.observe(section);
  }

  const resizeObserver = new ResizeObserver(updateActiveLinks);
  for (const root of roots) resizeObserver.observe(root);
  document.getElementById('toc-popover')?.addEventListener('toggle', updateActiveLinks);

  if (!tocLinks.length) observer.disconnect();
};

initTocObserver();
