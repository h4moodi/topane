import { Btn, Box, Chip, Row, Screen } from '../components/Wire';

/** Screen 9 · Task 3: my bookings list. */
export function Matches() {
  return (
    <Screen title="My bookings">
      <Row>
        <Chip label="Upcoming" />
        <Chip label="Past" />
      </Row>
      <Btn to="/bookings/demo" block>
        Booking row 1
      </Btn>
      <Btn to="/bookings/demo" block>
        Booking row 2
      </Btn>
      <Box label="Empty state message" dashed>
        <Btn to="/" primary>
          Find a pitch
        </Btn>
      </Box>
    </Screen>
  );
}
