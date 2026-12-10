import { Btn, Screen } from '../components/Wire';

export function NotFound() {
  return (
    <Screen title="Page not found">
      <Btn to="/" primary block>
        Go home
      </Btn>
    </Screen>
  );
}
