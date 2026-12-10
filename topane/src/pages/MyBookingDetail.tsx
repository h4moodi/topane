import { useState } from 'react';
import { useParams } from 'react-router';
import { Btn, Box, Lines, Screen } from '../components/Wire';

/** Screen 10 · Task 3: booking detail, with a cancel confirmation dialog. */
export function MyBookingDetail() {
  const { slug } = useParams();
  const [asking, setAsking] = useState(false);
  return (
    <Screen title="Booking detail" back={{ to: '/bookings', label: 'Back to bookings' }}>
      <Box label={`Pitch, date and time (${slug ?? 'booking'})`}>
        <Lines count={3} />
      </Box>
      <Btn to="/lineup/demo" block>
        Open lineup
      </Btn>
      {!asking ? (
        <Btn onClick={() => setAsking(true)} block>
          Cancel booking
        </Btn>
      ) : (
        <Box label="Confirm cancel dialog" dashed>
          <Lines count={2} />
          <Btn onClick={() => setAsking(false)}>Keep booking</Btn>
          <Btn to="/bookings">Yes, cancel</Btn>
        </Box>
      )}
    </Screen>
  );
}
