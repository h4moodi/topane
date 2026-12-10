import { useParams } from 'react-router';
import { Box, Lines, Note, Screen } from '../components/Wire';

/** Screen 14 · Task 5: owner view of one booking. Payment details are never shown. */
export function OwnerBookingDetail() {
  const { slug } = useParams();
  return (
    <Screen title="Booking" back={{ to: '/owner', label: 'Back to day view' }}>
      <Box label={`Player name, time, pitch and lineup status (${slug ?? 'booking'})`} tall>
        <Lines count={4} />
      </Box>
      <Note>Payment details are not shown to pitch owners.</Note>
    </Screen>
  );
}
