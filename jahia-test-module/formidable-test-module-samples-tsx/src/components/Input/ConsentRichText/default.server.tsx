import { AddResources, buildModuleFileUrl, jahiaComponent } from "@jahia/javascript-modules-library";
import {
  type BaseValidationMessageProps,
  HelpText,
  helpTextId,
  validationDataAttributes,
} from "@jahia/formidable-library";
import clsx from "clsx";
import classes from "./consentRichText.module.css";
import { statementText } from "./statementText";

interface ConsentRichTextProps extends BaseValidationMessageProps {
  "jcr:title"?: string;
  "statement"?: string;
  "helpText"?: string;
  "required"?: boolean;
}

/**
 * A consent checkbox with a rich text statement, submitting the statement's text when checked.
 *
 * Rich text holds blocks (<p>, lists) and links, which a <label> must not contain: the statement is
 * rendered beside the checkbox and names it through aria-labelledby. Clicking the text therefore
 * does not toggle the box, only the box itself does; a link in the statement (to the terms) stays a
 * plain link.
 *
 * The value is the statement in the language of the page, as plain text (statementText). Should that
 * language have no statement, the box submits "true", as fmdbext:consent does, so the form stays
 * submittable.
 */
jahiaComponent(
  {
    componentType: "view",
    nodeType: "fmdbsampletsx:consentRichText",
    name: "default",
  },
  ({ statement, helpText, required, ...validationMsgs }: ConsentRichTextProps, { currentNode }) => {
    const inputName = currentNode.getName();
    const nodeId = currentNode.getIdentifier();
    const inputId = `consent-${nodeId}`;
    const statementId = `consent-statement-${nodeId}`;
    const helpId = helpText ? helpTextId(nodeId) : undefined;
    const value = statementText(statement) || "true";

    return (
      <>
        <AddResources type="css" resources={buildModuleFileUrl("dist/assets/style.css")} />
        <div className={clsx("fmdb-form-group", "fmdbsampletsx-consent", classes.group)}>
          <input
            type="checkbox"
            id={inputId}
            name={inputName}
            className={clsx("fmdb-form-control", "fmdbsampletsx-consent-input", classes.input)}
            value={value}
            required={required}
            aria-labelledby={statement ? statementId : undefined}
            aria-label={statement ? undefined : inputName}
            aria-describedby={helpId}
            {...validationDataAttributes(validationMsgs)}
          />
          {statement && (
            <div
              id={statementId}
              className={clsx("fmdbsampletsx-consent-statement", classes.statement)}
              dangerouslySetInnerHTML={{ __html: statement }}
            />
          )}
          {required && (
            <span className="fmdb-required-indicator" aria-hidden="true">
              *
            </span>
          )}
          <HelpText id={helpId} text={helpText} />
        </div>
      </>
    );
  },
);
