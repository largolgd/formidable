import {createPublishedLiveFormPage, getInputEmailNode, getInputNumberNode, getInputTextNode, getStepNode} from '../../support/fixtures';
import {visitLiveForm} from '../../support/fixtures/forms';
import {useFormidableSite} from './support';

const SUBMIT = 'button[type="submit"]';
const NEXT = '.fmdb-next-btn';

/**
 * Submit, and Next on a form with steps, stay disabled until the fields they stand for hold their
 * constraints: every field for Submit, the fields of the step on screen for Next.
 */
describe('Validation - 53 Buttons wait for valid fields', () => {
	useFormidableSite();

	it('keeps Submit disabled until every field of a single form holds', () => {
		createPublishedLiveFormPage('btn-valid-single', 'Btn valid single', [
			getInputTextNode({name: 'fullName', title: 'Full name', required: true}),
			getInputEmailNode({name: 'email', title: 'Email', required: true}),
			getInputNumberNode({name: 'score', title: 'Score', required: true, minValue: 1, maxValue: 10})
		]).then(({livePath}) => {
			const form = visitLiveForm(livePath);
			form.waitUntilHydrated();

			form.get().find(SUBMIT).should('be.disabled');

			form.getTextInput('fullName').type('Ada');
			form.get().find(SUBMIT).should('be.disabled');

			form.get().find('[name="email"]').type('not-an-email');
			form.get().find('[name="score"]').type('5');
			form.get().find(SUBMIT).should('be.disabled');

			form.get().find('[name="email"]').clear().type('ada@example.com');
			form.get().find(SUBMIT).should('be.enabled');

			// out of range again: waits again
			form.get().find('[name="score"]').clear().type('99');
			form.get().find(SUBMIT).should('be.disabled');
		});
	});

	it('keeps Next disabled until the fields of the step on screen hold, and Submit until all do', () => {
		createPublishedLiveFormPage('btn-valid-steps', 'Btn valid steps', [
			getStepNode({
				name: 'identityStep',
				title: 'Identity',
				label: 'Identity',
				children: [
					getInputTextNode({name: 'fullName', title: 'Full name', required: true}),
					getInputEmailNode({name: 'email', title: 'Email', required: true})
				]
			}),
			getStepNode({
				name: 'detailsStep',
				title: 'Details',
				label: 'Details',
				children: [getInputNumberNode({name: 'score', title: 'Score', required: true, minValue: 1, maxValue: 10})]
			})
		]).then(({livePath}) => {
			const form = visitLiveForm(livePath);
			form.waitUntilHydrated();

			form.get().find(NEXT).should('be.disabled');

			form.getTextInput('fullName').type('Ada');
			form.get().find(NEXT).should('be.disabled');

			// the second step's required field does not hold Next of the first one
			form.get().find('[name="email"]').type('ada@example.com');
			form.get().find(NEXT).should('be.enabled').click();

			form.get().find(NEXT).should('not.exist');
			form.get().find(SUBMIT).should('be.disabled');

			form.get().find('[name="score"]').type('5');
			form.get().find(SUBMIT).should('be.enabled');
		});
	});
});
