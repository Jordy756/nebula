import { getPagefind, type PagefindResultData } from '@shared/scripts/lib/pagefind.ts';
import { useTranslations, type Locale } from '@shared/i18n/utils.ts';

const escapeHtml = (value: string | null | undefined): string =>
  (value ?? '').replace(
    /[&<>"']/g,
    (character) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[character] ?? character,
  );

const renderSearchResults = (results: PagefindResultData[]): string =>
  results
    .map(({ meta, sub_results: subResults }) => {
      return `<li><h3>${escapeHtml(meta.title)}</h3><ul>${subResults
        .map(({ url, excerpt }) => `<li><a href="${escapeHtml(url)}">${excerpt}</a></li>`)
        .join('')}</ul></li>`;
    })
    .join('');

const formatResultCount = (count: number, locale: string, t: ReturnType<typeof useTranslations>): string => {
  const templates = t('docs.search.resultsCount') as Record<Intl.LDMLPluralRule, string>;
  const pluralRule = new Intl.PluralRules(locale).select(count) as Intl.LDMLPluralRule;

  return (templates[pluralRule] ?? templates.other).replace('{count}', String(count));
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

  const locale = (document.documentElement.lang || 'en') as Locale;
  const t = useTranslations(locale);

  const searchAndRender = async (term: string): Promise<void> => {
    const isStale = () => signal.aborted || term !== input.value.trim();
    if (isStale()) return;

    if (term === '') {
      list.innerHTML = '';
      status.textContent = formatResultCount(0, locale, t);
      status.classList.remove('hidden');
      spinner.classList.add('hidden');
      return;
    }

    try {
      const pagefind = await getPagefind(locale);
      if (!pagefind) throw new Error('Pagefind unavailable');
      if (isStale()) return;
      const searchResponse = await pagefind.debouncedSearch(term, {}, 300);

      if (isStale() || !searchResponse) return;

      status.classList.add('hidden');
      spinner.classList.remove('hidden');

      const results = await Promise.all(searchResponse.results.map((result) => result.data()));
      const totalResults = results.reduce((total, result) => total + result.sub_results.length, 0);

      if (isStale()) return;

      status.textContent = formatResultCount(totalResults, locale, t);
      list.innerHTML = renderSearchResults(results);
    } catch (error) {
      if (isStale()) return;
      status.textContent = t('docs.search.unavailable') + '';
      list.innerHTML = '';
    } finally {
      if (isStale()) return;

      status.classList.remove('hidden');
      spinner.classList.add('hidden');
    }
  };

  const handleInput = (event: Event) => {
    const term = (event.currentTarget as HTMLInputElement).value.trim();
    searchAndRender(term);
  };

  input.addEventListener('input', handleInput, { signal });
};

setupSearch();
// document.addEventListener('astro:page-load', setupSearch);
