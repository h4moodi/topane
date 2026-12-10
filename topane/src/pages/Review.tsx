import { Btn, Box, Chip, Field, Lines, Note, Row, Screen } from '../components/Wire';

/** Screen 4 · Task 1: review and pay (simulated). */
export function Review() {
  return (
    <Screen title="Review and pay" back={{ to: '/pitch/p1', label: 'Back to slots' }}>
      <Box label="Booking summary">
        <Lines count={3} />
      </Box>
      <Field label="Payment method" />
      <Row>
        <Chip label="Option A" />
        <Chip label="Option B" />
      </Row>
      <Box label="Error message area" dashed />
      <Btn to="/confirmed/demo" primary block>
        Pay and book
      </Btn>
      <Note>Payment is simulated. No money moves.</Note>
    </Screen>
  );
}
