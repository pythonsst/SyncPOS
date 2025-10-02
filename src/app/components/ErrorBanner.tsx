import { errorQueue, clearFirstError } from "@/shared/errors/errorBus";

export default function ErrorBanner() {
  const err = errorQueue.value[0];
  if (!err) return null;
  return (
    <div class={`banner-error ${err.kind}`}>
      <div class="msg">
        <strong>{err.kind.replace("Error","")}</strong> — {err.message}
      </div>
      <button class="btn" onClick={clearFirstError}>Dismiss</button>
    </div>
  );
}
