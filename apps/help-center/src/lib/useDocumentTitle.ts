import { useEffect } from 'react';
import { useHelpCenter } from './queries';

export function useDocumentTitle(page?: string | null) {
  const { data } = useHelpCenter();
  const site = data?.settings.helpCenterTitle ?? 'Help Center';
  useEffect(() => {
    document.title = page ? `${page} · ${site}` : site;
  }, [page, site]);
}
