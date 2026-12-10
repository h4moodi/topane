import { Btn, Box, Field, Lines, Screen } from '../components/Wire';

/** Screen 7 · Task 2: find players to fill an empty spot. */
export function Invite() {
  return (
    <Screen title="Find players" back={{ to: '/lineup/demo', label: 'Back to lineup' }}>
      <Field label="Search players" />
      <Box label="Player row">
        <Lines count={2} />
        <Btn small>Invite</Btn>
      </Box>
      <Box label="Player row">
        <Lines count={2} />
        <Btn small>Invite</Btn>
      </Box>
      <Box label="Error message area" dashed />
      <Btn to="/lineup/demo" block>
        Done
      </Btn>
    </Screen>
  );
}
