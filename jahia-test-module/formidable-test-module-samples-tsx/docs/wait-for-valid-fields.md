# Buttons that wait for valid fields

`waitForValidFields` is an extra view of `fmdb:form`. Pick **Form - Buttons wait for valid fields** in the
**View** chooser, on the form reference when the page shows the form through one (the reference decides the view,
not the form): Submit then waits until every field of the form is valid, Next until those of
the step (or One-at-a-time screen) on display are. A field left with an invalid value shows its message at
once. Forms left on the default view behave as before.

It shows how to **add a behaviour to a built-in form without copying its rendering**:

- the view (`src/components/Form/waitForValidFields.server.tsx`) renders Formidable's `default` view of the
  same node, inside an element of its own;
- an island (`WaitForValidFields.client.tsx`) reads the DOM of that form. It marks a waiting button with
  `aria-disabled` and stops its click, and never writes `disabled`, which belongs to Formidable's island;
- the messages are Formidable's own: `checkValidity()` fires `invalid`, on which the form draws them.

The island relies on the markup of the form (`data-fmdb-step`, `data-fmdb-screen-active`,
`fmdb-next-btn`), so check it when you upgrade Formidable.
