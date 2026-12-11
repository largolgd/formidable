import { Island, jahiaComponent } from "@jahia/javascript-modules-library";
import {
  type BaseValidationMessageProps,
  HelpText,
  helpTextId,
  validationDataAttributes,
} from "@jahia/formidable-library";
import CheckboxGroup from "./Checkbox.client";
import { resolveChoices } from "./choices.server";

interface CheckboxProps extends BaseValidationMessageProps {
  "jcr:title"?: string;
  "helpText"?: string;
  "options"?: string[];
  "required"?: boolean;
}

/**
 * TAKES THE PLACE of Formidable's default view of the checkbox field: same name, higher priority,
 * so every checkbox of a site where this module is enabled renders through this file. It keeps the
 * built-in contract: a single box for one choice, a hydrated group for several, the fmdb-* hooks,
 * the data-fmdb-msg-* messages, the help block and the error state of a failing options source.
 */
jahiaComponent(
  {
    componentType: "view",
    nodeType: "fmdb:checkbox",
    name: "default",
    // Above Formidable's own default view (priority 0): the highest priority wins.
    priority: 1,
  },
  (
    { "jcr:title": label, helpText, options, required, ...validationMsgs }: CheckboxProps,
    { currentNode, renderContext },
  ) => {
    const nodeId = currentNode.getIdentifier();
    const inputName = currentNode.getName();
    const helpId = helpText ? helpTextId(nodeId) : undefined;
    const vAttrs = validationDataAttributes(validationMsgs);
    const requiredMark = required && (
      <span className="fmdb-required-indicator" aria-hidden="true">
        *
      </span>
    );

    const choices = resolveChoices(currentNode, options, renderContext);

    // The options source failed: show an error, and block the submission of a required field
    if (!choices) {
      return (
        <div
          className="fmdb-form-group fmdb-options-source-error"
          data-fmdb-source-error={required ? "blocking" : "optional"}
        >
          {label && (
            <span className="fmdb-form-label">
              {label}
              {requiredMark}
            </span>
          )}
          <p className="fmdb-field-error" role="alert">
            {currentNode.getLanguage() === "fr" ? "Options indisponibles" : "Options unavailable"}
          </p>
        </div>
      );
    }

    // One choice: a single box, no JavaScript
    if (choices.length === 1) {
      const [choice] = choices;
      const inputId = `checkbox-${nodeId}`;
      return (
        <div className="fmdb-form-group" data-fmdbsample-checkbox="single">
          <input
            type="checkbox"
            id={inputId}
            name={inputName}
            className="fmdb-form-control"
            value={choice.value}
            defaultChecked={choice.selected}
            required={required}
            aria-describedby={helpId}
            {...vAttrs}
          />
          <label htmlFor={inputId} className="fmdb-checkbox-label">
            {choice.label}
            {requiredMark}
          </label>
          <HelpText id={helpId} text={helpText} />
        </div>
      );
    }

    // Rich text links are not rewritten inside island props: resolve the placeholders here
    const urls = renderContext.getURLGenerator();
    const resolvedHelp = helpText
      ?.replaceAll(urls.getBasePlaceholders(), urls.getBase())
      .replaceAll(urls.getFilesPlaceholders(), urls.getFiles());

    // Several choices: a group, hydrated to require at least one checked box
    return (
      <Island component={CheckboxGroup} props={{ label, required, helpText: resolvedHelp, helpId }}>
        <div className="fmdb-group-items">
          {choices.map((choice, idx) => {
            const inputId = `checkbox-${nodeId}-${idx}`;
            return (
              <div key={choice.value || String(idx)} className="fmdb-group-item">
                <input
                  type="checkbox"
                  id={inputId}
                  name={inputName}
                  className="fmdb-form-control"
                  value={choice.value}
                  defaultChecked={choice.selected}
                  {...vAttrs}
                />
                <label htmlFor={inputId} className="fmdb-checkbox-label">
                  {choice.label}
                </label>
              </div>
            );
          })}
        </div>
      </Island>
    );
  },
);
