export function PhotoConsent({ application, checked, onChange, disabled }: {
  application?: boolean;
  checked: boolean;
  onChange: (value: boolean) => void;
  disabled: boolean;
}) {
  return (
    <label className="flex items-start gap-3 rounded-2xl bg-mist p-4 text-sm leading-relaxed">
      <input className="mt-1 size-4 shrink-0 accent-blue" type="checkbox" checked={checked}
        disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
      <span>
        <b>Optional photo check</b>
        <span className="mt-1 block">
          I agree to share {application ? "the profile photos in this application" : "my next profile photo"} with
          OpenAI to check for potentially harmful content. These are photos of adults. Our team reviews every
          submission, even if I skip this check.
        </span>
      </span>
    </label>
  );
}
