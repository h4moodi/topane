import { Btn, Box, Lines, Screen } from '../components/Wire';

/** Screen 11 · Task 4: invites, with accept and decline on each card. */
export function Players() {
  return (
    <Screen title="Invites">
      <Box label="Invite card">
        <Lines count={2} />
        <div className="row">
          <Btn small>Accept</Btn>
          <Btn small>Decline</Btn>
        </div>
      </Box>
      <Box label="Invite card">
        <Lines count={2} />
        <div className="row">
          <Btn small>Accept</Btn>
          <Btn small>Decline</Btn>
        </div>
      </Box>
      <Box label="Empty state message" dashed />
    </Screen>
  );
}
