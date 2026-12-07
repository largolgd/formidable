/**
 * Playground add-on: the pages for trying the "Submit / Next stay disabled until the fields hold" behaviour.
 * Builds the test site if it is absent, then publishes two forms, each on a page of its own:
 *   - validation        a single form: required text, email, a number between 1 and 10, an optional text
 *   - validation-steps  the same fields over two steps (Next waits for the fields of the step on screen)
 * Run with: yarn playground:validation
 */
import {addNode, createSite, enableModule, publishAndWaitJobEnding} from '@jahia/cypress';
import gql from 'graphql-tag';
import {FORMIDABLE_TEST_SITE, getInputEmailNode, getInputNumberNode, getInputTextNode, getStepNode} from '../support/fixtures';
import {createPublishedLiveFormPage} from '../support/fixtures/forms';
import {CONTENT_PATH, FORMIDABLE_MODULE_IDS, PLAYGROUND_FORMS_PATH, SITE_HOME_PATH} from '../support/constants';

const fields = () => ({
	name: getInputTextNode({name: 'fullName', title: 'Full name', required: true}),
	email: getInputEmailNode({name: 'email', title: 'Email', required: true}),
	score: getInputNumberNode({name: 'score', title: 'Score (1 to 10)', required: true, minValue: 1, maxValue: 10}),
	note: getInputTextNode({name: 'note', title: 'Note (optional)'})
});

describe('Playground - provision the validation pages', () => {
	before(() => {
		cy.login();
	});

	it('creates the site when it is absent', () => {
		cy.apollo({
			query: gql`query($p: String!) { jcr { nodeByPath(path: $p) { uuid } } }`,
			variables: {p: `/sites/${FORMIDABLE_TEST_SITE.key}`},
			errorPolicy: 'all'
		}).then((result: any) => {
			if (!result?.data?.jcr?.nodeByPath) {
				createSite(FORMIDABLE_TEST_SITE.key, FORMIDABLE_TEST_SITE.config);
				FORMIDABLE_MODULE_IDS.forEach(moduleId => enableModule(moduleId, FORMIDABLE_TEST_SITE.key));
			}
		});
		publishAndWaitJobEnding(SITE_HOME_PATH, ['en', 'fr']);
		addNode({parentPathOrId: CONTENT_PATH, name: 'forms', primaryNodeType: 'jnt:contentFolder', properties: []});
		addNode({parentPathOrId: `${CONTENT_PATH}/forms`, name: 'playground', primaryNodeType: 'jnt:contentFolder', properties: []});
		publishAndWaitJobEnding(`${CONTENT_PATH}/forms`, ['en', 'fr']);
	});

	it('provisions the single form', () => {
		const f = fields();
		createPublishedLiveFormPage('validation', 'Validation', [f.name, f.email, f.score, f.note], 'validation', 'Validation', {
			parentPath: PLAYGROUND_FORMS_PATH,
			publishLanguages: ['en', 'fr']
		}).then(({livePath}) => cy.log(`/en/sites/${FORMIDABLE_TEST_SITE.key}/${livePath}`));
	});

	it('provisions the two-step form', () => {
		const f = fields();
		createPublishedLiveFormPage(
			'validation-steps',
			'Validation (steps)',
			[
				getStepNode({name: 'identity', title: 'Identity', label: 'Identity', children: [f.name, f.email]}),
				getStepNode({name: 'details', title: 'Details', label: 'Details', children: [f.score, f.note]})
			],
			'validation-steps',
			'Validation (steps)',
			{parentPath: PLAYGROUND_FORMS_PATH, publishLanguages: ['en', 'fr']}
		).then(({livePath}) => cy.log(`/en/sites/${FORMIDABLE_TEST_SITE.key}/${livePath}`));
	});
});
