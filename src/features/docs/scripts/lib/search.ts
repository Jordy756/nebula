import { getPagefind, setPagefindLanguage, type PagefindResultData } from '@shared/scripts/lib/pagefind.ts';
import { useTranslations } from '@shared/i18n/utils.ts';

const escape = (s: string | null | undefined): string =>
  (s ?? '').replace(
    /[&<>"']/g,
    (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
  );

const renderSub = (sub: PagefindResultData['sub_results'][number]): string =>
  `<li><a href="${escape(sub.url)}">${sub.excerpt}</a></li>`;

const renderResult = (r: PagefindResultData): string => {
  const children = r.sub_results.length ? `<ul>${r.sub_results.map(renderSub).join('')}</ul>` : '';

  return `<li><h3>${escape(r.meta.title)}</h3>${children}</li>`;
};

const formatCount = (count: number, locale: string, t: ReturnType<typeof useTranslations>): string => {
  const templates = t('docs.search.resultsCount') as Record<Intl.LDMLPluralRule, string>;
  const rule = new Intl.PluralRules(locale).select(count) as Intl.LDMLPluralRule;

  return (templates[rule] ?? templates.other).replace('{count}', String(count));
};

let activeController: AbortController | null = null;

export const setupSearch = async (): Promise<void> => {
  activeController?.abort();
  activeController = new AbortController();
  const signal = activeController.signal;

  const dialog = document.getElementById('search-modal') as HTMLDialogElement | null;

  if (!dialog) return;

  const input = dialog.querySelector<HTMLInputElement>('input');
  const status = dialog.querySelector<HTMLElement>('#search-status');
  const list = dialog.querySelector<HTMLElement>('#search-results');
  const spinner = dialog.querySelector<HTMLElement>('#search-spinner');

  if (!input || !status || !list || !spinner) return;

  const locale = (document.documentElement.lang || 'en') as Parameters<typeof useTranslations>[0];
  const t = useTranslations(locale);

  let pagefindPromise: ReturnType<typeof getPagefind> | undefined;
  let request = 0;

  const render = async (term: string, current: number): Promise<void> => {
    const stale = () => signal.aborted || current !== request;
    if (stale()) return;

    if (term === '') {
      list.innerHTML = '';
      status.textContent = formatCount(0, locale, t);
      return;
    }

    status.classList.add('hidden');
    spinner.classList.remove('hidden');

    try {
      pagefindPromise ??= getPagefind().then(async (pagefind) => {
        if (pagefind) await setPagefindLanguage(locale);
        return pagefind;
      });
      const pagefind = await pagefindPromise;
      if (!pagefind) throw new Error('Pagefind unavailable');
      if (stale()) return;
      const search = await pagefind.debouncedSearch(term, {}, 300);

      if (stale() || !search) return;

      const data = await Promise.all(search.results.map((r) => r.data()));
      const totalResults = data.reduce((s, r) => s + r.sub_results.length, 0);

      if (stale()) return;

      status.textContent = formatCount(totalResults, locale, t);
      list.innerHTML = data.map(renderResult).join('');
    } catch (error) {
      if (stale()) return;
      pagefindPromise = undefined;
      status.textContent = t('docs.search.unavailable') + '';
      list.innerHTML = '';
    } finally {
      if (stale()) return;

      status.classList.remove('hidden');
      spinner.classList.add('hidden');
    }
  };

  const handleInput = (e: Event) => {
    const term = (e.currentTarget as HTMLInputElement).value.trim();
    const current = ++request;
    if (term) {
      render(term, current);
    } else {
      spinner.classList.add('hidden');
      status.classList.remove('hidden');
      render(term, current);
    }
  };

  input.addEventListener('input', handleInput, { signal });
};

setupSearch();
// document.addEventListener('astro:page-load', setupSearch);
