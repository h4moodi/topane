import { Btn, Box, Chip, Row, Screen } from '../components/Wire';

/** Screen 2 · Task 1 alternative entry: map view. */
export function MapPage() {
  return (
    <Screen title="Map">
      <Row>
        <Chip label="List" />
        <Chip label="Map" />
      </Row>
      <Box label="Map area with pins" wide />
      <Box label="Selected pin: short pitch card">
        <Btn to="/pitch/p1" block>
          Open pitch
        </Btn>
      </Box>
    </Screen>
  );
}
