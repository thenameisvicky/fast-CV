import { WebView } from '@expo/dom-webview';
import { useQuery } from '@tanstack/react-query';
import { api } from '@/api';
import { useLoaded } from '@/ui/Loader';
import { Screen } from '@/ui/Screen';
import { ErrorState } from '@/ui/States';

export default function Plans() {
  const page = useQuery({ queryKey: ['plans'], queryFn: api.plansPage });
  const loaded = useLoaded(!!page.data || !!page.error);

  return (
    <Screen title="Plans" back fixed loading={!loaded && { action: 'launch', label: 'Getting the plans' }}>
      {page.error ? <ErrorState error={page.error} retry={() => void page.refetch()} /> : page.data && <WebView source={{ uri: `data:text/html;charset=utf-8,${encodeURIComponent(page.data)}` }} />}
    </Screen>
  );
}
