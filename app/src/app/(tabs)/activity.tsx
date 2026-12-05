import { EmptyState, TabPage } from '../../components/TabPage';

export default function Activity() {
  return (
    <TabPage title="Activity">
      <EmptyState icon="notifications-outline" title="No activity yet" description="Updates from your groups will appear here." />
    </TabPage>
  );
}
