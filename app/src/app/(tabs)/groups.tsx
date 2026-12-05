import { EmptyState, TabAction, TabPage } from '../../components/TabPage';

export default function Groups() {
  return (
    <TabPage title="Groups">
      <EmptyState icon="people-outline" title="No groups yet" description="Groups you create or join will appear here." />
      <TabAction href="/groups/create" icon="add-circle-outline" label="Create a group" />
      <TabAction href="/groups/join" icon="enter-outline" label="Join a group" />
    </TabPage>
  );
}
