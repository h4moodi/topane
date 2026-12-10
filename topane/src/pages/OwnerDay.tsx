import { useParams } from 'react-router';
import { Btn, Box, Screen } from '../components/Wire';

/** Screen 13 · Task 5: owner day view, one row per time slot. */
export function OwnerDay() {
  const { date } = useParams();
  return (
    <Screen title="Day view" back={{ to: '/owner', label: 'Back to calendar' }}>
      <Box label={`Date (${date ?? 'day'})`} />
      <Btn to="/owner/booking/demo" block>
        Slot row: booked by name
      </Btn>
      <div className="slot taken">Slot row: free</div>
      <Btn to="/owner/booking/demo" block>
        Slot row: booked by name
      </Btn>
      <div className="slot">Slot row: free</div>
    </Screen>
  );
}
