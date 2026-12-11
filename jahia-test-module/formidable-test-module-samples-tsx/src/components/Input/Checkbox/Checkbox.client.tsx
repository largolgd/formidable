import { type ReactNode, useEffect, useRef, useState } from "react";
import { HelpText } from "@jahia/formidable-library";

interface CheckboxGroupProps {
  label?: string;
  required?: boolean;
  helpText?: string;
  helpId?: string;
  children?: ReactNode;
}

/** The checkbox group: a required group is valid as soon as one box is checked. */
export default function CheckboxGroup({
  label,
  required = false,
  helpText,
  helpId,
  children,
}: CheckboxGroupProps) {
  const ref = useRef<HTMLFieldSetElement>(null);
  const [isValid, setIsValid] = useState(true);

  useEffect(() => {
    const fieldset = ref.current;
    if (!required || !fieldset) return;

    const boxes = Array.from(fieldset.querySelectorAll<HTMLInputElement>('input[type="checkbox"]'));
    // The browser's own "required" message, already in the visitor's language
    const probe = document.createElement("input");
    probe.type = "checkbox";
    probe.required = true;

    const validate = () => {
      const valid = boxes.some((box) => box.checked);
      const message =
        boxes[0]?.getAttribute("data-fmdb-msg-value-missing") || probe.validationMessage;
      boxes.forEach((box) => box.setCustomValidity(valid ? "" : message));
      return valid;
    };
    const onChange = () => setIsValid(validate());

    validate();
    fieldset.addEventListener("change", onChange);
    return () => fieldset.removeEventListener("change", onChange);
  }, [required]);

  return (
    <fieldset
      ref={ref}
      className="fmdb-form-group fmdb-checkbox-group"
      data-fmdbsample-checkbox="group"
      aria-invalid={!isValid}
      aria-required={required}
      aria-describedby={helpId}
    >
      {label && (
        <legend className="fmdb-group-legend">
          {label}
          {required && (
            <span className="fmdb-required-indicator" aria-hidden="true">
              *
            </span>
          )}
        </legend>
      )}
      <HelpText id={helpId} text={helpText} />
      {children}
    </fieldset>
  );
}
