import {
  AddResources,
  buildModuleFileUrl,
  Island,
  jahiaComponent,
  Render,
} from "@jahia/javascript-modules-library";
import WaitForValidFields from "./WaitForValidFields.client";
import classes from "./waitForValidFields.module.css";

/**
 * A view of fmdb:form, picked in the View chooser: Formidable's own rendering, untouched, plus an
 * island of this module that makes Submit and Next wait for the fields on screen to be valid.
 */
jahiaComponent(
  {
    componentType: "view",
    nodeType: "fmdb:form",
    name: "waitForValidFields",
    displayName: "Form - Buttons wait for valid fields",
  },
  (_, { currentNode, renderContext }) => (
    <>
      <AddResources type="css" resources={buildModuleFileUrl("dist/assets/style.css")} />
      {/* The island delegates from this element: the form inside is re-created after a submission. */}
      <div className={classes.gate} data-fmdbsample-wait-for-valid="">
        <Render node={currentNode} view="default" />
        {/* Authoring keeps its buttons as they are */}
        {!renderContext.isEditMode() && <Island component={WaitForValidFields} />}
      </div>
    </>
  ),
);
