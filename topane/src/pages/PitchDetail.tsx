import { useParams } from 'react-router';
import { Btn, Box, Chip, Grid, Lines, Row, Screen } from '../components/Wire';

/** Screen 3 · Task 1: pitch detail and time slots. */
export function PitchDetail() {
  const { pitchId } = useParams();
  return (
    <Screen title="Pitch detail" back={{ to: '/', label: 'Back to pitches' }}>
      <Box label={`Photo area (${pitchId ?? 'pitch'})`} tall />
      <Lines count={3} />
      <Row>
        <Chip label="Day 1" />
        <Chip label="Day 2" />
        <Chip label="Day 3" />
      </Row>
      <Grid cols={3}>
        <div className="slot">Time</div>
        <div className="slot taken">Booked</div>
        <div className="slot">Time</div>
        <div className="slot">Time</div>
        <div className="slot taken">Booked</div>
        <div className="slot">Time</div>
      </Grid>
      <Btn to="/book/p1/2026-12-12/18" primary block>
        Continue
      </Btn>
      <Btn to="/" block>
        Back
      </Btn>
    </Screen>
  );
}
