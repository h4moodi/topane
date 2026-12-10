import { Btn, Box, Lines, Screen } from '../components/Wire';

/** Screen 5 · Task 1: booking confirmed, then continue to the lineup (Task 2). */
export function Confirmation() {
  return (
    <Screen title="Booking confirmed">
      <Box label="Confirmation message and booking summary" tall>
        <Lines count={2} />
      </Box>
      <Btn to="/lineup/demo" primary block>
        Set up lineup
      </Btn>
      <Btn to="/bookings" block>
        View my bookings
      </Btn>
    </Screen>
  );
}
