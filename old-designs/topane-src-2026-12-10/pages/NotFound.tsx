import { EmptyState, LinkButton, Page, PageHeader } from '../components/ui';

export function NotFound() {
  return (
    <Page>
      <PageHeader title="Off the pitch" />
      <EmptyState
        title="We couldn’t find that"
        body="The link may be wrong, or the booking was cleared from this device."
        action={<LinkButton to="/">Back to home</LinkButton>}
      />
    </Page>
  );
}
