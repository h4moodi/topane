import { Btn, Box, Grid, Screen } from '../components/Wire';

/** Screen 6 · Task 2: lineup view with empty spots. */
export function Lineup() {
  return (
    <Screen title="Lineup">
      <Box label="Pitch formation" tall>
        <Grid cols={3}>
          <div className="slot">Empty spot</div>
          <div className="slot">Empty spot</div>
          <div className="slot">Empty spot</div>
          <div className="slot">Empty spot</div>
          <div className="slot">Empty spot</div>
        </Grid>
      </Box>
      <Btn to="/invite/demo" primary block>
        Invite a player
      </Btn>
      <Btn to="/match/demo" block>
        View spectator card
      </Btn>
    </Screen>
  );
}
