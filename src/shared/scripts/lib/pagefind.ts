export interface PagefindResultData {
  url: string;
  excerpt: string;
  meta: { title?: string; [key: string]: string | undefined };
  sub_results: PagefindSubResult[];
}

export interface PagefindSubResult {
  url: string;
  excerpt: string;
}

export interface PagefindClient {
  search: (term: string) => Promise<{ results: Array<{ data: () => Promise<PagefindResultData> }> }>;
  debouncedSearch: (
    term: string,
    options?: Record<string, unknown>,
    timeout?: number,
  ) => Promise<{ results: Array<{ data: () => Promise<PagefindResultData> }> } | null>;
  init: () => Promise<void>;
  destroy: () => Promise<void>;
  options: (options: Record<string, unknown>) => Promise<void>;
  preload?: (term: string) => Promise<void>;
}

const url = `${(import.meta.env.BASE_URL ?? '/').replace(/\/$/, '')}/pagefind/pagefind.js`;

let instance: Promise<PagefindClient | null> | null = null;

export const getPagefind = (language: string): Promise<PagefindClient | null> => {
  instance ??= import(/* @vite-ignore */ url)
    .then(async (pagefind) => {
      const client = pagefind as PagefindClient;
      await client.options({ language });
      return client;
    })
    .catch((error: unknown) => {
      console.error('Failed to load Pagefind', error);
      instance = null;
      return null;
    });

  return instance;
};
