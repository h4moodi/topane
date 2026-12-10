import { Box, Grid, Lines, Screen, Note } from '../components/Wire';

/** Screen 8 · Task 2: spectator card, read-only. */
export function Spectator() {
  return (
    <Screen title="Match card" back={{ to: '/lineup/demo', label: 'Back to lineup' }}>
      <Box label="Date, time and pitch">
        <Lines count={2} />
      </Box>
      <Box label="Final lineup" tall>
        <Grid cols={3}>
          <div className="slot">Name</div>
          <div className="slot">Name</div>
          <div className="slot">Name</div>
          <div className="slot">Name</div>
          <div className="slot">Name</div>
        </Grid>
      </Box>
      <Note>Read-only view for spectators.</Note>
    </Screen>
  );
}
