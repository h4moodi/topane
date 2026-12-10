import { Btn, Box, Chip, Field, Grid, Row, Screen } from '../components/Wire';

/** Screen 12 · Task 5: owner calendar (week or month, filtered by pitch). */
export function OwnerCalendar() {
  return (
    <Screen title="Calendar" back={{ to: '/account', label: 'Back to account' }}>
      <Row>
        <Chip label="Week" />
        <Chip label="Month" />
      </Row>
      <Field label="Filter by pitch" />
      <Grid cols={3}>
        <Btn to="/owner/day/2026-12-12" small>
          Day
        </Btn>
        <Btn to="/owner/day/2026-12-13" small>
          Day
        </Btn>
        <Btn to="/owner/day/2026-12-14" small>
          Day
        </Btn>
        <Btn to="/owner/day/2026-12-15" small>
          Day
        </Btn>
        <Btn to="/owner/day/2026-12-16" small>
          Day
        </Btn>
        <Btn to="/owner/day/2026-12-17" small>
          Day
        </Btn>
      </Grid>
      <Box label="Calendar grid for the selected view" dashed />
      <Btn to="/owner/day/2026-12-12" primary block>
        Open today
      </Btn>
    </Screen>
  );
}
