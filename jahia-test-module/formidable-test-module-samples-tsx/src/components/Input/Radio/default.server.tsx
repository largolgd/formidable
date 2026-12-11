import {
  AddResources,
  buildModuleFileUrl,
  jahiaComponent,
} from "@jahia/javascript-modules-library";
import {
  type BaseValidationMessageProps,
  HelpText,
  helpTextId,
  validationDataAttributes,
} from "@jahia/formidable-library";
import OptionsError from "~/utils/OptionsError.server";
import { resolveChoices } from "~/utils/choices.server";
import classes from "./radio.module.css";

interface RadioProps extends BaseValidationMessageProps {
  "jcr:title"?: string;
  "helpText"?: string;
  "options"?: string[];
  "required"?: boolean;
}

/**
 * Renders each choice as a clickable card (radio.module.css).
 *
 * TAKES THE PLACE of Formidable's default view of the radio field: same name, higher priority, so
 * every radio field of a site where this module is enabled renders through this file. It keeps the
 * built-in contract: a single button for one choice, a radiogroup for several, the fmdb-* hooks,
 * the data-fmdb-msg-* messages, the help block and the error state of a failing options source.
 * Native radios validate a required group on their own: no island.
 */
jahiaComponent(
  {
    componentType: "view",
    nodeType: "fmdb:radio",
    name: "default",
    // Above Formidable's own default view (priority 0): the highest priority wins.
    priority: 1,
  },
  (
    { "jcr:title": label, helpText, options, required, ...validationMsgs }: RadioProps,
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
        <OptionsError label={label} required={required} language={currentNode.getLanguage()} />
      );
    }

    const styles = (
      <AddResources type="css" resources={buildModuleFileUrl("dist/assets/style.css")} />
    );

    // One choice: a single button
    if (choices.length === 1) {
      const [choice] = choices;
      const inputId = `radio-${nodeId}`;
      return (
        <div className="fmdb-form-group" data-fmdbsample-radio="single">
          {styles}
          <div className={classes.card}>
            <input
              type="radio"
              id={inputId}
              name={inputName}
              className="fmdb-form-control"
              value={choice.value}
              defaultChecked={choice.selected}
              required={required}
              aria-describedby={helpId}
              {...vAttrs}
            />
            <label htmlFor={inputId} className="fmdb-radio-label">
              {choice.label}
              {requiredMark}
            </label>
          </div>
          <HelpText id={helpId} text={helpText} />
        </div>
      );
    }

    // radiogroup: the one role of the group that carries aria-readonly, which the jExperience
    // prefill sets on a locked field
    return (
      <fieldset
        className="fmdb-form-group fmdb-radio-group"
        data-fmdbsample-radio="group"
        role="radiogroup"
        aria-describedby={helpId}
      >
        {styles}
        {label && (
          <legend className="fmdb-group-legend">
            {label}
            {requiredMark}
          </legend>
        )}
        <HelpText id={helpId} text={helpText} />
        <div className={`fmdb-group-items ${classes.cards}`}>
          {choices.map((choice, idx) => {
            const inputId = `radio-${nodeId}-${idx}`;
            return (
              <div key={choice.value || String(idx)} className={`fmdb-group-item ${classes.card}`}>
                <input
                  type="radio"
                  id={inputId}
                  name={inputName}
                  className="fmdb-form-control"
                  value={choice.value}
                  defaultChecked={choice.selected}
                  required={required}
                  {...vAttrs}
                />
                <label htmlFor={inputId} className="fmdb-radio-label">
                  {choice.label}
                </label>
              </div>
            );
          })}
        </div>
      </fieldset>
    );
  },
);
