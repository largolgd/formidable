interface OptionsErrorProps {
  label?: string;
  required?: boolean;
  language: string;
}

/**
 * A choice field whose options source failed: an error instead of the options. On a required field
 * the data attribute is what makes the form block the submission.
 */
export default function OptionsError({ label, required, language }: OptionsErrorProps) {
  return (
    <div
      className="fmdb-form-group fmdb-options-source-error"
      data-fmdb-source-error={required ? "blocking" : "optional"}
    >
      {label && (
        <span className="fmdb-form-label">
          {label}
          {required && (
            <span className="fmdb-required-indicator" aria-hidden="true">
              *
            </span>
          )}
        </span>
      )}
      <p className="fmdb-field-error" role="alert">
        {language === "fr" ? "Options indisponibles" : "Options unavailable"}
      </p>
    </div>
  );
}
