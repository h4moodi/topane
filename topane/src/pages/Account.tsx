import { useState } from 'react';
import { Btn, Box, Field, Lines, Note, Screen } from '../components/Wire';

/** Screen 15: account, with the demo role switch (Option A). */
export function Account() {
  const [owner, setOwner] = useState(false);
  return (
    <Screen title="Account">
      <Box label="Profile">
        <Lines count={2} />
      </Box>
      <Btn onClick={() => setOwner((v) => !v)} block>
        Role: {owner ? 'Pitch owner' : 'Player'} (switch)
      </Btn>
      {owner && (
        <Btn to="/owner" primary block>
          Open calendar
        </Btn>
      )}
      <Field label="Settings: language" />
      <Field label="Settings: notifications" />
      <Note>Demo only. Roles are switched here, not by a real sign-in.</Note>
    </Screen>
  );
}
