import { Btn, Box, Chip, Field, Grid, Lines, Note, Row, Screen } from '../components/Wire';

/** Screen 1 · Task 1 entry: pitch list. */
export function Home() {
  return (
    <Screen title="Find a pitch">
      <Field label="Search pitches or venues" />
      <Row>
        <Chip label="Date" />
        <Chip label="Time" />
        <Chip label="Format" />
      </Row>
      <Lines count={2} />
      <Box label="Pitch list" tall />
      <Grid>
        <Btn to="/pitch/p1" block>
          Pitch card 1
        </Btn>
        <Btn to="/pitch/p2" block>
          Pitch card 2
        </Btn>
        <Btn to="/pitch/p3" block>
          Pitch card 3
        </Btn>
      </Grid>
      <Note>Each card opens the pitch detail. Map view is in the Map tab.</Note>
    </Screen>
  );
}
