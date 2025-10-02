import { Component } from "preact";
import { pushError } from "@/shared/errors/errorBus";
import { makeError } from "@/shared/errors/AppError";

type Props = { children: preact.ComponentChildren };
type State = { failed: boolean };

export default class ErrorBoundary extends Component<Props, State> {
  state: State = { failed: false };
  componentDidCatch(error: any) {
    pushError(makeError("UnknownError", error?.message || "Render error", { cause: error, where:"Render" }));
    this.setState({ failed: true });
  }
  render(_p: Props, s: State) {
    if (s.failed) {
      return (
        <div class="container">
          <div class="banner-error">
            <strong>Something went wrong.</strong>
            <button class="btn" onClick={() => location.reload()}>Reload</button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
