import { EmptyState, TabAction, TabPage } from '../../components/TabPage';

export default function Home() {
  return (
    <TabPage title="Home">
      <EmptyState icon="people-outline" title="Get started with groups" description="Create a group or join one with an invite." />
      <TabAction href="/(tabs)/groups" icon="grid-outline" label="Go to groups" />
    </TabPage>
  );
}
